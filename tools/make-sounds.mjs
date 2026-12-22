// Builds sounds/*.mp3 from Meta's CC0 steel-string recordings.
//
//   node tools/make-sounds.mjs <folder of INSGuitarSteel_*.ogg>
//
// Source: systems/instruments/meta-steel-guitar/ogg in
// github.com/facebookincubator/Meta-open-sound. Needs ffmpeg on the PATH. The
// app never runs this; it's here so the sound files aren't a mystery.

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { OPEN_MIDI } from '../js/notes.js';
import { FRETS_RECORDED, SLOT_SECONDS, onset, slotStart } from '../js/samples.js';

const RATE = 48000;
const LEAD = Math.round(RATE * 0.01);     // silence kept in front of each pluck
const FADE = Math.round(RATE * 0.8);      // so a slot ends rather than stops
const LOUDNESS = 0.08;                    // RMS each pluck is leveled to

const STRINGS = ['LowE', 'A', 'D', 'G', 'B', 'HighE'];
const NOTES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
const LAYERS = { soft: 'Vel02', hard: 'Vel03' };

const source = process.argv[2];
if (!source) {
  console.error('usage: node tools/make-sounds.mjs <folder of INSGuitarSteel_*.ogg>');
  process.exit(1);
}

function read(file, rate = RATE) {
  // Reading the file at a slightly wrong rate and resampling back is how the
  // pitch gets nudged without touching the timbre.
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1',
    '-af', `aresample=${RATE},asetrate=${rate},aresample=${RATE}`, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}

/** Measured pitch near `expected`, by scanning for the strongest frequency. */
function pitch(data, expected) {
  const from = Math.round(RATE * 0.25);
  const n = RATE;
  const strength = (f) => {
    let re = 0; let im = 0;
    for (let i = 0; i < n; i++) {
      const x = data[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
      re += x * Math.cos((2 * Math.PI * f * i) / RATE);
      im += x * Math.sin((2 * Math.PI * f * i) / RATE);
    }
    return re * re + im * im;
  };
  let best = expected; let top = -1;
  for (let cents = -40; cents <= 40; cents += 1) {
    const f = expected * 2 ** (cents / 1200);
    const p = strength(f);
    if (p > top) { top = p; best = f; }
  }
  return best;
}

const rms = (data) => Math.sqrt(data.reduce((a, x) => a + x * x, 0) / data.length);

for (const [name, layer] of Object.entries(LAYERS)) {
  const out = new Float32Array(slotStart(STRINGS.length, 0) * RATE);
  STRINGS.forEach((string, s) => {
    for (let fret = 0; fret < FRETS_RECORDED; fret++) {
      const midi = OPEN_MIDI[s] + fret;
      const file = join(source, `INSGuitarSteel_String${string}_${layer}_${NOTES[midi % 12]}${Math.floor(midi / 12) - 1}_01.ogg`);
      // A real guitar's fretted notes run a few cents off; fine on one string,
      // sour when the app is what you're checking your own guitar against.
      const target = 440 * 2 ** ((midi - 69) / 12);
      const note = read(file, Math.round((RATE * target) / pitch(read(file), target)));

      const start = onset(note);
      const body = note.subarray(start + RATE * 0.05, start + RATE * 0.25);
      const gain = LOUDNESS / rms(body);
      const at = slotStart(s, fret) * RATE;
      const end = SLOT_SECONDS * RATE - LEAD;
      for (let i = -LEAD; i < end - LEAD; i++) {
        const x = note[start + i] ?? 0;
        const fadeIn = Math.min(1, (i + LEAD) / (LEAD / 2));
        const fadeOut = Math.min(1, (end - LEAD - i) / FADE);
        out[at + LEAD + i] = x * gain * fadeIn * fadeOut;
      }
    }
  });
  const peak = out.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
  if (peak > 1) throw new Error(`${name} clips at ${peak.toFixed(2)} — lower LOUDNESS`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', '-',
    '-c:a', 'libmp3lame', '-q:a', '4', '-map_metadata', '-1', new URL(`../sounds/steel-${name}.mp3`, import.meta.url).pathname],
  { input: Buffer.from(out.buffer) });
  console.log(`steel-${name}.mp3: peak ${peak.toFixed(2)}`);
}
