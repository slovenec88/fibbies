// Run with Playwright Core. Set BROWSER=firefox or provide CHROMIUM_PATH.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({
    locale: 'sl', viewport: { width: 360, height: 720 }, hasTouch: true, serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false}');
  });
  await page.goto('http://localhost/');
  await page.waitForSelector('#prize');
  await page.evaluate(() => document.fonts.ready);
  const tab = name => page.locator('[data-panel="' + name + '"]').click();
  const check = async () => {
    const result = await page.evaluate(async () => {
      const nav = document.querySelector('.tabs');
      const samples = [];
      for (let i = 0; i < 10; i++) {
        await new Promise(requestAnimationFrame);
        samples.push(Math.round(nav.getBoundingClientRect().bottom - innerHeight));
      }
      return { samples, rootScroll: scrollY };
    });
    assert.ok(result.samples.every(n => Math.abs(n) <= 1), JSON.stringify(result));
    assert.equal(result.rootScroll, 0, 'Only the list should scroll under the tab bar');
  };
  await tab('catalog');
  await page.mouse.move(160, 360);
  await page.mouse.wheel(0, 410);
  await check();
  const top = () => page.locator('#catalog').evaluate(el => el.getBoundingClientRect().top);
  await page.waitForFunction(() => document.querySelector('#catalog').getBoundingClientRect().top < -80);
  for (const height of [640, 760, 580]) {
    await page.setViewportSize({ width: 360, height });
    await check();
  }
  const saved = await top();
  await tab('album');
  await check();
  await tab('catalog');
  assert.ok(Math.abs((await top()) - saved) < 2, 'tab position restored');
  await tab('catalog');
  await check();
  assert.ok((await top()) >= 0);
  const routine = page.locator('#routine-list-strength .routine-card').last();
  await routine.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const beforeDetail = await top();
  assert.ok(beforeDetail < -80);
  await routine.click();
  await page.waitForSelector('#dt-start');
  assert.equal(await page.isVisible('.tabs'), false);
  await page.click('#dt-back');
  await page.waitForSelector('#catalog');
  await check();
  assert.ok(Math.abs((await top()) - beforeDetail) < 2, 'Back restores the selected routine');
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed scroll, resizing, switching tabs and Back');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
