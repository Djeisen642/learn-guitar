// Progress carried over from the app's old address.

const KEY = 'learn-guitar/v1';
const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);

export async function run(browser, base, log) {
  const problems = [];
  const check = (ok, what, got) => {
    if (ok) log(`  ✓ ${what}`);
    else { problems.push(what); log(`  ✗ ${what}: got ${JSON.stringify(got)}`); }
  };

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const open = async (hash) => {
    await page.goto('about:blank');
    await page.goto(base + hash, { waitUntil: 'networkidle' });
  };

  // Five days at the old address, up to yesterday, on an electric guitar.
  const old = {
    learned: { G: 1, Em: 1 },
    changes: { 'Em>G': 30, 'C>G': 12 },
    forms: { G: 900, C: 2000 },
    streak: { count: 5, last: day(1) },
    flags: { rotateTipSeen: true },
    settings: { guitar: 'electric', tempo: 0.7 },
  };
  const link = `#/moved/${encodeURIComponent(JSON.stringify(old))}`;

  await open(link);
  check(await page.locator('#streak').textContent() === '🔥 5', 'a first visit shows the streak from the old address',
    await page.locator('#streak').textContent());
  check(await page.evaluate(() => location.hash) === '#/learn', 'the link is gone from the address bar',
    await page.evaluate(() => location.hash));

  // Someone who tried the new address first, and practiced there today.
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, {
    learned: { Am: 1 },
    changes: { 'Em>G': 34 },
    forms: { G: 1100 },
    streak: { count: 1, last: day(0) },
    flags: {},
    settings: { guitar: 'classical' },
  }]);
  await open(link);
  let s = await saved();
  check(['Am', 'Em', 'G'].every((id) => s.learned[id]), 'chords learned at either address stay learned', s.learned);
  check(s.changes['Em>G'] === 34 && s.changes['C>G'] === 12 && s.forms.G === 900 && s.forms.C === 2000,
    'the better score wins, whichever address it came from', { changes: s.changes, forms: s.forms });
  check(s.streak.count === 6 && s.streak.last === day(0), 'practicing on both sides of the move is one streak', s.streak);
  check(s.settings.guitar === 'classical' && s.settings.tempo === 0.7, 'a guitar picked here is kept', s.settings);

  // The old icon sends the same record every time it's tapped.
  await open(link);
  const again = await saved();
  check(JSON.stringify(again) === JSON.stringify(s), 'arriving twice changes nothing', again);

  await open(link.slice(0, 60));
  s = await saved();
  check(JSON.stringify(s) === JSON.stringify(again) && await page.locator('.tabbar a.is-on').count() === 1,
    'a link cut short changes nothing and still opens the app', s);

  await ctx.close();
  return problems;
}
