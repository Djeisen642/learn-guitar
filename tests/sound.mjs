// The sound, as far as a machine can check it.
//
// Nothing here says it sounds good; that takes ears. What it catches is the
// app playing the wrong note, and strings that ring when they shouldn't.

import { CHORD_BY_ID } from '../js/data.js';
import { OPEN_MIDI } from '../js/notes.js';
import { FRETS_RECORDED, SLOT_SECONDS, slotStart } from '../js/samples.js';

export async function run(browser, base, log) {
  const problems = [];
  const fail = (s) => { problems.push(s); log(`  ✗ ${s}`); };
  const pass = (s) => log(`  ✓ ${s}`);

  // A fret past the last recorded one would play the next string's open note.
  const deep = Object.values(CHORD_BY_ID).filter((c) => Math.max(...c.frets) >= FRETS_RECORDED);
  if (deep.length) fail(`no recording for frets in ${deep.map((c) => c.id).join(', ')}`);
  else pass(`every chord stays inside the ${FRETS_RECORDED - 1} recorded frets`);

  const page = await browser.newPage();
  page.on('pageerror', (e) => fail(`pageerror: ${e.message}`));
  // Which slot each source plays, and when it's told to stop.
  await page.addInitScript(() => {
    window.__voices = [];
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__voices.push({ node: this, at: a[1], stopped: false });
      return start.apply(this, a);
    };
    AudioBufferSourceNode.prototype.stop = function (...a) {
      window.__voices.find((v) => v.node === this).stopped = true;
      return stop.apply(this, a);
    };
  });
  await page.goto(base, { waitUntil: 'networkidle' });

  // Every slot has to hold the note it's filed under: louder at that pitch
  // than a semitone either side, and starting where the player looks for it.
  const slots = OPEN_MIDI.flatMap((open, s) => Array.from({ length: FRETS_RECORDED }, (_, fret) => (
    { s, fret, at: slotStart(s, fret), hz: 440 * 2 ** ((open + fret - 69) / 12) })));
  const heard = await page.evaluate(async (list) => {
    const { loadSamples } = await import('./js/samples.js');
    const strength = (data, from, rate, hz) => {
      let re = 0; let im = 0;
      for (let i = 0; i < rate; i++) {
        const x = data[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / rate));
        re += x * Math.cos((2 * Math.PI * hz * i) / rate);
        im += x * Math.sin((2 * Math.PI * hz * i) / rate);
      }
      return Math.hypot(re, im);
    };
    return Object.entries(await loadSamples()).flatMap(([layer, { buffer, lead }]) => {
      const data = buffer.getChannelData(0);
      const rate = buffer.sampleRate;
      return list.map((slot) => {
        const from = Math.round((slot.at + lead) * rate);
        const [flat, right, sharp] = [-1, 0, 1].map((n) => strength(data, from + rate * 0.1, rate, slot.hz * 2 ** (n / 12)));
        const loud = (a, b) => data.subarray(a, b).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
        return {
          ...slot, layer, right: right > 2 * Math.max(flat, sharp),
          prompt: loud(from, from + rate * 0.02) > 0.05 && loud(from - rate * 0.008, from - rate * 0.002) < 0.05,
        };
      });
    });
  }, slots);
  const wrong = heard.filter((h) => !h.right);
  const late = heard.filter((h) => !h.prompt);
  const name = (h) => `${h.layer} string ${6 - h.s} fret ${h.fret}`;
  if (wrong.length) fail(`wrong note recorded at ${wrong.map(name).join(', ')}`);
  else if (late.length) fail(`pluck doesn't start on time at ${late.map(name).join(', ')}`);
  else pass(`all ${heard.length} recorded plucks are the right note and start on time`);

  // One string, one note. Strumming again used to stack a second set of
  // strings on the first, and the old chord hung under the new one.
  const left = await page.evaluate(async () => {
    const { strum } = await import('./js/audio.js');
    const { CHORD_BY_ID: chords } = await import('./js/data.js');
    strum(chords.C);
    strum(chords.C);
    strum(chords.Em, 'up', 0.5);
    return window.__voices.filter((v) => !v.stopped).map((v) => v.at);
  });
  const playing = left.map((at) => Math.floor(at / SLOT_SECONDS)).sort((a, b) => a - b);
  // An upstroke on Em catches the top four strings, and C's bass note, which
  // Em doesn't share, has to have stopped even though nothing struck it.
  const want = [2, 3, 4, 5].map((s) => slotStart(s, CHORD_BY_ID.Em.frets[s]) / SLOT_SECONDS);
  if (playing.join() !== want.join()) fail(`after C, C, Em the slots still ringing are ${playing.join()}, expected ${want.join()}`);
  else pass('restrumming and changing chord leave only the new notes ringing');

  await page.close();
  return problems;
}
