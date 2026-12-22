// Tuning, which note each string of a chord sounds, and which strings a strum hits.

export const OPEN_MIDI = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4, low -> high

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export const noteName = (midi) => NAMES[((midi % 12) + 12) % 12];

/** MIDI note a string sounds in this chord, or null when the string is muted. */
export function stringMidi(chord, s) {
  const fret = chord.frets[s];
  return fret < 0 ? null : OPEN_MIDI[s] + fret;
}

// An upstroke catches the high strings and is already leaving by the low ones.
const UPSTROKE_STRINGS = 4;

/** The strings a strum hits, in the order the pick meets them. */
export function struck(chord, direction) {
  const sounding = [0, 1, 2, 3, 4, 5].filter((s) => chord.frets[s] >= 0);
  return direction === 'up' ? sounding.reverse().slice(0, UPSTROKE_STRINGS) : sounding;
}
