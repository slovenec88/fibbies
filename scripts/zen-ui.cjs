// Run with Playwright Core and CHROMIUM_PATH. No real user data or network requests.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser) {
  const cases = [
    ['sl', 'top5-evening', 'evening'],
    ['fr', 'top5-after', 'after'],
    ['it', 'top5-after', 'after'],
    ['de', 'top5-before', 'before'],
    ['it', 'two-minute', 'quick'],
    ['pt', 'top5-strength', 'strength'],
    ['es', 'hiit-starter', 'hiit'],
    ['en', 'hiit-tabata', 'hiit'],
  ];
  for (const [locale, id, zone] of cases) {
    const page = await browser.newPage({
      locale,
      viewport: { width: locale === 'sl' ? 390 : 320, height: locale === 'sl' ? 844 : 640 },
      colorScheme: ['de', 'fr', 'pt'].includes(locale) ? 'dark' : 'light',
      reducedMotion: locale === 'en' ? 'reduce' : 'no-preference',
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== 'http://localhost' || u.pathname.startsWith('/voice/')) return route.abort();
      return route.fulfill({ path: path.join(__dirname, '..', u.pathname === '/' ? 'index.html' : u.pathname) });
    });
    await page.addInitScript(() => {
      localStorage.setItem('fibbies.safety-seen', '1');
      localStorage.setItem('limber.settings', '{"voice":false}');
    });
    const shot = async (label) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: path.join(process.env.SHOTS, 'zen-' + locale + '-' + label + '.png') });
    };
    const click = (sel) => page.locator(sel).click();
    const progress = () =>
      page.evaluate(() => ['limber.history', 'limber.profile'].map((k) => localStorage.getItem(k)));
    await page.goto('http://localhost/');
    const before = await progress();
    await click('#zen-hub');
    await click('[data-pace="4"]');
    assert.equal(await page.innerText('#br-count'), '5:04');
    await shot('breath');
    await click('.br-go');
    await click('.br-go');
    await click('.br-go');
    await click('.br-skip');
    await click('.br-go');
    assert.deepEqual(await progress(), before);
    await page.evaluate((id) => {
      location.hash = '#/r/' + id;
    }, id);
    await page.waitForSelector('.detail-hero[data-zen="' + zone + '"]');
    assert.equal(await page.getAttribute('html', 'lang'), locale);
    const eligible = ['after', 'evening'].includes(zone);
    assert.equal(await page.locator('#zen-check').count(), eligible ? 1 : 0);
    if (eligible) await page.check('#zen-check');
    await click('.mr-thumb >> nth=0');
    await page.waitForSelector('#move-preview-fig[data-zen="' + zone + '"] .zen-bg');
    await click('#move-preview-close');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot('detail');
    const box = await page.locator('.launch-buddy').boundingBox(),
      x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    async function pull(dy) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + dy, { steps: 6 });
      await page.mouse.up();
    }
    await pull(14);
    assert.ok(page.url().endsWith('#/r/' + id));
    if (locale === 'en') await page.press('#dt-start', 'Enter');
    else await pull(48);
    await page.waitForSelector('#player[data-zen="' + zone + '"]');
    await click('#pl-next');
    await page.waitForTimeout(380);
    await shot('player');
    assert.ok(await page.locator('#pl-stage .zen-bg').isVisible());
    assert.equal(await page.locator('#breathe[open]').count(), 0);
    if (eligible) {
      // Advance the session's active time without waiting through an entire routine.
      await page.evaluate(() => {
        const now = performance.now();
        performance.now = () => now + 420000;
        try {
          for (let i = 0; i < 30; i++) document.querySelector('#pl-next').click();
        } finally {
          delete performance.now;
        }
      });
      await page.waitForSelector('#breathe[open][data-end]');
      const saved = await progress();
      assert.equal(JSON.parse(saved[0]).length, 1);
      await shot('ending');
      if (locale === 'sl') await click('.br-skip');
      else if (locale === 'fr') await page.keyboard.press('Escape');
      else await page.waitForSelector('#breathe[open]', { state: 'hidden', timeout: 30000 });
      await page.waitForSelector('.rw-chest');
      assert.deepEqual(await progress(), saved);
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(locale, zone, 'passed');
  }
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
