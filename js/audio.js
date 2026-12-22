// Everything the app plays: recorded guitar strings, and the metronome click.
//
// The strings behave like strings. There are six of them, each sounds one note
// at a time, and plucking one that's still ringing cuts off what it was doing.

import { stringMidi } from './notes.js';
import { SLOT_SECONDS, loadSamples, slotStart } from './samples.js';

const HARD_FROM = 0.85;       // velocity from which a strum is a hard one
const STRUM_SPREAD = 0.016;   // seconds the pick takes from string to string
const UPSTROKE_STRINGS = 4;   // an upstroke catches the high strings and leaves
const DAMP_SECONDS = 0.02;    // time constant of a finger or pick stopping a string

let ctx = null;
let master = null;
let samples = null;
let waiting = null;           // the latest thing asked for before the samples arrived

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    // Only a safety net. The recordings already have the attack of a real pick
    // in them, and a compressor working all the time is what flattens it.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -6;
    limit.knee.value = 6;
    limit.ratio.value = 12;
    limit.attack.value = 0.002;
    limit.release.value = 0.12;

    master = ctx.createGain();
    master.gain.value = 0.75;
    master.connect(limit).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audio();
}

/**
 * Run `play` with the recordings in hand. If they're still downloading, only
 * the latest request is kept: one late chord is fine, a pile of them isn't.
 */
function whenReady(play) {
  if (samples) return play();
  waiting = play;
  return loadSamples().then((loaded) => {
    samples = loaded;
    waiting?.();
    waiting = null;
  }, () => { waiting = null; });
}

// Start fetching now, so they're decoded before the first chord is formed.
whenReady(() => {});

const ringing = new Array(6).fill(null);    // string -> what it's sounding

function damp(s, when) {
  const voice = ringing[s];
  if (!voice) return;
  ringing[s] = null;
  voice.amp.gain.setTargetAtTime(0, when, DAMP_SECONDS);
  voice.src.stop(when + DAMP_SECONDS * 6);
}

/** Pluck string `s` of a chord. `velocity` picks the recording and the level. */
function pluck(c, chord, s, when, velocity) {
  damp(s, when);
  const { buffer, lead } = velocity >= HARD_FROM ? samples.hard : samples.soft;

  // No player hits a string the same way twice, and the same recording twice in
  // a row is instantly recognizable as one. A few cents and a decibel hide it.
  const vary = () => Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = 2 ** ((vary() * 3) / 1200);

  const amp = c.createGain();
  amp.gain.setValueAtTime(velocity * 10 ** (vary() / 20), when);

  src.connect(amp).connect(master);
  src.start(when, slotStart(s, chord.frets[s]) + lead, SLOT_SECONDS - lead);
  // Let the graph be collected as soon as the note has finished.
  src.onended = () => { src.disconnect(); amp.disconnect(); };
  ringing[s] = { src, amp, midi: stringMidi(chord, s) };
}

/**
 * Strum a chord entry from data.js. direction: 'down' | 'up'.
 * `velocity` scales how hard: real players lean on beat one and brush the
 * offbeats, and without that a pattern comes out as a machine tick.
 */
export function strum(chord, direction = 'down', velocity = 1) {
  const c = audio();
  if (!c) return;
  whenReady(() => {
    const t0 = c.currentTime;
    // Changing chord stops the strings that now sound something else, even the
    // ones this stroke doesn't reach, or the old bass note hangs under the new
    // chord.
    ringing.forEach((voice, s) => {
      if (voice && voice.midi !== stringMidi(chord, s)) damp(s, t0);
    });
    let strings = [0, 1, 2, 3, 4, 5].filter((s) => chord.frets[s] >= 0);
    if (direction === 'up') strings = strings.reverse().slice(0, UPSTROKE_STRINGS);
    strings.forEach((s, i) => pluck(c, chord, s, t0 + i * STRUM_SPREAD, velocity));
  });
}

/** Play the strings one at a time, slowly, so you can check each one rings. */
export function arpeggiate(chord) {
  const c = audio();
  if (!c) return;
  whenReady(() => {
    ringing.forEach((_, s) => damp(s, c.currentTime));
    [0, 1, 2, 3, 4, 5].filter((s) => chord.frets[s] >= 0)
      .forEach((s, i) => pluck(c, chord, s, c.currentTime + i * 0.42, 0.8));
  });
}

export function click(accent = false, when = null) {
  const c = audio();
  if (!c) return;
  const t = when ?? c.currentTime;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.frequency.value = accent ? 1500 : 950;
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.28, t + 0.001);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
  osc.connect(amp).connect(master);
  osc.start(t);
  osc.stop(t + 0.08);
  osc.onended = () => { osc.disconnect(); amp.disconnect(); };
}

export function now() {
  const c = audio();
  return c ? c.currentTime : 0;
}
