// The math behind the life-size neck: where frets and strings land, how big a
// target may honestly be, and which touch belongs to which target.
//
// Kept apart from the view because none of it needs a DOM. Geometry that can
// only be checked by taking a screenshot is geometry nobody checks.
//
// Everything is computed in millimeters and converted to pixels here. CSS
// physical units are fiction on a phone (1mm is always 3.78px regardless of the
// real display), so declaring `43mm` would produce a neck two thirds of life size.

export const FRETS = 3;          // every open chord lives inside frets 1-3

/**
 * The necks this can be a life-size slice of.
 *
 * "Life size" is a claim about a specific instrument, not about guitars in
 * general: a 3/4 travel guitar's 3rd fret sits 8mm closer to the nut than a
 * Strat's, and a classical's strings are 8.6mm apart rather than 7.3mm. Drawn
 * against the wrong one, the shape the hand learns on the glass is a shape it
 * then has to unlearn on the instrument — which is the whole point of drawing
 * it at true size.
 *
 * `inlays` names a starting pattern, not a fact about the body — see INLAYS
 * below for why it has to be settable on its own.
 */
export const GUITARS = [
  {
    id: 'acoustic', name: 'Acoustic', full: 'steel-string acoustic',
    scaleMM: 645.2,                        // 25.4", the dreadnought standard
    stringMM: 7.3, edgeMM: 3.9,            // 44mm nut
    inlays: 'from5',
  },
  {
    id: 'electric', name: 'Electric', full: 'electric (Strat / Tele)',
    scaleMM: 647.7,                        // 25.5"
    stringMM: 7.3, edgeMM: 3.6,            // 43.7mm nut
    inlays: 'from3',
  },
  {
    id: 'shortscale', name: 'Short scale', full: 'short scale (Les Paul, J-45)',
    scaleMM: 628.7,                        // 24.75"
    stringMM: 7.3, edgeMM: 3.8,
    inlays: 'from3',
  },
  {
    id: 'parlor', name: 'Parlor', full: 'parlor / concert',
    scaleMM: 609.6,                        // 24"
    stringMM: 7.2, edgeMM: 3.8,
    inlays: 'from5',
  },
  {
    id: 'mini', name: '3/4 size', full: '3/4 size / travel',
    scaleMM: 596.9,                        // 23.5", the Mini / Baby size
    stringMM: 7.1, edgeMM: 3.7,
    inlays: 'from5',
  },
  {
    id: 'classical', name: 'Classical', full: 'classical / nylon',
    scaleMM: 650,
    stringMM: 8.6, edgeMM: 4.4,            // 52mm nut — the widest neck here
    inlays: 'none',
  },
];

// Most people learning from a phone are holding a steel-string acoustic, so
// that is what the neck is until someone says otherwise.
export const DEFAULT_GUITAR = 'acoustic';

const BY_ID = Object.fromEntries(GUITARS.map((g) => [g.id, g]));

let current = BY_ID[DEFAULT_GUITAR];

/** The neck currently being drawn. */
export const guitar = () => current;

/**
 * Choose the instrument. Kept here rather than read from storage so this module
 * stays checkable on its own; the Play view is the single place that syncs it
 * from the saved setting, on every measure, so the two can't drift apart.
 */
export function setGuitar(id) {
  current = BY_ID[id] || BY_ID[DEFAULT_GUITAR];
  return current;
}

/**
 * Where the position dots sit — its own setting, because it does not follow
 * from the body.
 *
 * Two conventions are both current on steel-string acoustics. The older
 * Martin-derived one marks 5, 7, 9 and 12; the one that came over from
 * electrics adds a dot at the 3rd fret, and it is what most import and
 * entry-level acoustics ship with now. Two dreadnoughts of the same scale can
 * disagree, so guessing the pattern from the guitar gets it wrong about half
 * the time — and this is the one thing on the neck a player checks against
 * their own instrument at a glance, so getting it wrong costs the whole
 * board's credibility.
 */
export const INLAYS = [
  { id: 'from5', name: 'dots 5·7·9', frets: [5, 7, 9, 12] },
  { id: 'from3', name: 'dots 3·5·7', frets: [3, 5, 7, 9, 12] },
  { id: 'none', name: 'no dots', frets: [] },
];

const INLAY_BY_ID = Object.fromEntries(INLAYS.map((p) => [p.id, p]));

// null means "whatever this guitar usually ships with"; an explicit choice
// outlives switching guitars, because the player's neck didn't change.
let inlayChoice = null;

/** The dot pattern currently drawn. */
export const inlays = () => INLAY_BY_ID[inlayChoice] || INLAY_BY_ID[current.inlays];

export function setInlays(id) {
  inlayChoice = INLAY_BY_ID[id] ? id : null;
  return inlays();
}

// Phones cluster tightly around 6 CSS px per physical millimeter: an iPhone 12
// is 6.04, a Pixel 7 6.24, a Galaxy S23 5.58. There's no API for real DPI, so
// this is the honest average.
export const PX_PER_MM = 6.05;

export const MARKER_PX = 30;     // gap above the nut for the o / x row; matches .fb margin-top
const SIDE_MIN_PX = 62;          // narrowest the column beside the neck may get

// A real neck carries a few millimeters of fretboard past the outer string, and
// your hand wraps around it. A phone can't be wrapped around, so that margin is just
// glass you have to reach across before the first string. The board is run off
// the right edge instead and the surplus clipped, putting the outer string
// almost against the rim — where a finger curling over the edge actually lands.
// Physical millimeters, against the unscaled constant, since the phone's rim
// doesn't shrink when the board does.
const STRING_EDGE_MM = 1.5;
const LAYOUT_GAP_PX = 12;        // page padding plus the gap to the side column

// Targets are rectangles, sized to the largest area that is still honest.
//
// Vertically that is the whole fret cell: on a real guitar the pitch is
// identical anywhere between two fret wires — only tone and buzz change — so
// every part of the cell is a genuinely correct answer.
//
// Horizontally it is the string lane, because pressing the wrong string is a
// wrong note. That caps the width at the guitar's string spacing wherever a
// chord puts fingers on neighboring strings — 7.3mm on a steel-string, and
// that is under the ~10mm that touch
// research treats as the floor for reliable hits (fingertip contact is 8-14mm).
// That gap is exactly why three-in-a-fret feels cramped on glass, and it isn't
// something the app can design away without lying about the instrument. Where
// no neighboring finger is in the way, the lane widens toward that 10mm.
const LANE_MAX_MM = 10;
const WIRE_INSET_MM = 1;         // keep the fret wires readable as edges
const EDGE_FORGIVE_MM = 1.5;
// A fingertip rolls as the rest of the hand settles, and the point the screen
// reports rolls with it. Once a finger has landed it gets this much room, so a
// shape that's being held doesn't flicker on and off at the edge.
const KEEP_FORGIVE_MM = 3;

/** Distance from the nut to fret `n`, in millimeters. */
export const fretMM = (n) => current.scaleMM - current.scaleMM / Math.pow(2, n / 12);

// Press just behind the fret wire — that's where a note rings cleanly, so the
// targets sit there and the habit comes along for free.
export const pressMM = (n) => fretMM(n - 1) + (fretMM(n) - fretMM(n - 1)) * 0.72;

/** Where string `s` sits across the board, in pixels. */
export const stringX = (s, ppm) => (current.edgeMM + s * current.stringMM) * ppm;

/** How close to life size the board ended up, as a whole percentage. */
export const sizePercent = (ppm) => Math.round((ppm / PX_PER_MM) * 100);

/**
 * Size the neck to the phone in hand: life size where it fits, scaled down
 * where it doesn't, never larger than life.
 *
 * @param {number} avail   pixels of height the board may use
 * @param {number} viewW   viewport width in pixels
 */
export function fitBoard(avail, viewW) {
  const trueH = fretMM(FRETS) * PX_PER_MM;

  // Only the board up to the outer string takes layout width — everything past
  // it runs off the screen and is clipped.
  const toOuter = current.edgeMM + current.stringMM * 5;
  const edgePx = STRING_EDGE_MM * PX_PER_MM;
  const roomW = viewW - SIDE_MIN_PX - LAYOUT_GAP_PX;

  const ppm = Math.min(
    PX_PER_MM,                                  // never larger than life
    avail > 0 ? (avail / trueH) * PX_PER_MM : PX_PER_MM,
    (roomW - edgePx) / toOuter,
  );

  return {
    ppm,
    boardW: (current.stringMM * 5 + current.edgeMM * 2) * ppm,
    boardH: Math.max(fretMM(FRETS) * ppm, Math.min(avail, fretMM(FRETS + 2) * ppm)),
    // The stage is the visible slice; the board overflows it and gets cut off.
    stageW: toOuter * ppm + edgePx,
  };
}

/**
 * The largest rectangle that is still a correct answer for target `t`: the full
 * fret cell tall, and as wide as the string lane can grow before it would reach
 * a neighboring finger in the same fret.
 *
 * `others` is every target in the shape, `t` included; only the ones sharing a
 * fret can crowd it.
 */
export function targetRect(t, others, ppm, boardW) {
  const half = (current.stringMM / 2) * ppm;
  const inset = WIRE_INSET_MM * ppm;
  const loX = stringX(Math.min(...t.strings), ppm);
  const hiX = stringX(Math.max(...t.strings), ppm);

  // Every neck here is under the 10mm floor, so every lane grows a little — a
  // classical's 8.6mm least of all. The clamp is only so a wider neck than any
  // of these couldn't grow the lane backwards into a negative rectangle.
  const grow = Math.max(0, ((LANE_MAX_MM - current.stringMM) / 2) * ppm);
  let left = loX - half - grow;
  let right = hiX + half + grow;
  for (const other of others) {
    // Only fingers sharing this fret compete: other frets are separate cells.
    if (other === t || other.fret !== t.fret) continue;
    const oLo = stringX(Math.min(...other.strings), ppm);
    const oHi = stringX(Math.max(...other.strings), ppm);
    if (oHi < loX) left = Math.max(left, (oHi + loX) / 2);
    if (oLo > hiX) right = Math.min(right, (oLo + hiX) / 2);
  }

  const x1 = Math.max(0, left);
  const x2 = Math.min(boardW, right);
  const y1 = fretMM(t.fret - 1) * ppm + inset;
  const y2 = fretMM(t.fret) * ppm - inset;
  return { x1, x2, y1, y2, cx: (x1 + x2) / 2, cy: pressMM(t.fret) * ppm };
}

/**
 * Distance from a touch to a target's center, or null if the touch is outside
 * the drawn rectangle by more than `m` pixels. Hit area and drawing come from the
 * same rect, so nothing is secretly bigger or smaller than it looks.
 */
function reach(rect, p, m) {
  if (p.x < rect.x1 - m || p.x > rect.x2 + m || p.y < rect.y1 - m || p.y > rect.y2 + m) return null;
  return Math.hypot(p.x - rect.cx, p.y - rect.cy);
}

/**
 * Match touches to targets one-to-one and return the indices of the targets
 * that ended up covered.
 *
 * Adjacent targets are only ~7mm apart, so without this a single broad touch
 * would satisfy two positions at once and hand out a clean chord for a sloppy
 * shape.
 *
 * It finds the pairing that covers the most targets, preferring near ones.
 * Taking the closest pair first isn't enough: fingers sharing a fret can't sit
 * side by side, so they stagger, and one lying between two strings would claim
 * its neighbor's spot and leave a correctly placed finger with nowhere to go.
 *
 * A target already `covered` is given up less easily than it was won.
 */
export function matchTouches(targets, points, ppm, boardW) {
  const reachable = targets.map((t) => {
    const rect = targetRect(t, targets, ppm, boardW);
    const forgive = t.covered ? KEEP_FORGIVE_MM : EDGE_FORGIVE_MM;
    return points.map((p, touch) => ({ touch, d: reach(rect, p, forgive * ppm) }))
      .filter(({ d }) => d != null)
      .sort((a, b) => a.d - b.d);
  });

  const holds = new Map();                     // touch -> the target it covers
  // Take a free touch, or one whose own target can be covered by another.
  const cover = (target, tried) => reachable[target].some(({ touch }) => {
    if (tried.has(touch)) return false;
    tried.add(touch);
    if (holds.has(touch) && !cover(holds.get(touch), tried)) return false;
    holds.set(touch, target);
    return true;
  });
  targets.forEach((_, i) => cover(i, new Set()));
  return new Set(holds.values());
}
