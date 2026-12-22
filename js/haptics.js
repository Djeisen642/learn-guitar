// Vibration feedback.
//
// Two things make this easy to get wrong, and both were wrong here:
//
//  1. navigator.vibrate() *cancels* whatever is already running. Three fingers
//     landing in quick succession fired three pulses that each cut the last one
//     short, so a chord that should have felt like three ticks felt like one
//     blip — or nothing. Rapid ticks are coalesced instead.
//  2. Durations under roughly 10-20ms don't outlast a vibration motor's spin-up
//     time, so they produce no sensation at all. These are tuned above that.
//
// There's a ceiling too: past about 20ms a pulse stops being a tick and becomes
// a buzz. The web can only switch the motor on and off, with no say in how hard
// it pushes, so a string is imitated with timing alone: one short tick for each,
// a little longer for the thicker ones.
//
// In practice this is Android-only: Safari has never shipped navigator.vibrate,
// so on an iPhone every call here is a no-op and `support()` says so rather than
// leaving you guessing.

import { struck } from './notes.js';
import * as store from './store.js';

const present = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

const COALESCE_MS = 45;   // below this, a second tick would just cut off the first
const STRING_MS = 28;     // from one string's tick to the next; closer and they blur
const TICK_MS = 10;       // the thinnest string, and the least a finger can feel
const THICKER_MS = 1.2;   // extra for each string down from there, on a hard strum
let busyUntil = 0;
let lastResult = null;    // what the browser said the last time we asked

export const isEnabled = () => !store.getFlag('hapticsOff');

/**
 * What we can honestly say about vibration here:
 *   'unsupported' — no API at all (every iPhone)
 *   'off'         — supported, switched off by the user
 *   'refused'     — we asked and the browser declined; usually the phone's own
 *                   touch-feedback setting is off
 *   'on'          — supported and the last request was accepted
 */
export function support() {
  if (!present) return 'unsupported';
  if (!isEnabled()) return 'off';
  if (lastResult === false) return 'refused';
  return 'on';
}

function buzz(pattern, { coalesce = false } = {}) {
  if (!present || !isEnabled() || document.hidden) return false;
  const now = Date.now();
  if (coalesce && now < busyUntil) return false;
  busyUntil = now + Math.max(COALESCE_MS, [pattern].flat().reduce((a, ms) => a + ms, 0));
  try {
    lastResult = navigator.vibrate(pattern);
    return lastResult;
  } catch {
    lastResult = false;
    return false;
  }
}

/**
 * A finger has landed on its target. Fires often, so it coalesces, and gives way
 * to a strum in progress rather than cutting it off.
 */
export const tick = () => buzz(15, { coalesce: true });

/** The pick crossing the strings: the same ones, in the same order, as the sound. */
export function strum(chord, direction = 'down', velocity = 1) {
  const pattern = struck(chord, direction).flatMap((s) => {
    const on = Math.round(TICK_MS + (5 - s) * THICKER_MS * velocity);
    return [on, STRING_MS - on];
  });
  return buzz(pattern.slice(0, -1));       // no gap to wait out after the last string
}

/** Counting a chord change on the practice pad. */
export const count = () => buzz(20);

/** A timed drill has run out. */
export const finished = () => buzz([80, 100, 80]);

/** Unmistakable, for checking whether vibration works on this phone at all. */
export const test = () => buzz([120, 90, 120]);

export function setEnabled(on) {
  store.setFlag('hapticsOff', !on);
  if (on) test();   // confirm the setting in the medium it controls
  return support();
}
