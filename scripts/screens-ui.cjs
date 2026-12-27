// Direct links, translated settings, the 02:00 boundary and narrow mascot greetings.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({
    locale: 'sl', viewport: { width: 320, height: 640 }, serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const origin = 'http://localhost';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => localStorage.setItem('fibbies.safety-seen', '1'));
  const click = selector => page.locator(selector).click();
  const habitat = selector => page.getAttribute(selector, 'data-zen');
  const selectLanguage = async lang => {
    await click('#lang-open');
    await click('#set-lang [data-v="' + lang + '"]');
  };
  await page.clock.install({ time: new Date(2026, 11, 26, 1, 59) });
  await page.goto(origin + '/#/r/top5-evening');
  // No home screen has been initialized yet.
  await click('#dt-settings');
  await click('#set-scale [data-v="1.25"]');
  assert.match(await page.innerText('#app-version'), /^Različica /);
  await selectLanguage('fr');
  assert.match(await page.innerText('#app-version'), /^Version /);
  await click('#set-close');
  await page.waitForSelector('.lengths [data-v="1.25"][aria-pressed=true]');
  await page.waitForSelector('#dt-settings:focus');
  assert.deepEqual(errors, []);
  await click('.lengths [data-v="0.8"]');
  await page.check('#zen-check');
  const initial = await habitat('.detail-hero');
  await click('.move-row >> nth=0');
  assert.equal(await habitat('#move-preview-fig'), initial);
  await page.clock.fastForward(65000);
  const today = await habitat('.detail-hero');
  assert.notEqual(today, initial);
  assert.equal(await habitat('#move-preview-fig'), today);
  await click('#move-preview-close');
  await page.clock.setFixedTime(new Date(2026, 11, 27, 2, 1));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const resumed = await habitat('.detail-hero');
  assert.notEqual(resumed, today);
  assert.equal(await page.getAttribute('.lengths [aria-pressed=true]', 'data-v'), '0.8');
  assert.ok(await page.isChecked('#zen-check'));
  await page.press('#dt-start', 'Enter');
  await page.waitForSelector('#view-player.active');
  assert.equal(await habitat('#player'), resumed);

  for (const [lang, colorScheme] of [['de', 'light'], ['pt', 'dark'], ['sl', 'dark'], ['en', 'light'], ['it', 'dark'], ['fr', 'light'], ['es', 'dark']]) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(lang => {
      localStorage.removeItem('fibbies.pal-met');
      localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false }));
    }, lang);
    await page.goto(origin + '/');
    await page.waitForSelector('.tabs .pal svg');
    assert.equal(await page.locator('.home-head strong, .meadow .pal, .meadow .pal-note').count(), 0);
    await page.evaluate(() => document.fonts.ready);
    await click('.pal');
    await page.waitForSelector('.pal-note.show');
    await page.evaluate(() => Promise.all(document.querySelector('.pal-note').getAnimations().map(a => a.finished)));
    const fits = await page.evaluate(() => {
      const nav = document.querySelector('.tabs').getBoundingClientRect();
      const tab = document.querySelector('.pal').getBoundingClientRect();
      const center = tab.left + tab.width / 2;
      const bubble = document.querySelector('.pal-note').getBoundingClientRect();
      return bubble.top >= 0 && bubble.bottom <= nav.top &&
        bubble.left >= 0 && bubble.right <= innerWidth && bubble.left < center && center < bubble.right;
    });
    assert.ok(fits, lang + ' introduction was clipped');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'pal-' + lang + '.png') });
  }
  assert.deepEqual(errors, []);
  console.log('Passed direct-link settings, translation, day rollover, resume, launch and narrow greetings');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
