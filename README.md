# Chord Practice

A mobile-first web app for learning guitar chords on your phone. No build step, no
dependencies, no accounts — just static files.

**Live site:** https://chord-practice.jasonsuttles.dev

## What's in it

- **Learn** — a seven-stage path, ordered so each stage only uses shapes from the
  stages before it. Mark chords as learned; progress is saved on the device.
- **Chords** — all 35 shapes, with search and filters. Every chord opens a sheet
  with an SVG diagram, a per-string breakdown, a technique tip, and playback.
- **Play** — a life-size slice of *your* guitar's neck. Pick the instrument you
  actually own — steel-string acoustic (the default), electric, short scale,
  parlor, 3/4 size or classical — and frets 1-3 are drawn at that guitar's true
  spacing (36.2 / 34.2 / 32.3mm on a dreadnought, 33.5 / 31.6 / 29.8mm on a 3/4
  size) and its string spacing. The position dots are asked separately, because
  both conventions are current on ordinary acoustics — 5, 7, 9 and 12, or the
  same plus a 3rd-fret dot — and two dreadnoughts of the same scale disagree. So
  the shape your
  hand makes on the glass is the shape it makes on the instrument. Place every
  numbered finger on its target and the chord only sounds once the whole shape is
  genuinely held — one finger per position, pressed just behind the fret.

  Fifteen chords to drill on their own, and eight songs to play through. Hold a
  shape and the phone strums that chord's bar in the song's own rhythm before
  moving on; while the bar plays, the next chord is outlined on the neck, and any
  finger that doesn't move is tagged *stays*. You change by moving only the
  fingers that differ, without taking your hand off the glass — which is what a
  real change is. Bars can be slowed to 70% or half speed while a change is new.
- **Practice**
  - *One-minute changes* — the JustinGuitar drill: pick two chords, swap for 60
    seconds, tap on each clean change. Personal bests are stored per chord pair.
  - *Chord changer* — a metronome that calls chords on the downbeat at your tempo,
    so you learn to change in time rather than whenever you happen to be ready.
  - *Strumming patterns* — four patterns with a click track and a moving down/up guide.
- **Songs** — seven chord *progressions* (I–V–vi–IV, I–IV–V, 12-bar blues and
  friends), each in one to three keys, playable and loadable straight into the
  chord changer. The named songs you play through a bar at a time live in **Play**.

Chords are played on a recorded steel-string acoustic: every string at every fret
the app uses, picked softly and hard. The recordings are 1.5MB, fetched once, and
the whole app still works offline after that.

The recordings come from [Meta Open Sound](https://github.com/facebookincubator/Meta-open-sound)
(Meta Steel Guitar, CC0). `tools/make-sounds.mjs` levels them, tunes each one to
within two cents, and packs them into the two files in `sounds/`.

## Built for a phone

- Installable to the home screen (PNG icons — iOS ignores SVG ones) and fully usable
  offline behind a cache-first service worker.
- Timed drills hold a screen wake lock so the phone doesn't dim mid-count, and the
  one-minute countdown runs against a wall-clock deadline so it can't drift or stall.
  Metronomes stop when you switch away rather than bursting on return.
- The recordings are decoded once, before the first chord, and each string sounds
  one note at a time, so re-strumming never piles up more than six strings.
- Tap targets are at least 44px, double-tap zoom is disabled on controls, and the
  fretboard claims its touches outright, so the page can't scroll out from under
  the hand holding a shape on it.
- Vibration marks each finger landing, and every strum ticks once per string, in
  the order the pick crosses them, with rapid pulses coalesced — they cancel each other otherwise, so three fingers
  landing together felt like nothing. The control is always shown, because "I
  feel nothing" has to be distinguishable from "this browser has no vibration
  API", which is every iPhone.
- Verified with no layout overflow from 320px up, plus landscape.
- Asks the platform to lock to portrait where that's allowed (an installed PWA on
  Android), and since neither a browser tab nor iOS honors that, a phone held in
  landscape gets a dismissible banner explaining how to lock rotation by hand.

## Running locally

The app itself has no dependencies and no build step, so any static server works
(ES modules and the service worker need HTTP, not `file://`):

```sh
npm run serve      # or: python3 -m http.server 8000
```

## Tests

```sh
npm install
npm test
```

Drives the real app in headless Chromium. Every assertion exists because
something actually broke:

- **Layout** — 7 phone sizes × 9 routes: no horizontal overflow, nothing spilling
  its container, no clipped tab labels, no console errors, tap targets ≥ 40px.
- **Regressions** — the chord sheet used to leave an invisible tap-blocking
  overlay after closing; a deep-linked sheet's close button navigated off the
  site; clearing the drill's chord list crashed.
- **Offline** — reloads with the network cut and still runs.
- **Fretboard geometry** — asserts frets and string spacing land within 0.5mm of
  the selected neck, that changing the guitar really moves the frets, that the
  dot pattern is settable on its own and survives switching guitars without
  moving the frets, that no chord's finger targets fall off the board, and that
  a phone too small to fit a real neck *says so* rather than quietly shrinking.
  Also that every chord shows the fingering it is taught with: A as the
  mini-barre, Em, Am and Dsus4 with separate fingers.
- **Touch honesty** — the chord sounds only for one finger per target. Joined A
  presents two spots: it sounds for two touches one-per-spot, and stays silent
  one finger short, for a single broad touch straddling both, and for the right
  shape on the wrong fret. Staggered fingers sharing a fret each count, a held
  finger can roll a little without being dropped, and the chord follows the last
  finger within 200ms.
- **Carrying fingers** — a song advances with no finger ever lifting off; the
  ones that don't move are marked *stays*; a chord lasting two bars carries
  through the bar line without a lift; leftover fingers that happen to cover the
  next shape don't walk the song forward on their own; and carrying a chord over
  a bar line doesn't record a falsely fast "best" time.
- **Sound** — every recorded pluck is the note it's filed under and starts on
  time, and a new strum or chord leaves none of the old notes ringing.
- **Song timing** — checked as arithmetic rather than by listening: every strum
  lands on the chord current at that beat, the pattern runs across mid-bar
  changes, forming a shape strums a whole bar rather than striking once, and half
  speed really does stretch the bar.
- **Handover** — progress sent from the old address joins what's already saved here,
  keeps the better score and the longer streak, and a damaged link changes nothing.
  Someone with the old app cached and installed is forwarded with their progress.
- **Cache busting** — end to end; see below.

Set `CHROMIUM_PATH` if Playwright's bundled browser isn't available.

`npm run icons` regenerates the PNG app icons from the SVG sources.

## Cache busting

The service worker's cache name is what invalidates it, and bumping it by hand is
a step you only notice when you forget — the failure is silent, and people keep
running the old app. So it isn't done by hand:

- `tools/stamp-sw.mjs` (`npm run stamp`) hashes the shipped bytes and writes the
  result into the cache name. Every deploy runs it, so each one that
  changes a file changes the cache name. The value committed to git is only a
  placeholder — don't edit it by hand.
- The fetch strategy is stale-while-revalidate: a cached response is served
  immediately and refreshed in the background, so even a missed stamp heals
  itself on the next load rather than persisting forever.
- The same stamp writes the deployed commit into the worker, and the app prints
  both under the last view: `build 4f2a91c · cache 79f2ff58961f`. The commit says
  which source this came from, the cache name which copy of the bytes is being
  served. Both moving means a deploy landed; the commit moving on its own means
  that commit changed nothing shipped, which is the cache doing its job rather
  than failing at it. The commit is kept out of the hash — it lives in `sw.js`,
  which is excluded — so naming it can't invalidate a cache that is still good.
- `npm test` checks that every shipped module is precached — adding a module and
  forgetting to list it is a bug that only appears offline — that every precached
  file actually exists and serves, and that after a deploy the line on screen
  names the new build rather than the one it replaced.

## Deployment

`wrangler.jsonc` describes the site and `.assetsignore` says which files are public.
Cloudflare Workers Builds deploys every push to `main` to
https://chord-practice.jasonsuttles.dev and gives each pull request a preview address.
Connect it once: **Workers & Pages → Create → import `learn-guitar`**, with the build
command left empty. Wrangler runs the cache stamp itself.

The app used to live at https://djeisen642.github.io/learn-guitar/. That address now
serves only `old-address/`, which sends people here along with their saved progress.

## Layout

```
index.html        app shell: header, view container, bottom tab bar, chord sheet
styles.css        all styling; dark and light themes, safe-area aware
sw.js             cache-first service worker for offline use
CLAUDE.md         the conventions this code is kept to — read before changing it

js/app.js         boot: wires the modules below together and renders once
js/router.js      hash -> view, and the tab that goes with it
js/chrome.js      the frame around the view: streak badge, tabs, rotation tip
js/lifecycle.js   what a view registers so navigating away really stops it

js/data.js        chord shapes, curriculum stages, progressions, songs, strums
js/store.js       localStorage progress: learned chords, best scores, day streak
js/notes.js       tuning, and the note each string of a chord sounds
js/audio.js       six strings that ring and choke, and the metronome click
js/samples.js     where each recorded note sits in sounds/, and decoding them
js/haptics.js     vibration, and an honest answer about whether it works here
js/dom.js         the element helper every view builds with
js/wake.js        screen wake lock, and stopping when the user looks away
js/metronome.js   look-ahead beat scheduler, shared by the two click-track views
js/diagram.js     renders a chord as an inline SVG diagram
js/updates.js     picking up a newly deployed version
js/handover.js    progress sent along by the app's old address
js/version.js     which build is running: commit and cache name

js/fretboard.js   Play: what's drawn, what the touches mean, what the buttons do
js/neck.js        the geometry behind it — no DOM, so it can be checked directly
js/shapes.js      a chord's frets and fingers -> one target per finger
js/playback.js    playing a song in its own rhythm, and the practice tempo

js/views/*.js     one file per screen, plus shared.js for the common pieces

sounds/           the recorded guitar strings

old-address/      what GitHub Pages serves: a forward to the new address

tests/            npm test: layout, sound, fretboard and caching suites, and the server
tools/            icon and sound generation, and the service worker's cache stamp
```

Chord data uses one convention throughout: `frets` and `fingers` run from the low E
(6th string) to the high E (1st), with `-1` for muted and `0` for open.

The conventions the layout depends on — one responsibility per module, cleanup
registered through `lifecycle.js`, screens handing work to each other through the
URL rather than a shared variable — are written down in `CLAUDE.md`, along with
the traps that aren't visible from the code.
