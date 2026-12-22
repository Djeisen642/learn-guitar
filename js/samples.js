// The recorded guitar: which note sits where in the sound files, and getting
// them decoded.
//
// Each file is one long take of single plucks laid end to end in equal slots,
// string by string and fret by fret. Two files rather than sixty keeps the
// offline install to two requests, and equal slots mean there is no index to
// ship or to fall out of step. tools/make-sounds.mjs builds them.

export const FRETS_RECORDED = 5;      // open to 4th, which is every fret a chord here uses
export const SLOT_SECONDS = 4;

// A hard strum isn't a soft one turned up: the pick snaps the string and the
// top end wakes up. So each is its own recording.
const FILES = { soft: './sounds/steel-soft.mp3', hard: './sounds/steel-hard.mp3' };

/** Seconds into the file where this string and fret's slot begins. */
export const slotStart = (s, fret) => (s * FRETS_RECORDED + fret) * SLOT_SECONDS;

/** Index of the first sample of a pluck: where it reaches a tenth of its peak. */
export function onset(data) {
  let peak = 0;
  for (const x of data) peak = Math.max(peak, Math.abs(x));
  return data.findIndex((x) => Math.abs(x) >= peak * 0.1);
}

async function decode(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  // Offline, because a live context can't be opened before the first tap and
  // the decoding should already be done by then.
  const buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await res.arrayBuffer());
  // MP3 encoders pad the front, and browsers disagree about trimming it. Every
  // note is cut to start the same distance into its slot, so finding the first
  // one finds them all, and no pluck waits behind a few silent milliseconds.
  const first = buffer.getChannelData(0).subarray(0, buffer.sampleRate * SLOT_SECONDS / 2);
  return { buffer, lead: onset(first) / buffer.sampleRate };
}

let loading = null;

/** Resolves to { soft, hard }, each { buffer, lead }. Fetched once. */
export function loadSamples() {
  loading ??= Promise.all([decode(FILES.soft), decode(FILES.hard)])
    .then(([soft, hard]) => ({ soft, hard }))
    // Forget a failure, so the next strum tries again instead of staying mute.
    .catch((err) => { loading = null; throw err; });
  return loading;
}
