// Isolated browser storage only. Includes direct routes that bypass the home view.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  for (const hash of ['', '#/r/top5-before', '#/play/top5-before']) {
    const page = await browser.newPage({ locale: 'sl', viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://localhost') return route.abort();
      return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
    });
    await page.addInitScript(() => {
      window.addEventListener('DOMContentLoaded', () => {
        window.noticeAtBoot = document.querySelector('#dlg-safety').open;
      });
    });
    await page.goto('http://localhost/' + hash);
    assert.ok(await page.evaluate(() => window.noticeAtBoot), hash);
    await page.keyboard.press('Escape');
    await page.waitForSelector('#dlg-safety', { state: 'hidden' });
    assert.equal(await page.evaluate(() => localStorage.getItem('fibbies.safety-seen')), null);
    await page.reload();
    await page.click('#dlg-safety-ok');
    await page.reload();
    assert.equal(await page.isVisible('#dlg-safety'), false);
    if (hash) {
      await page.waitForSelector('#dt-start');
      assert.ok(page.url().endsWith('#/r/top5-before'));
    } else {
      await page.evaluate(() => localStorage.setItem('limber.profile', JSON.stringify({ xp: 456, fibs: [null], buddy: 1 })));
      await page.reload();
      await page.click('#btn-settings');
      await page.waitForSelector('#set-backup-copy');
      assert.ok(await page.evaluate(() => window.__booted));
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Passed initial safety note, Escape, acknowledgement, deep links, damaged profile startup');
}
(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
