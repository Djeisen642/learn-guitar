// Chord + curriculum data.
//
// frets/fingers arrays are ordered LOW E (6th string) -> HIGH E (1st string).
//   frets:   -1 = muted, 0 = open, n = fret number relative to baseFret
//   fingers:  0 = none/open, 1 = index ... 4 = pinky
//   barres:  [{ fret, from, to }] where from/to are string indices (0 = low E)
//   join:    [[s1, s2]] pairs of strings a documented easier fingering covers
//            with one flattened finger. Play mode offers these, so the list is
//            a claim about how the chord is really played — not a license to
//            merge any two neighboring dots that happen to share a fret.

export const CHORDS = [
  // --- open majors -------------------------------------------------------
  {
    id: 'A', name: 'A', full: 'A major', group: 'Major',
    frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0],
    // The mini-barre A: index flat over D and G, middle on B. The standard
    // answer to three fingers not fitting in one fret.
    join: [[2, 3]],
    tip: 'Three fingers crammed into one fret. Keep them tucked right behind the 2nd fret wire and arch your knuckles so the high E rings.',
  },
  {
    id: 'C', name: 'C', full: 'C major', group: 'Major',
    frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0],
    tip: 'Anchor the 3rd finger on the A string first — the other two fall into place under it.',
  },
  {
    id: 'D', name: 'D', full: 'D major', group: 'Major',
    frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2],
    tip: 'A tight little triangle. Only strum the bottom four strings.',
  },
  {
    id: 'E', name: 'E', full: 'E major', group: 'Major',
    frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0],
    tip: 'All six strings ring. Learn this shape well — it becomes the F barre chord later.',
  },
  {
    id: 'G', name: 'G', full: 'G major', group: 'Major',
    // Ring-middle-pinky, not middle-index-ring. The ring and middle land on the
    // 6th and 5th strings in the same relative shape C wants on the 5th and
    // 4th, so G -> C slides the pair across one string instead of rebuilding
    // the hand; G -> G7 keeps both of them still; and Em -> G leaves the middle
    // finger parked on the 5th fret 2. Ring and pinky are tendon-linked and
    // fight each other at different frets — here they are both at fret 3, which
    // is the one thing that pair does easily.
    frets: [3, 2, 0, 0, 0, 3], fingers: [3, 2, 0, 0, 0, 4],
    tip: 'Ring on the low E, middle on the A, pinky on the high E. The ring is the pivot finger: it steps from the 6th string to the 5th without changing fret and the middle follows it, so G → C stops being a rebuild. Costs a week of pinky strength and pays for itself.',
  },
  {
    id: 'G4', name: 'G', full: 'G major (4-finger)', group: 'Major',
    // Deliberately not fingered like the 3-finger G: here the ring is needed on
    // the B string, so the low E falls to the middle finger. That is the trade
    // that buys the anchor — ring and pinky hold the 3rd fret of the top two
    // strings and then never move again through Cadd9 and Dsus4.
    frets: [3, 2, 0, 0, 3, 3], fingers: [2, 1, 0, 0, 3, 4],
    tip: 'Big, full-sounding G, and fingered differently from the 3-finger one on purpose: ring and pinky sit on the top two strings and stay there through Cadd9 and Dsus4.',
  },
  {
    id: 'F', name: 'F', full: 'F major (full barre)', group: 'Major',
    frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1],
    barres: [{ fret: 1, from: 0, to: 5 }],
    tip: 'The wall every beginner hits. Roll the index finger onto its bony outside edge and pull the elbow in toward your body.',
  },
  {
    id: 'Fmini', name: 'F', full: 'F major (easy 4-string)', group: 'Major',
    frets: [-1, -1, 3, 2, 1, 1], fingers: [0, 0, 3, 2, 1, 1],
    barres: [{ fret: 1, from: 4, to: 5 }],
    tip: 'Use this until the full barre is comfortable. Index bars only the top two strings; ignore the two lowest strings.',
  },
  {
    id: 'B', name: 'B', full: 'B major (barre)', group: 'Major',
    frets: [-1, 2, 4, 4, 4, 2], fingers: [0, 1, 3, 3, 3, 1],
    barres: [{ fret: 2, from: 1, to: 5 }, { fret: 4, from: 2, to: 4 }],
    tip: 'Two barres at once. If the high E buzzes, it is fine to mute it and strum four strings.',
  },

  // --- open minors -------------------------------------------------------
  {
    id: 'Am', name: 'Am', full: 'A minor', group: 'Minor',
    frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0],
    tip: 'The same shape as E major, moved down one string. Spot that and you get it for free.',
  },
  {
    id: 'Em', name: 'Em', full: 'E minor', group: 'Minor',
    frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0],
    tip: 'Two fingers, all six strings. The best first chord on the guitar.',
  },
  {
    id: 'Dm', name: 'Dm', full: 'D minor', group: 'Minor',
    frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1],
    tip: 'Get the 3rd finger right up against the fret — it is the one that usually buzzes.',
  },
  {
    id: 'Bm', name: 'Bm', full: 'B minor (barre)', group: 'Minor',
    frets: [-1, 2, 4, 4, 3, 2], fingers: [0, 1, 3, 4, 2, 1],
    barres: [{ fret: 2, from: 1, to: 5 }],
    tip: 'Am shape plus an index barre at fret 2. Easier than F because you only barre five strings.',
  },

  // --- sevenths ----------------------------------------------------------
  {
    id: 'E7', name: 'E7', full: 'E dominant 7th', group: '7th',
    frets: [0, 2, 0, 1, 0, 0], fingers: [0, 2, 0, 1, 0, 0],
    tip: 'E major with one finger lifted. Instant bluesy flavour.',
  },
  {
    id: 'A7', name: 'A7', full: 'A dominant 7th', group: '7th',
    // Middle and ring, the published fingering — and the one the blues wants.
    // Deriving it from A instead (index and ring, lift the middle) reads neatly
    // but costs more than it saves: A -> A7 is not a change this teaches, while
    // A7 -> D7 and A7 -> E7 are both, and in both the middle pivots off the D
    // string at the same fret. Fingered from A, those two rebuild the hand.
    frets: [-1, 0, 2, 0, 2, 0], fingers: [0, 0, 2, 0, 3, 0],
    tip: 'Two fingers, and easier than the full A. Keep the middle finger loose on the D string — it pivots straight across to D7 and E7 without changing fret.',
  },
  {
    id: 'D7', name: 'D7', full: 'D dominant 7th', group: '7th',
    frets: [-1, -1, 0, 2, 1, 2], fingers: [0, 0, 0, 2, 1, 3],
    tip: 'The D triangle turned upside down. Bottom four strings only.',
  },
  {
    id: 'G7', name: 'G7', full: 'G dominant 7th', group: '7th',
    frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, 0, 0, 0, 1],
    tip: 'G with the high E moved to fret 1. Pulls hard toward C.',
  },
  {
    id: 'C7', name: 'C7', full: 'C dominant 7th', group: '7th',
    frets: [-1, 3, 2, 3, 1, 0], fingers: [0, 3, 2, 4, 1, 0],
    tip: 'C plus the pinky. Essential for 12-bar blues in C.',
  },
  {
    id: 'B7', name: 'B7', full: 'B dominant 7th', group: '7th',
    frets: [-1, 2, 1, 2, 0, 2], fingers: [0, 2, 1, 3, 0, 4],
    tip: 'Four fingers, awkward at first. It is the classic turnaround back to E.',
  },
  {
    id: 'Am7', name: 'Am7', full: 'A minor 7th', group: '7th',
    frets: [-1, 0, 2, 0, 1, 0], fingers: [0, 0, 2, 0, 1, 0],
    tip: 'Am with the G string opened up. Soft and floaty.',
  },
  {
    id: 'Em7', name: 'Em7', full: 'E minor 7th', group: '7th',
    frets: [0, 2, 0, 0, 0, 0], fingers: [0, 2, 0, 0, 0, 0],
    tip: 'One finger, six strings. Use it as a rest stop mid-song.',
  },
  {
    id: 'Dm7', name: 'Dm7', full: 'D minor 7th', group: '7th',
    // Middle on the G string, not ring: it is the finger already sitting there
    // in Am7 and Dm, so the change is the index flattening into a barre while
    // the middle stays put. Reaching with the ring spreads the hand for nothing.
    frets: [-1, -1, 0, 2, 1, 1], fingers: [0, 0, 0, 2, 1, 1],
    barres: [{ fret: 1, from: 4, to: 5 }],
    tip: 'A mini barre with the index across the top two strings. Coming from Am7 the middle finger just slides one string over and the index flattens where it already was.',
  },
  {
    id: 'Cmaj7', name: 'Cmaj7', full: 'C major 7th', group: '7th',
    frets: [-1, 3, 2, 0, 0, 0], fingers: [0, 3, 2, 0, 0, 0],
    tip: 'C with the index lifted. Two fingers, very dreamy.',
  },
  {
    id: 'Fmaj7', name: 'Fmaj7', full: 'F major 7th', group: '7th',
    frets: [-1, -1, 3, 2, 1, 0], fingers: [0, 0, 3, 2, 1, 0],
    tip: 'Often substitutes for F in a beginner song. No barre required.',
  },

  // --- color chords ------------------------------------------------------
  {
    id: 'Asus2', name: 'Asus2', full: 'A suspended 2nd', group: 'Sus / add',
    frets: [-1, 0, 2, 2, 0, 0], fingers: [0, 0, 1, 2, 0, 0],
    join: [[2, 3]],              // same mini-barre as A
    tip: 'A with the index lifted off the B string. Lift and drop it while strumming for instant texture.',
  },
  {
    id: 'Asus4', name: 'Asus4', full: 'A suspended 4th', group: 'Sus / add',
    // Pinky, not ring. Held that way the whole A stays down and the pinky drops
    // in front of the ring on the same string — a fretted note beats the one
    // behind it, so nothing has to lift and the A is still there when the pinky
    // comes off. With the mini-barre the join renumbers this back to the ring,
    // which is correct there for the same reason: it is the free finger.
    frets: [-1, 0, 2, 2, 3, 0], fingers: [0, 0, 1, 2, 4, 0],
    join: [[2, 3]],              // same mini-barre as A
    tip: 'Hold a full A and drop the pinky onto the B string in front of the ring finger. Nothing lifts, so A → Asus4 → A is a wiggle rather than a change.',
  },
  {
    id: 'Dsus2', name: 'Dsus2', full: 'D suspended 2nd', group: 'Sus / add',
    frets: [-1, -1, 0, 2, 3, 0], fingers: [0, 0, 0, 1, 3, 0],
    tip: 'D with the high E left open.',
  },
  {
    id: 'Dsus4', name: 'Dsus4', full: 'D suspended 4th', group: 'Sus / add',
    frets: [-1, -1, 0, 2, 3, 3], fingers: [0, 0, 0, 1, 3, 4],
    tip: 'Add the pinky to D. The D → Dsus4 → D wiggle is in a thousand songs.',
  },
  {
    id: 'Esus4', name: 'Esus4', full: 'E suspended 4th', group: 'Sus / add',
    frets: [0, 2, 2, 2, 0, 0], fingers: [0, 2, 3, 4, 0, 0],
    tip: 'E with the G string pushed up a fret.',
  },
  {
    id: 'Cadd9', name: 'Cadd9', full: 'C add 9', group: 'Sus / add',
    // The high E is fretted, not open, and that is the whole point: it puts the
    // pinky where G (4-finger) and Dsus4 already have it, so ring and pinky sit
    // still and only the middle and index step across a string. x32030 is a
    // fine Cadd9 too, but it breaks the anchor this chord exists for.
    frets: [-1, 3, 2, 0, 3, 3], fingers: [0, 2, 1, 0, 3, 4],
    tip: 'Play it next to the 4-finger G: fingers 3 and 4 never leave the strings. Middle on the A, index on the D — index sits nearer the nut, which is where it wants to be.',
  },
  {
    id: 'GB', name: 'G/B', full: 'G major over B', group: 'Sus / add',
    frets: [-1, 2, 0, 0, 0, 3], fingers: [0, 2, 0, 0, 0, 3],
    tip: 'A G with a B in the bass. Perfect walk-down between C and Am.',
  },
  {
    id: 'DFs', name: 'D/F#', full: 'D major over F#', group: 'Sus / add',
    // 2-3-4 across the D triangle, not 2-4-3. The fingers then run in their own
    // order from the bass string outward; the old pairing sent the ring past
    // the pinky to reach the high E, which crosses the hand over itself. This
    // way the ring also stays put on the B string coming from D.
    frets: [2, -1, 0, 2, 3, 2], fingers: [1, 0, 0, 2, 3, 4],
    tip: 'The D triangle handed to the top three fingers — middle on the G, ring on the B, pinky on the high E — which frees the index for the F#. Coming from D the ring never leaves the B string. Most players wrap the thumb over the top instead; either way it bridges G → D/F# → Em beautifully.',
  },

  // --- power chords ------------------------------------------------------
  {
    id: 'E5', name: 'E5', full: 'E power chord', group: 'Power',
    frets: [0, 2, 2, -1, -1, -1], fingers: [0, 1, 3, 0, 0, 0],
    tip: 'No major or minor — just root and fifth. Mute everything above.',
  },
  {
    id: 'A5', name: 'A5', full: 'A power chord', group: 'Power',
    frets: [-1, 0, 2, 2, -1, -1], fingers: [0, 0, 1, 3, 0, 0],
    join: [[2, 3]],              // power chords are routinely one flat finger
    tip: 'Same shape as E5 shifted one string over.',
  },
  {
    id: 'D5', name: 'D5', full: 'D power chord', group: 'Power',
    frets: [-1, -1, 0, 2, 3, -1], fingers: [0, 0, 0, 1, 3, 0],
    tip: 'Three strings, big sound with distortion.',
  },
];

export const CHORD_BY_ID = Object.fromEntries(CHORDS.map((c) => [c.id, c]));

// ---------------------------------------------------------------------------
// Curriculum. Ordered so each stage only needs chords from the stages before it.
// ---------------------------------------------------------------------------

export const STAGES = [
  {
    id: 's1',
    title: 'Your first chords',
    blurb: 'Two- and three-finger shapes that need no stretching. Aim for every string ringing clean before you worry about speed.',
    chords: ['Em', 'A', 'D'],
    changes: [['Em', 'A'], ['A', 'D'], ['Em', 'D']],
    goal: '20 changes per minute on each pair',
    songs: ['Em – D – A is the whole verse of countless folk and rock tunes'],
  },
  {
    id: 's2',
    title: 'The minor family',
    blurb: 'Am is the E shape moved down a string, and Dm sits under your D. Notice the shapes repeating — that is how the fretboard works.',
    chords: ['E', 'Am', 'Dm'],
    changes: [['Am', 'E'], ['Am', 'Dm'], ['Dm', 'E']],
    goal: '25 changes per minute on each pair',
    songs: ['Am – Dm – E is the classic minor-key loop'],
  },
  {
    id: 's3',
    title: 'G, C and D — the big three',
    blurb: 'These three unlock more songs than anything else you will learn. G → C is the one worth grinding, and it is a pivot, not a rebuild: the ring and middle cross to the next string without leaving their fret. Watch those two rather than trying to place all three at once.',
    chords: ['G', 'C', 'D'],
    changes: [['G', 'C'], ['C', 'D'], ['G', 'D']],
    goal: '30 changes per minute on each pair',
    songs: ['G – D – Em – C is Knockin\' on Heaven\'s Door / With or Without You territory'],
  },
  {
    id: 's4',
    title: 'Sevenths and the blues',
    blurb: 'One extra note turns a plain chord into something that leans forward. These are the engine of blues and folk.',
    chords: ['E7', 'A7', 'D7', 'G7', 'B7'],
    changes: [['A7', 'D7'], ['E7', 'A7'], ['G7', 'C'], ['E7', 'B7']],
    goal: '30 changes per minute; play a 12-bar blues in A',
    songs: ['12-bar blues in A: A7 ×4, D7 ×2, A7 ×2, E7, D7, A7, E7'],
  },
  {
    id: 's5',
    title: 'Softening the sound',
    blurb: 'Minor 7ths and major 7ths are usually easier than the chords they replace, and they make simple progressions sound finished.',
    chords: ['Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7'],
    changes: [['Cmaj7', 'Fmaj7'], ['Am7', 'Dm7'], ['Em7', 'Cmaj7']],
    goal: 'Play Cmaj7 – Fmaj7 – Am7 – G smoothly',
    songs: ['Fmaj7 is your stand-in for F until the barre lands'],
  },
  {
    id: 's6',
    title: 'The barre chords',
    blurb: 'Everyone struggles here — it is a technique problem, not a talent problem. Start with the mini F, and practice in short bursts so your hand does not fatigue.',
    chords: ['Fmini', 'F', 'Bm', 'B'],
    changes: [['C', 'Fmini'], ['C', 'F'], ['G', 'Bm'], ['E', 'B']],
    goal: 'Hold F for four clean strums, then 20 changes per minute C → F',
    songs: ['With F and Bm you can play in every key without a capo'],
  },
  {
    id: 's7',
    title: 'Color and movement',
    blurb: 'Small finger moves against a held chord. This is where strumming stops sounding like exercises and starts sounding like music.',
    chords: ['Cadd9', 'G4', 'Dsus4', 'Dsus2', 'Asus2', 'Asus4', 'Esus4', 'GB', 'DFs'],
    changes: [['G4', 'Cadd9'], ['D', 'Dsus4'], ['A', 'Asus4'], ['G', 'DFs']],
    goal: 'Loop G – D/F# – Em – Cadd9 without stopping',
    songs: ['Cadd9 → G (4-finger) is the Oasis/Wonderwall move'],
  },
];

// ---------------------------------------------------------------------------
// Progressions. Roman numerals given in the listed key.
// ---------------------------------------------------------------------------

export const PROGRESSIONS = [
  {
    name: 'The four-chord song',
    numerals: 'I – V – vi – IV',
    note: 'The backbone of modern pop. Once you can loop it you can busk hundreds of songs.',
    keys: [
      { key: 'G', chords: ['G', 'D', 'Em', 'C'] },
      { key: 'C', chords: ['C', 'G', 'Am', 'F'] },
      { key: 'D', chords: ['D', 'A', 'Bm', 'G'] },
    ],
    examples: ['Let It Be (key of C)', "Knockin' on Heaven's Door (G – D – Am – C variant)"],
  },
  {
    name: 'The sensitive loop',
    numerals: 'vi – IV – I – V',
    note: 'The same four chords starting on the minor. Sounds instantly more wistful.',
    keys: [
      { key: 'G', chords: ['Em', 'C', 'G', 'D'] },
      { key: 'C', chords: ['Am', 'F', 'C', 'G'] },
    ],
    examples: ['Used in countless ballads and film cues'],
  },
  {
    name: 'Three-chord rock',
    numerals: 'I – IV – V',
    note: 'The oldest trick in popular music. Every blues, country and early rock tune lives here.',
    keys: [
      { key: 'A', chords: ['A', 'D', 'E'] },
      { key: 'G', chords: ['G', 'C', 'D'] },
      { key: 'E', chords: ['E', 'A', 'B7'] },
    ],
    examples: ['Twist and Shout', 'La Bamba', 'Wild Thing'],
  },
  {
    name: 'Doo-wop / 50s',
    numerals: 'I – vi – IV – V',
    note: 'Warm and nostalgic. Great for practicing the G → Em → C → D circuit.',
    keys: [
      { key: 'C', chords: ['C', 'Am', 'F', 'G'] },
      { key: 'G', chords: ['G', 'Em', 'C', 'D'] },
    ],
    examples: ['Stand By Me', 'Blue Moon'],
  },
  {
    name: 'Minor-key folk',
    numerals: 'i – VII – VI – V',
    note: 'Dark and cinematic. Uses chords you already know from stage 2.',
    keys: [
      { key: 'Am', chords: ['Am', 'G', 'F', 'E'] },
      { key: 'Em', chords: ['Em', 'D', 'C', 'B7'] },
    ],
    examples: ['The "Andalusian cadence" heard in flamenco and rock alike'],
  },
  {
    name: '12-bar blues',
    numerals: 'I7 – IV7 – V7',
    note: '12 bars: I×4, IV×2, I×2, V, IV, I, V. Count the bars out loud until it sticks.',
    keys: [
      { key: 'A', chords: ['A7', 'D7', 'E7'] },
      { key: 'E', chords: ['E7', 'A7', 'B7'] },
    ],
    examples: ['Johnny B. Goode', 'Sweet Home Chicago'],
  },
  {
    name: 'Wonderwall shuffle',
    numerals: 'Em7 – G – Dsus4 – A7sus4',
    note: 'Approximate it with Em7 – G – Dsus4 – Cadd9 while your pinky gets strong.',
    keys: [{ key: 'Em', chords: ['Em7', 'G4', 'Dsus4', 'Cadd9'] }],
    examples: ['The capo-2 busking staple'],
  },
];

// Short chord sequences to play through on the fretboard.
//
// `beats` gives each step's length in the song's own beat, and `meter` how many
// of those make a bar — so Heaven's Door's G and D are two beats of a shared
// 4/4 bar, while Amazing Grace's G runs three bars of 3/4. Without this a
// correct sequence of chords still doesn't sound like the tune, because every
// change lands in the wrong place. `bpm` counts the same beat. Every chord is an
// open shape inside the first three frets, so the whole song fits on the neck
// without moving position. Kept to a handful of steps each — the point is to
// chain changes together, not to memorise an arrangement.
export const SONGS = [
  {
    id: 'horse', name: 'A Horse with No Name', chords: ['Em', 'D', 'Em', 'D'],
    meter: 4, bpm: 120, beats: [4, 4, 4, 4],
    note: 'Two chords, and the pair most often named the easiest song on the guitar. '
      + 'The record uses a D6add9; plain D is the standard beginner stand-in.',
  },
  {
    id: 'warmup', name: 'Warm-up', chords: ['Em', 'A', 'Em', 'D'],
    meter: 4, bpm: 100, beats: [4, 4, 4, 4],
    note: 'Not a song — three easy shapes in a loop, to get the hand moving.',
  },
  {
    // Every change here is a bar later than it first looks, because the tune
    // starts on a pickup beat: "A-" is the last beat of the bar before bar 1.
    // Read off the lyric instead of the bar count and the F lands on "grace"
    // and the V7 under "saved a wretch" — both a bar early, both sung against
    // the chord rather than on it, which is what made the playback sour.
    //
    // "Me" is a long held G, so it gets a bar of plain G before the 7th comes
    // in to lead back to C. G7 from the start put its F right under that note
    // for two bars, the harshest spot in the verse. C7 does the same leading
    // job into each F.
    id: 'grace', name: 'Amazing Grace',
    chords: ['C', 'C7', 'Fmini', 'C', 'G', 'G7', 'C', 'C7', 'Fmini', 'C', 'Am', 'G7', 'C'],
    meter: 3, bpm: 92, beats: [3, 3, 3, 9, 3, 3, 3, 3, 3, 3, 3, 3, 6],
    note: 'The whole verse, 16 bars of 3/4. Written in E on the sheet this came '
      + 'from and taken down to C, which sits lower and is easier to sing. The IV '
      + 'lands on "sweet", the V on "me", and the vi under "was blind". C7 and '
      + 'the G7 after G are passing chords, one finger away from the chord '
      + 'before. F is the easy four-string one.',
  },
  {
    id: 'heaven', name: "Heaven's Door", chords: ['G', 'D', 'Am', 'G', 'D', 'C'],
    meter: 4, bpm: 72, beats: [2, 2, 4, 2, 2, 4],
    note: 'The whole verse is these six.',
  },
  {
    id: 'letitbe', name: 'Let It Be', chords: ['C', 'G', 'Am', 'Fmini', 'C', 'G', 'Fmini', 'C'],
    meter: 4, bpm: 72, beats: [2, 2, 2, 2, 2, 2, 2, 2],
    note: 'The whole verse: C G | Am F | C G | F C, with the easy F.',
  },
  {
    id: 'rising', name: 'Rising Sun', chords: ['Am', 'C', 'D', 'Fmini', 'Am', 'C', 'E'],
    meter: 6, bpm: 156, beats: [6, 6, 6, 6, 6, 6, 12],
    note: 'A minor key that borrows a major D and E — that is what gives it the sound.',
  },
  {
    id: 'blues', name: '12-bar blues', chords: ['A7', 'D7', 'A7', 'E7', 'D7', 'A7', 'E7'],
    meter: 4, bpm: 100, beats: [16, 8, 8, 4, 4, 4, 4],
    note: 'The 12 bars as their seven changes, ending on the turnaround back to A7.',
  },
  {
    // The 4-finger G, not the 3-finger one: it is the only G that puts the ring
    // and pinky on the 3rd fret of the top two strings, which is what the other
    // three chords here also want. With the plain G the note below was a lie —
    // every finger moved on every change.
    id: 'britpop', name: 'Britpop loop', chords: ['Em', 'G4', 'Dsus4', 'Cadd9'],
    meter: 4, bpm: 87, beats: [4, 4, 4, 4],
    note: 'Once the G is down, fingers 3 and 4 stay on the top two strings for the rest of the loop.',
  },
];

// Strumming patterns for automatic playback, as [beat offset within the bar,
// direction]. A 4/4 pattern doesn't fit a waltz or a 6/8, so there's one per
// meter rather than one for everything.
// [beat offset in the bar, direction, how hard]. The third number matters more
// than it looks: strumming every beat at the same strength is what makes an
// automatic pattern sound like a metronome rather than a hand. Beat one carries
// the bar, the offbeat brushes are light.
const STRUM_BY_METER = {
  // The one everyone uses: D - D U - U D U across the eight eighths.
  4: [[0, 'down', 1], [1, 'down', 0.7], [1.5, 'up', 0.5], [2.5, 'up', 0.5], [3, 'down', 0.75], [3.5, 'up', 0.5]],
  // Waltz: down, down-up, down-up, leaning on the one. Three bare downstrokes
  // is a documented beginner option but comes out stiff at speed.
  3: [[0, 'down', 1], [1, 'down', 0.65], [1.5, 'up', 0.45], [2, 'down', 0.65], [2.5, 'up', 0.45]],
  // 6/8 rolls in two groups of three.
  6: [[0, 'down', 1], [1, 'up', 0.45], [2, 'up', 0.45], [3, 'down', 0.8], [4, 'up', 0.45], [5, 'up', 0.45]],
};

/**
 * Expand a song into the strums that actually play it: walks the whole thing in
 * beats and lays the meter's pattern over the top, so a chord starting halfway
 * through a bar picks up that bar's remaining strums rather than restarting the
 * pattern. Pure, so the timing can be checked without listening to it.
 */
export function strumSchedule(song) {
  const pattern = STRUM_BY_METER[song.meter] || STRUM_BY_METER[4];
  const total = song.beats.reduce((a, b) => a + b, 0);

  // Which chord is sounding at a given beat.
  const spans = [];
  let at = 0;
  song.chords.forEach((id, i) => {
    spans.push({ from: at, to: at + song.beats[i], id });
    at += song.beats[i];
  });

  const out = [];
  for (let bar = 0; bar * song.meter < total; bar++) {
    for (const [offset, direction, velocity] of pattern) {
      const beat = bar * song.meter + offset;
      if (beat >= total) break;
      const span = spans.find((s) => beat >= s.from && beat < s.to);
      if (span) out.push({ beat, chord: span.id, direction, velocity });
    }
  }
  return out;
}

/**
 * The strums for one step, timed from the moment you form that chord.
 *
 * Unlike strumSchedule this restarts the pattern at each chord rather than
 * carrying it across bar lines. When a person is fretting each shape in their
 * own time the continuity is already broken, and slicing the continuous
 * schedule would leave chords whose first strum falls half a beat late — you'd
 * press and hear nothing.
 */
export function stepStrums(song, index) {
  const pattern = STRUM_BY_METER[song.meter] || STRUM_BY_METER[4];
  const beats = song.beats[index];
  const out = [];
  for (let bar = 0; bar * song.meter < beats; bar++) {
    for (const [offset, direction, velocity] of pattern) {
      const at = bar * song.meter + offset;
      if (at >= beats) break;
      out.push({ offset: at, direction, velocity });
    }
  }
  return out;
}

// Strumming patterns, written as down/up over one bar of 4/4.
export const STRUMS = [
  { name: 'All down', pattern: ['D', 'D', 'D', 'D'], counts: ['1', '2', '3', '4'], note: 'Start here. Keep the wrist loose and the tempo dead even.' },
  { name: 'Down-up eighths', pattern: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'], counts: ['1', '&', '2', '&', '3', '&', '4', '&'], note: 'Your hand never stops moving — that constant motion is the whole skill.' },
  { name: 'The one everyone uses', pattern: ['D', '', 'D', 'U', '', 'U', 'D', 'U'], counts: ['1', '&', '2', '&', '3', '&', '4', '&'], note: 'D – D U – U D U. Keep strumming through the gaps, just miss the strings.' },
  { name: 'Folk / campfire', pattern: ['D', '', 'D', 'U', 'D', 'U', 'D', 'U'], counts: ['1', '&', '2', '&', '3', '&', '4', '&'], note: 'A touch busier. Accent beats 2 and 4.' },
];
