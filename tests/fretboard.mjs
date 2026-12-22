// The fretboard's two promises, checked against reality.
//
//  1. It is a real neck, not a picture of one — frets and strings land where
//     the selected guitar puts them, or the app says plainly that it scaled
//     down. "Life size" is a claim about one instrument, so changing which
//     instrument has to actually move the frets.
//  2. A chord only sounds when the shape is genuinely held. Adjacent targets sit
//     ~7mm apart with a ~5mm touch tolerance, so one broad touch overlaps two of
//     them; without one-to-one matching a sloppy shape would pass.

import { SONGS, CHORD_BY_ID, strumSchedule } from '../js/data.js';
import { GUITARS, DEFAULT_GUITAR, matchTouches, stringX, targetRect } from '../js/neck.js';
import { targetsFor } from '../js/shapes.js';

const PX_PER_MM = 6.05;             // must match js/fretboard.js
// Which instrument the numbers below describe is read from the app; the fret
// math is worked out here rather than imported, so the suite stays an
// independent oracle for the geometry it is checking.
const SHIPPED = GUITARS.find((g) => g.id === DEFAULT_GUITAR);
const SCALE_MM = SHIPPED.scaleMM;
const fretMM = (n) => SCALE_MM - SCALE_MM / Math.pow(2, n / 12);

export async function run(browser, base, log) {
  const problems = [];
  const fail = (s) => { problems.push(s); log(`  ✗ ${s}`); };
  const pass = (s) => log(`  ✓ ${s}`);

  // --- song data -----------------------------------------------------------
  // The board only draws frets 1-3, so a song reaching past that would put
  // finger targets off the neck entirely.
  for (const s of SONGS) {
    const missing = s.chords.filter((id) => !CHORD_BY_ID[id]);
    const deep = s.chords.filter((id) => CHORD_BY_ID[id] && Math.max(...CHORD_BY_ID[id].frets) > 3);
    if (missing.length) fail(`song "${s.name}" uses unknown chords: ${missing.join(', ')}`);
    else if (deep.length) fail(`song "${s.name}" needs frets past 3: ${deep.join(', ')}`);
    else if (s.chords.length < 3) fail(`song "${s.name}" is only ${s.chords.length} chords`);

    // Timing has to line up with the chords or the playback drifts, and the
    // beats have to add up to whole bars or the sequence isn't the tune.
    if (!s.beats || s.beats.length !== s.chords.length) {
      fail(`song "${s.name}" has ${s.beats?.length ?? 0} beat counts for ${s.chords.length} chords`);
    } else if (s.beats.some((b) => !(b > 0))) {
      fail(`song "${s.name}" has a non-positive beat count`);
    } else {
      const total = s.beats.reduce((a, b) => a + b, 0);
      if (total % s.meter !== 0) {
        fail(`song "${s.name}" is ${total} beats, not a whole number of ${s.meter}-beat bars`);
      }
    }
  }
  const bars = SONGS.map((s) => `${s.name.split(' ')[0]} ${s.beats.reduce((a, b) => a + b, 0) / s.meter}`);
  pass(`all ${SONGS.length} songs fit the first three frets and fill whole bars (${bars.join(', ')})`);

  // --- automatic strumming -------------------------------------------------
  // Checked as a pure schedule rather than by listening: real-time playback of
  // a 29-second blues is a slow and flaky way to assert arithmetic.
  for (const s of SONGS) {
    const sched = strumSchedule(s);
    const total = s.beats.reduce((a, b) => a + b, 0);
    if (!sched.length) { fail(`song "${s.name}" produces no strums`); continue; }
    if (sched.some((x) => x.beat >= total || x.beat < 0)) fail(`song "${s.name}" strums outside its own length`);
    if (sched.some((x, i) => i && x.beat <= sched[i - 1].beat)) fail(`song "${s.name}" strums out of order`);
    // Every strum at the same strength is what makes a pattern sound like a
    // metronome. Beat one has to carry more than the offbeats.
    if (sched.some((x) => !(x.velocity > 0 && x.velocity <= 1))) fail(`song "${s.name}" has a strum with no usable velocity`);
    if (new Set(sched.map((x) => x.velocity)).size < 2) fail(`song "${s.name}" strums every beat equally hard`);
    if (!sched.some((x) => x.direction === 'up')) fail(`song "${s.name}" never strums upward`);
    // Every strum must sound the chord that is actually current at that beat.
    let at = 0;
    const spans = s.chords.map((id, i) => { const from = at; at += s.beats[i]; return { from, to: at, id }; });
    const wrong = sched.filter((x) => {
      const span = spans.find((sp) => x.beat >= sp.from && x.beat < sp.to);
      return !span || span.id !== x.chord;
    });
    if (wrong.length) fail(`song "${s.name}" has ${wrong.length} strums on the wrong chord`);
  }

  // A chord starting halfway through a bar must pick up that bar's remaining
  // strums, not restart the pattern — otherwise the groove resets on every
  // mid-bar change, which is most of Heaven's Door and all of Let It Be.
  {
    const heaven = SONGS.find((s) => s.id === 'heaven');
    const firstBar = strumSchedule(heaven).filter((x) => x.beat < heaven.meter);
    const shape = firstBar.map((x) => `${x.beat}${x.chord}`).join(' ');
    if (shape !== '0G 1G 1.5G 2.5D 3D 3.5D') fail(`mid-bar chord change resets the strum pattern: ${shape}`);
    else pass(`strum pattern runs across mid-bar chord changes (${shape})`);
  }
  pass(`${SONGS.map((s) => strumSchedule(s).length).reduce((a, b) => a + b, 0)} strums scheduled across ${SONGS.length} songs`);

  // --- which finger covers what --------------------------------------------
  // E's middle and ring share a fret on neighboring strings, so real fingers
  // stagger. Here one is perfectly placed for height but lies between the two
  // strings, a touch nearer the wrong one, and the other is dead on its string
  // but high in the cell. Both spots are honestly covered.
  {
    const targets = targetsFor(CHORD_BY_ID.E).filter((t) => t.fret === 2);
    const boardW = 45 * PX_PER_MM;
    const [low, high] = targets.map((t) => targetRect(t, targets, PX_PER_MM, boardW));
    const [lowX, highX] = targets.map((t) => stringX(t.strings[0], PX_PER_MM));
    const between = { x: lowX + (highX - lowX) * 0.55, y: low.cy };
    const staggered = { x: highX, y: high.y1 + 10 };
    const match = (ts, ...touches) => matchTouches(ts, touches, PX_PER_MM, boardW).size;
    if (match(targets, between, staggered) !== 2) fail('two staggered fingers in one fret only count as one');
    else pass('staggered fingers sharing a fret each get their own spot');

    // Landing 2mm outside is a miss. Rolling 2mm outside while holding isn't.
    const outside = { x: low.cx, y: low.y2 + 2 * PX_PER_MM };
    const holding = targets.map((t) => ({ ...t, covered: true }));
    if (match(targets, outside)) fail('a finger landing 2mm past the fret counts as on it');
    else if (!match(holding, outside)) fail('a held finger is dropped for rolling 2mm');
    else pass('a finger has to land on its spot, but can roll a little once there');
  }

  // --- geometry ------------------------------------------------------------
  for (const [name, w, h] of [['Galaxy S23', 360, 780], ['iPhone 12', 390, 844], ['Pixel 7', 412, 915]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
    await page.goto(`${base}#/play`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);

    const g = await page.evaluate(() => ({
      width: document.querySelector('.fb').getBoundingClientRect().width,
      frets: [...document.querySelectorAll('.fb-fret')].map((f) => parseFloat(f.style.top)),
      strings: [...document.querySelectorAll('.fb-string')].map((s) => parseFloat(s.style.left)),
      stat: document.querySelector('.fb-stat').textContent,
    }));
    const mm = (px) => px / PX_PER_MM;
    const scale = mm(g.frets[0]) / fretMM(1);

    if (scale > 0.99) {
      for (let n = 1; n <= 3 && n <= g.frets.length; n++) {
        const off = Math.abs(mm(g.frets[n - 1]) - fretMM(n));
        if (off > 0.5) fail(`${name}: fret ${n} is ${off.toFixed(1)}mm off a real neck`);
      }
      const gap = mm(g.strings[1] - g.strings[0]);
      if (Math.abs(gap - SHIPPED.stringMM) > 0.2) fail(`${name}: string spacing ${gap.toFixed(1)}mm, a ${SHIPPED.full} is ${SHIPPED.stringMM}mm`);
      if (!/life size/.test(g.stat)) fail(`${name}: at life size but says "${g.stat}"`);
      pass(`${name}: life size — neck ${mm(g.width).toFixed(1)}mm wide, frets true to 0.5mm`);
    } else {
      // Too small for a real neck is allowed; quietly pretending isn't.
      if (!/\d+% size/.test(g.stat)) fail(`${name}: scaled to ${(scale * 100).toFixed(0)}% but says "${g.stat}"`);
      else pass(`${name}: too small for a real neck, and says so ("${g.stat}")`);
    }

    // Targets must name the finger, not just number it — "1" means nothing to
    // someone who has never been told the numbering.
    const labels = await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => ({
      num: t.querySelector('.fb-target-num')?.textContent,
      name: t.querySelector('.fb-target-name')?.textContent,
      w: Math.round(t.getBoundingClientRect().width),
      h: Math.round(t.getBoundingClientRect().height),
    })));
    const named = ['index', 'middle', 'ring', 'pinky'];
    for (const l of labels) {
      if (!named.some((n) => l.name?.startsWith(n))) fail(`${name}: target ${l.num} labeled "${l.name}"`);
      // A circle the size of a fingertip was too small to hit or to label.
      if (l.w < 30 || l.h < 60) fail(`${name}: target ${l.num} only ${l.w}x${l.h}px`);
    }
    if (labels.length) pass(`${name}: targets name the finger`);

    // A's three fingers in one fret become the mini-barre people actually play:
    // index across D and G, middle on B.
    const shapeOf = async (pick) => {
      await page.locator('.fb-pick', { hasText: new RegExp(`^${pick}$`) }).first().click();
      await page.waitForTimeout(200);
      return page.evaluate(() => [...document.querySelectorAll('.fb-target')]
        .map((t) => t.querySelector('.fb-target-name').textContent));
    };
    const amaj = await shapeOf('A');
    if (amaj.join(' + ') !== 'index ×2 + middle') fail(`${name}: A should be the mini-barre "index ×2 + middle", got ${amaj.join(' + ')}`);
    else pass(`${name}: A joins to "${amaj.join(' + ')}"`);

    // Everything else keeps the fingering it is taught with. Two dots side by
    // side in one fret is not a reason to merge them: Em, E, Am and Dsus4 are
    // all played with separate fingers, and merging them would drill a shape
    // that doesn't exist on a real guitar.
    for (const [id, want] of [['Em', 'middle + ring'], ['Am', 'middle + ring + index'], ['Dsus4', 'index + ring + pinky']]) {
      const got = await shapeOf(id);
      if (got.join(' + ') !== want) fail(`${name}: ${id} should stay "${want}", got ${got.join(' + ')}`);
      else pass(`${name}: ${id} keeps its written fingering ("${want}")`);
    }

    // Joining is still a choice: off, A is three fingers again.
    const joinBtn = page.locator('.fb-join');
    await joinBtn.click();
    const solo = await shapeOf('A');
    if (solo.length !== 3) fail(`${name}: with joining off A should be three fingers, got ${solo.join(', ')}`);
    else if (solo.some((l) => l.includes('×2'))) fail(`${name}: joining off but still paired: ${solo.join(', ')}`);
    else pass(`${name}: the join toggle turns A back into three separate fingers`);

    // A major puts three fingers on neighboring strings at one fret. The middle
    // one must stay inside its 7.3mm lane — widening it would start accepting
    // the neighboring string, which is a wrong note — while still standing the
    // full height of the fret cell, where the pitch is identical anyway.
    if (scale > 0.99) {
      // A major is the case that matters: three fingers on neighboring strings
      // in one fret, so the middle one is hemmed in on both sides. A chord like
      // Em only crowds one side, and there the lane is allowed to widen.
      // Joining is still off from the check above, which is what puts three
      // separate fingers in the fret to crowd each other.
      await page.locator('.fb-pick', { hasText: /^A$/ }).first().click();
      await page.waitForTimeout(250);
      const boxed = (await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => ({
        name: t.querySelector('.fb-target-name')?.textContent,
        w: t.getBoundingClientRect().width,
        h: t.getBoundingClientRect().height,
      })))).find((l) => l.name === 'middle');
      if (!boxed) fail(`${name}: no middle-finger target to measure`);
      else {
        const wide = boxed.w / PX_PER_MM;
        const tall = boxed.h / PX_PER_MM;
        if (wide > SHIPPED.stringMM + 0.3) fail(`${name}: boxed-in target ${wide.toFixed(1)}mm wide, past the ${SHIPPED.stringMM}mm string lane`);
        else if (tall < 28) fail(`${name}: target ${tall.toFixed(1)}mm tall, fret cell is ~34mm`);
        else pass(`${name}: boxed-in target ${wide.toFixed(1)}×${tall.toFixed(1)}mm — full cell, never past the lane`);
      }
    }
    await joinBtn.click();     // back to the shipped default for the rest

    // The outer string belongs against the rim, where a finger curling over the
    // edge lands. The fretboard past it is clipped off rather than reached over.
    const edgeMM = await page.evaluate(() => {
      const s = [...document.querySelectorAll('.fb-string')].pop().getBoundingClientRect();
      return window.innerWidth - (s.left + s.width / 2);
    }) / PX_PER_MM;
    if (edgeMM > 3) fail(`${name}: outer string ${edgeMM.toFixed(1)}mm inside the edge — should be flush`);
    else if (edgeMM < 0.5) fail(`${name}: outer string clipped off the screen entirely`);
    else pass(`${name}: outer string ${edgeMM.toFixed(1)}mm from the rim`);

    // The narrow column must not clip its own labels.
    const clipped = await page.evaluate(() => [...document.querySelectorAll('.fb-pick')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent));
    if (clipped.length) fail(`${name}: side list clips ${clipped.join(', ')}`);
    else pass(`${name}: every song and chord label fits the column`);

    // Every chord's targets must sit on the board.
    for (const id of ['C', 'G', 'A', 'Fmini']) {
      await page.locator('.fb-pick', { hasText: new RegExp(`^${id === 'Fmini' ? 'F' : id}$`) }).first().click();
      await page.waitForTimeout(200);
      const off = await page.evaluate(() => {
        const b = document.querySelector('.fb').getBoundingClientRect();
        return [...document.querySelectorAll('.fb-target')]
          .filter((t) => { const r = t.getBoundingClientRect(); return r.bottom > b.bottom + 1 || r.top < b.top - 1; })
          .length;
      });
      if (off) fail(`${name}: ${id} has ${off} finger target(s) off the board`);
    }
    await page.close();
  }

  // --- the neck is the player's guitar ------------------------------------
  // Drawn against the wrong instrument, life size is worse than a diagram: the
  // hand learns a shape it then has to unlearn, and nothing on screen says so.
  // Picking a guitar has to really move the frets and the position dots.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => fail(`pageerror: ${e.message}`));
    await page.goto(`${base}#/play`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);

    const read = () => page.evaluate(() => ({
      name: document.querySelector('.fb-guitar')?.textContent,
      frets: [...document.querySelectorAll('.fb-fret')].map((f) => parseFloat(f.style.top)),
      inlays: [...document.querySelectorAll('.fb-inlay')].map((f) => parseFloat(f.style.top)),
    }));
    // Which fret cell a dot sits in, counted off the wires actually drawn — so
    // this holds whether or not the board came out life size.
    const cellOf = (top, frets) => frets.filter((f) => f < top).length + 1;
    const dots = (g) => g.inlays.map((t) => cellOf(t, g.frets));

    // Walk the whole list by tapping, stopping when it comes back around.
    const seen = [];
    for (let i = 0; i < 12; i++) {
      const g = await read();
      if (!g.name) break;
      if (seen.some((s) => s.name === g.name)) break;
      seen.push(g);
      await page.locator('.fb-guitar').click();
      await page.waitForTimeout(150);
    }

    if (seen.length < 4) {
      fail(`only ${seen.length} guitar(s) to choose from`);
    } else {
      pass(`${seen.length} guitars offered, and the picker cycles back around (${seen.map((g) => g.name).join(', ')})`);

      // The default is what most people learning from a phone are holding.
      if (seen[0].name !== 'Acoustic') fail(`the neck starts as "${seen[0].name}", not the steel-string acoustic`);
      else pass('the neck starts as a steel-string acoustic');

      // A scale length you can't see is a scale length nobody can trust: the
      // shortest neck's 1st fret has to sit visibly nearer the nut.
      const first = seen.map((g) => g.frets[0]);
      const spread = Math.max(...first) - Math.min(...first);
      if (spread < 5) fail(`every guitar puts fret 1 within ${spread.toFixed(1)}px — the choice isn't reaching the geometry`);
      else pass(`fret 1 moves ${spread.toFixed(1)}px (${(spread / PX_PER_MM).toFixed(1)}mm) across the guitars`);

      // The dot at the 3rd fret is the mismatch a player spots without a ruler,
      // so each guitar has to start on the pattern it usually ships with.
      if (dots(seen[0]).includes(3)) fail('the acoustic neck starts with an electric\'s 3rd-fret dot');
      else if (!seen.some((g) => dots(g).includes(3))) fail('no guitar in the list starts with a 3rd-fret dot');
      else pass('each guitar starts on the dot pattern it usually ships with');
    }

    // ...but the pattern is not a fact about the body. Both conventions are
    // current on ordinary steel-string acoustics, so it has to be settable on
    // its own, and the answer has to outlive switching guitars — the player's
    // neck didn't change when they corrected the scale length.
    {
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(600);

      const base0 = await read();
      const patterns = [];
      for (let i = 0; i < 6; i++) {
        const g = await read();
        const name = await page.locator('.fb-dots').textContent();
        if (patterns.some((p) => p.name === name)) break;
        patterns.push({ name, cells: dots(g) });
        await page.locator('.fb-dots').click();
        await page.waitForTimeout(150);
      }
      const withDot3 = patterns.find((p) => p.cells.includes(3));
      if (patterns.length < 2) fail(`the dot pattern only offers ${patterns.length} option(s)`);
      else if (!withDot3) fail('the acoustic can never be given a 3rd-fret dot');
      else pass(`the dot pattern is settable on its own (${patterns.map((p) => p.name).join(', ')})`);

      // Choosing dots must not quietly move the frets, and vice versa.
      const now = await read();
      if (Math.abs(now.frets[0] - base0.frets[0]) > 0.5) fail('changing the dot pattern moved the frets');
      else pass('changing the dot pattern leaves the scale length alone');

      // Bounded, because npm test is this repo's only gate: a suite that hangs
      // waiting for a state the app can no longer reach reports nothing at all,
      // which is strictly worse than reporting the failure.
      const tapUntil = async (sel, done, what) => {
        for (let i = 0; i < 12; i++) {
          if (await done()) return true;
          await page.locator(sel).click();
          await page.waitForTimeout(150);
        }
        fail(`${what} never came up after 12 taps of ${sel}`);
        return false;
      };

      // Set the 3rd-fret pattern, then switch guitars: the dots must survive.
      if (await tapUntil('.fb-dots', async () => dots(await read()).includes(3), 'a 3rd-fret dot')
        && await tapUntil('.fb-guitar', async () => (await read()).name === 'Electric', 'the electric')
        && await tapUntil('.fb-guitar', async () => (await read()).name === 'Acoustic', 'the acoustic again')) {
        if (!dots(await read()).includes(3)) fail('picking a guitar threw away the chosen dot pattern');
        else pass('a chosen dot pattern survives switching guitars');
      }
    }

    // Both buttons name what the board is actually drawn as. They used to be
    // labeled once at construction, before the first measure() had read the
    // saved instrument, so a reload said "Acoustic" over a classical neck and
    // the next tap appeared to do nothing.
    {
      // The shortest neck in the list, so the frets have to move visibly too.
      const want = GUITARS.reduce((a, b) => (b.scaleMM < a.scaleMM ? b : a));
      await page.evaluate((id) => {
        const k = 'learn-guitar/v1';
        const s = JSON.parse(localStorage.getItem(k) || '{}');
        s.settings = { ...s.settings, guitar: id };
        localStorage.setItem(k, JSON.stringify(s));
      }, want.id);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForTimeout(600);

      const g = await read();
      // Where fret 1 lands if the board really is that guitar at life size.
      const at1 = (want.scaleMM - want.scaleMM / Math.pow(2, 1 / 12)) * PX_PER_MM;
      if (g.name !== want.name) fail(`saved guitar "${want.name}" but the button reads "${g.name}" after a reload`);
      else if (Math.abs(g.frets[0] - at1) > 2) fail(`the button says "${g.name}" but fret 1 is at ${g.frets[0].toFixed(0)}px, not the ${at1.toFixed(0)}px that guitar puts it at`);
      else pass(`a saved guitar survives a reload and the button agrees with the board (${g.name})`);
    }
    await page.close();

    // The dot in the last drawn cell must survive. boardH is capped at
    // fretMM(FRETS + 2), so a guard testing that fret's *wire* is true by
    // definition and the 5th-fret dot could never be drawn on any screen —
    // which made the shipped acoustic pattern silently draw nothing anywhere.
    {
      const tall = await browser.newPage({ viewport: { width: 390, height: 1400 }, isMobile: true, hasTouch: true });
      await tall.goto(`${base}#/play`, { waitUntil: 'networkidle' });
      await tall.waitForTimeout(700);
      const g = await tall.evaluate(() => ({
        frets: [...document.querySelectorAll('.fb-fret')].map((f) => parseFloat(f.style.top)),
        inlays: [...document.querySelectorAll('.fb-inlay')].map((f) => parseFloat(f.style.top)),
      }));
      const cells = g.inlays.map((t) => cellOf(t, g.frets));
      if (!cells.includes(5)) fail(`a board reaching fret ${g.frets.length} draws no 5th-fret dot (cells ${cells.join(',') || 'none'})`);
      else pass(`the 5th-fret dot is drawn once the board reaches it (cells ${cells.join(',')})`);
      await tall.close();
    }
  }

  // --- the shape must actually be held -------------------------------------
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => fail(`pageerror: ${e.message}`));
    await page.goto(`${base}#/play`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.locator('.fb-pick', { hasText: /^A$/ }).first().click();
    await page.waitForTimeout(300);

    await page.evaluate(() => {
      window.__notes = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { window.__notes++; return start.apply(this, a); };
    });

    const spots = await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }));
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: pts.map((p, id) => ({ x: p.x, y: p.y, id })),
    });
    const reset = async () => { await touch('touchEnd', []); await page.waitForTimeout(280); await page.evaluate(() => { window.__notes = 0; }); };
    const rang = () => page.evaluate(() => window.__notes > 0);
    const lit = () => page.locator('.fb-target.is-on').count();

    // A joined: index on the D string, middle flattened across G and B.
    if (spots.length !== 2) fail(`A should present 2 targets to press, got ${spots.length}`);

    const cases = [
      ['every finger, one per spot', spots, true, spots.length],
      ['one short of the shape', spots.slice(0, -1), false, spots.length - 1],
      ['one broad touch between two spots', [{ x: (spots[0].x + spots[1].x) / 2, y: (spots[0].y + spots[1].y) / 2 }], false, 1],
      ['three fingers on the wrong fret', spots.map((s) => ({ x: s.x, y: s.y - 120 })), false, 0],
    ];
    for (const [label, pts, shouldRing, shouldLight] of cases) {
      await touch('touchStart', pts);
      await page.waitForTimeout(480);
      const did = await rang();
      const on = await lit();
      if (did !== shouldRing) fail(`${label}: chord ${did ? 'sounded' : 'stayed silent'}, expected the opposite`);
      else if (on !== shouldLight) fail(`${label}: lit ${on} targets, expected ${shouldLight}`);
      else pass(`${label} → ${shouldRing ? 'sounds' : 'silent'}, ${on} lit`);
      await reset();
    }

    // The wait between the last finger landing and the chord is the part of
    // touch response you can hear. It was 260ms, which reads as lag.
    await page.evaluate(() => {
      document.querySelector('.fb').addEventListener('pointerdown', () => { window.__landed = performance.now(); });
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { window.__struck ??= performance.now(); return start.apply(this, a); };
    });
    await touch('touchStart', spots);
    await page.waitForTimeout(400);
    const lag = await page.evaluate(() => window.__struck - window.__landed);
    if (!(lag < 200)) fail(`the chord sounds ${Math.round(lag)}ms after the last finger lands`);
    else pass(`the chord sounds ${Math.round(lag)}ms after the last finger lands`);
    await reset();

    // Haptics: a pulse under ~10ms is too short for a phone's motor to spin up,
    // so the old 6ms ticks were felt by nobody.
    await page.evaluate(() => {
      window.__buzz = [];
      navigator.vibrate = (p) => { window.__buzz.push(p); return true; };
    });
    await touch('touchStart', spots.slice(0, 1));
    await page.waitForTimeout(160);
    const onLand = await page.evaluate(() => window.__buzz.slice());
    if (!onLand.length) fail('no vibration when a finger lands on its target');
    else if (onLand.some((p) => typeof p === 'number' && p < 10)) fail(`vibration pulse too short to feel: ${onLand.join(',')}ms`);
    else pass(`finger landing buzzes (${onLand.join(', ')}ms)`);

    // navigator.vibrate cancels whatever is already running, so fingers landing
    // together used to fire pulses that cut each other short. One solid tick.
    await page.evaluate(() => { window.__buzz = []; });
    await touch('touchStart', spots.slice(0, 1));
    await page.waitForTimeout(20);
    await touch('touchMove', spots.slice(0, 2));
    await page.waitForTimeout(20);
    await touch('touchMove', spots);
    await page.waitForTimeout(120);
    const burst = await page.evaluate(() => window.__buzz.filter((p) => typeof p === 'number'));
    if (burst.length > 1) fail(`${burst.length} ticks inside 45ms — they cancel each other`);
    else pass('simultaneous finger landings coalesce into one tick');
    await reset();

    await page.evaluate(() => { window.__buzz = []; });
    await touch('touchStart', spots);
    await page.waitForTimeout(520);
    const onChord = await page.evaluate(() => window.__buzz.slice());
    // One tick per string, or it isn't a strum. A sounds five. Past ~20ms a
    // pulse is a buzz, and with no real gap the ticks run into one.
    const strummed = onChord.find(Array.isArray) || [];
    const ticks = strummed.filter((_, i) => i % 2 === 0);
    const rests = strummed.filter((_, i) => i % 2);
    if (ticks.length !== 5) fail(`an A chord ticks ${ticks.length} times for its 5 strings`);
    else if (ticks.some((ms) => ms < 10 || ms > 20)) fail(`strum ticks should be 10-20ms: ${ticks.join(', ')}`);
    else if (rests.some((ms) => ms < 10)) fail(`strum ticks too close to tell apart: ${rests.join(', ')}ms between`);
    else pass(`a chord ticks once per string (${strummed.join('-')}ms)`);
    await reset();

    // Song mode: forming the chord has to move the sequence on, and the
    // finished flourish has to survive the fingers that earned it still being
    // on the glass — clearing it on repaint wiped it instantly.
    await page.locator('.fb-pick.is-song').first().click();
    await page.waitForTimeout(350);

    // Forming the chord must strum its bar, not strike it once. This is the
    // thing that was missing: automatic strumming existed only behind the
    // listen button, so actually playing a song gave one hit per chord.
    await page.evaluate(() => { window.__notes = 0; window.__buzz = []; });
    const at0 = await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }));
    await touch('touchStart', at0);
    await page.waitForTimeout(2200);
    const plucks = await page.evaluate(() => window.__notes);
    // A Horse with No Name is 4 beats at 120bpm: six strums of six strings.
    if (plucks < 18) fail(`forming a chord in a song made ${plucks} plucks — that's a single strum, not a bar`);
    else pass(`forming a chord strums its whole bar (${plucks} plucks)`);
    const felt = (await page.evaluate(() => window.__buzz)).filter(Array.isArray).length;
    if (felt < 4) fail(`only ${felt} of the bar's strums could be felt`);
    else pass(`each strum of the bar is felt (${felt})`);
    await touch('touchEnd', []);
    await page.waitForTimeout(400);

    const seen = [];
    for (let i = 0; i < 3; i++) {
      const at = await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
        const r = t.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }));
      seen.push(await page.locator('.fb-chord').textContent());
      await touch('touchStart', at);
      await page.waitForTimeout(2400);   // hold while the bar plays out
      await touch('touchEnd', []);
      await page.waitForTimeout(350);
    }
    const stat = await page.locator('.fb-stat').textContent();
    if (new Set(seen).size < 2) fail(`song did not advance: stayed on ${seen.join(', ')}`);
    else if (!/all \d+/.test(stat)) fail(`finishing a song shows "${stat}", not a completion`);
    else pass(`song advances ${seen.join(' → ')} and reports "${stat}"`);
    // The loop above already lifted off; no reset needed here.

    // A real change keeps whatever fingers are already in the right place, so
    // the song has to move on without the hand ever coming off the glass. It
    // used to demand every finger lift before the next chord would count.
    const grabSpots = async () => page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }));
    await page.locator('.fb-pick.is-song', { hasText: 'Horse' }).first().click();
    await page.waitForTimeout(350);
    const held = await grabSpots();
    const first = await page.locator('.fb-chord').textContent();
    await touch('touchStart', held);
    await page.waitForTimeout(2600);           // the bar plays out and moves on
    const second = await page.locator('.fb-chord').textContent();
    // Add the next chord's fingers to the ones still down — never a touchEnd.
    const both = held.concat(await grabSpots());
    await touch('touchMove', both);
    await page.waitForTimeout(3000);           // hold, then its bar plays out too
    const third = await page.locator('.fb-chord').textContent();
    // Those same fingers happen to cover the whole of the chord it just moved
    // to, but the ones the last chord needed are still down, so nothing is
    // sounding it. Standing still must not walk the song forwards.
    await page.waitForTimeout(1600);
    const idle = await page.locator('.fb-chord').textContent();
    await touch('touchEnd', []);
    await page.waitForTimeout(350);
    if (second === first) fail(`song did not reach a second chord (stuck on ${first})`);
    else if (third === second) fail(`${second} → ${third}: the next chord needs the fingers lifted first`);
    else pass(`the song moves ${first} → ${second} → ${third} without lifting off`);
    if (idle !== third) fail(`leftover fingers walked the song on by themselves (${third} → ${idle})`);
    else pass(`leftover fingers covering the next shape do not advance it (held on ${idle})`);

    // Lifting off mid-bar re-arms the detector. Re-pressing used to lay a
    // second bar of strumming over the first and queue a second advance with
    // it, so the song jumped two chords and the sound doubled.
    await page.locator('.fb-pick.is-song', { hasText: 'Warm-up' }).first().click();
    await page.waitForTimeout(300);
    const before = await page.locator('.fb-stat').textContent();
    const grab = async () => page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }));
    await touch('touchStart', await grab());
    await page.waitForTimeout(600);          // into the bar
    await touch('touchEnd', []);
    await page.waitForTimeout(120);
    await touch('touchStart', await grab());  // press again before it finishes
    await page.waitForTimeout(3200);
    await touch('touchEnd', []);
    await page.waitForTimeout(300);
    const after = await page.locator('.fb-stat').textContent();
    const stepOf = (s) => Number((s.match(/(\d+)\/\d+/) || [])[1] || 0);
    const moved = stepOf(after) - stepOf(before);
    if (moved > 1) fail(`re-pressing mid-bar advanced ${moved} chords at once ("${before}" → "${after}")`);
    else pass(`re-pressing mid-bar restarts the bar rather than doubling it ("${before}" → "${after}")`);

    // While a bar plays, the next chord must be visible to aim at, with the
    // fingers that do not move at all marked so they don't get lifted and put
    // straight back. Rising Sun opens Am → C, where the index and middle stay
    // exactly where they are and only the ring finger moves.
    await page.locator('.fb-pick.is-song', { hasText: 'Rising' }).first().click();
    await page.waitForTimeout(300);
    const ghostsBefore = await page.locator('.fb-ghost').count();
    await touch('touchStart', await grab());
    await page.waitForTimeout(700);            // inside the bar
    const ahead = await page.evaluate(() => ({
      moves: [...document.querySelectorAll('.fb-ghost .fb-ghost-label')].map((g) => g.textContent),
      stays: [...document.querySelectorAll('.fb-target.is-stays .fb-target-name')].map((n) => n.textContent).sort(),
      tags: document.querySelectorAll('.fb-stay-tag').length,
    }));
    await touch('touchEnd', []);
    await page.waitForTimeout(300);
    if (ghostsBefore) fail(`${ghostsBefore} next-chord outlines showing before a bar has started`);
    else if (ahead.moves.length !== 1) fail(`only C's ring finger moves from Am, but ${ahead.moves.length} spots are outlined ahead`);
    else if (ahead.stays.join(' + ') !== 'index + middle') fail(`the index and middle hold still through Am → C, got "${ahead.stays.join(' + ')}"`);
    else if (ahead.tags !== 2) fail(`${ahead.tags} "stays" tags for 2 fingers that stay`);
    else pass(`the bar marks ${ahead.stays.join(' and ')} as staying and outlines the ${ahead.moves} that moves`);

    // Slowing down has to actually give the hand more time: the bar must last
    // longer before the song moves on, not just sound slower.
    const barMs = async () => {
      const from = await page.locator('.fb-stat').textContent();
      const t0 = Date.now();
      await touch('touchStart', await grab());
      for (let i = 0; i < 80; i++) {
        await page.waitForTimeout(100);
        if ((await page.locator('.fb-stat').textContent()) !== from) break;
      }
      const ms = Date.now() - t0;
      await touch('touchEnd', []);
      await page.waitForTimeout(300);
      return ms;
    };
    const full = await barMs();
    await page.locator('.fb-speed').click();     // full → half
    const label = await page.locator('.fb-speed').textContent();
    const slow = await barMs();
    // Warm-up is 4 beats at 100bpm: 2.4s a bar, 4.8s at half speed. The bounds
    // are loose because the poll and the touch add their own tenths.
    if (!/half/.test(label)) fail(`tempo button says "${label}" after one tap, expected half speed`);
    else if (slow < full * 1.5) fail(`half speed took ${slow}ms a bar against ${full}ms at full — barely slower`);
    else pass(`half speed stretches the bar ${(full / 1000).toFixed(1)}s → ${(slow / 1000).toFixed(1)}s`);
    // Round the cycle back to full speed, which the timings below assume.
    await page.locator('.fb-speed').click();
    await page.locator('.fb-speed').click();
    const back = await page.locator('.fb-speed').textContent();
    if (!/full/.test(back)) fail(`tempo button cycles to "${back}", never back to full speed`);
    else pass('the tempo button cycles half → 70% → full');

    // Playing a song back must use its own timing, not one chord per tick.
    await page.locator('.fb-pick.is-song', { hasText: 'Heaven' }).first().click();
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.__t = []; const s = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) { window.__t.push(Date.now()); return s.apply(this, a); }; });
    await page.locator('.fb-hear').click();
    await page.waitForTimeout(2600);
    const gaps = await page.evaluate(() => {
      // one strum is six plucks; collapse to chord onsets
      const onsets = window.__t.filter((t, i, a) => i === 0 || t - a[i - 1] > 150);
      return onsets.slice(1).map((t, i) => t - onsets[i]);
    });
    // Heaven's Door at 72bpm strums on beats 0, 1, 1.5 and 2.5 — four inside
    // the first 2.6 seconds. One-per-chord playback would manage two.
    if (gaps.length + 1 < 4) fail(`playback made ${gaps.length + 1} strums in 2.6s — not strumming, just changing chords`);
    else pass(`playback strums within the bar (${gaps.length + 1} strums in 2.6s)`);

    await page.close();
  }

  // --- a song that holds one chord over two bars -----------------------------
  // No shipped song writes the same chord twice in a row — they use a longer
  // bar count instead — so serve one that does rather than bend the songs to
  // suit the test. Nobody lifts a hand between two bars of the same chord.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => fail(`pageerror: ${e.message}`));
    await page.route('**/js/data.js', async (route) => {
      const body = (await (await route.fetch()).text())
        .replace(/chords: \['Em', 'A', 'Em', 'D'\]/, "chords: ['Em', 'Em', 'D', 'D']");
      await route.fulfill({ body, contentType: 'text/javascript' });
    });
    await page.goto(`${base}#/play`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.locator('.fb-pick.is-song', { hasText: 'Warm-up' }).first().click();
    await page.waitForTimeout(300);

    const seq = await page.locator('.fb-stat').textContent();
    if (!/Warm-up · 1\/4/.test(seq)) fail(`test setup: doubled Warm-up not loaded ("${seq}")`);

    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: pts.map((p, id) => ({ x: p.x, y: p.y, id })),
    });
    const spots = await page.evaluate(() => [...document.querySelectorAll('.fb-target')].map((t) => {
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }));
    const stepNow = async () => Number(((await page.locator('.fb-stat').textContent()).match(/(\d+)\/\d+/) || [])[1] || 0);

    // Hold Em and do nothing else. Bar one is Em, bar two is Em again: it has
    // to carry straight on, and then stop at D because that needs a new hand.
    await touch('touchStart', spots);
    await page.waitForTimeout(3400);            // two 2.4s bars, less the hold
    const reached = await stepNow();
    await touch('touchEnd', []);
    await page.waitForTimeout(300);
    if (reached < 2) fail(`a second bar of the same chord still wants the hand lifted (stuck at step ${reached})`);
    else if (reached > 2) fail(`holding Em ran past its two bars into step ${reached}`);
    else pass('two bars of one chord carry on without lifting, and stop at the change');

    // The carried bar formed nothing, so it must not be recorded as the fastest
    // anyone has ever formed Em.
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('learn-guitar/v1') || '{}').forms?.Em || 0);
    if (best && best < 200) fail(`a carried bar recorded ${best}ms as the best Em — that is doing nothing, not forming a chord`);
    else pass(`carrying a chord over a bar line does not fake a ${best}ms best`);

    await page.close();
  }

  return problems;
}
