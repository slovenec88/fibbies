const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser, mode) {
  const page = await browser.newPage({
    viewport: { width: mode === 'merge' ? 320 : 375, height: mode === 'merge' ? 620 : 812 },
    locale: mode === 'merge' ? 'de' : 'sl',
    colorScheme: mode === 'level' ? 'light' : 'dark',
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(16000);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e);
    console.error(e);
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<meta charset="utf-8"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/styles.css"><main></main><dialog class="merge-fx"></dialog>',
      });
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
  });
  await page.goto('http://localhost');
  const pull = async (selector, dx, dy) => {
    const b = await page.locator(selector).boundingBox();
    const x = b.x + b.width * (dx ? 0.64 : 0.5),
      y = b.y + b.height * 0.4;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 7 });
    await page.mouse.up();
  };
  const snap = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') });
  };
  await page.evaluate(async (mode) => {
    const view = document.querySelector('main');
    const { fibbie } = await import('/js/fibbies.js');
    const rw = { levelBefore: 4, levelAfter: 5, total: 160440 };
    if (mode === 'merge') {
      const { playMerge } = await import('/js/merge-fx.js');
      window.commits = 0;
      playMerge(document.querySelector('dialog'), fibbie('hippy', 2), fibbie('hippy', 3), () => {
        window.commits++;
        return true;
      });
    }
    if (mode === 'knot') {
      const { playKnot } = await import('/js/knot.js');
      playKnot(view, rw, { note: 'Test', onHome() {}, onAgain() {} });
    }
    if (mode === 'level') {
      const { levelShow } = await import('/js/level-show.js');
      levelShow(9, 10);
    }
    if (mode === 'chest') {
      const { playReward } = await import('/js/reward-screen.js');
      playReward(
        view,
        {
          ...rw,
          levelBefore: 1,
          levelAfter: 1,
          xpBefore: 0,
          xpAfter: rw.total,
          tier: 2,
          base: 80220,
          mults: [{ x: 2, label: 'Bonus', hot: true, icon: 'star' }],
          steps: [80220, rw.total],
          fibbie: fibbie('hippy'),
          copies: 1,
          isNew: true,
        },
        { stats: [], onHome() {}, onAgain() {} },
      );
    }
  }, mode);
  if (mode === 'chest') {
    await page.waitForSelector('.lifting');
    for (let i = 0; i < 3; i++) {
      await pull('.rw-chest', 0, -110);
      await page.waitForTimeout(360);
    }
    await page.waitForSelector('.reward-guest.arrived');
    await page.waitForTimeout(430);
    await snap('reward');
    await page.waitForSelector('.reward.done');
    await snap('payout');
  }
  if (mode === 'knot') {
    for (let i = 0; i < 3; i++) {
      await pull('.kp-pad', 80, 0);
      await page.waitForTimeout(640);
    }
    await page.waitForSelector('.paid');
    await page.waitForSelector('.launch-pal');
    await pull('.launch-pal', 0, 130);
    await page.waitForSelector('.lg-ready');
    assert.equal(await page.locator('.lg-stars .lit').count(), 5);
  }
  if (mode === 'merge') {
    await snap('pair');
    await pull('.pair-pull', 14, 0);
    assert.equal(await page.evaluate(() => window.commits), 0);
    await pull('.pair-pull', 76, 0);
    await page.waitForSelector('.can-close');
    await snap('merged');
    assert.equal(await page.evaluate(() => window.commits), 1);
  }
  if (mode === 'level') {
    await snap('launch');
    await pull('.launch-pal', 0, 130);
    await page.waitForSelector('.lg-ready');
    await snap('milestone');
    assert.ok(await page.isVisible('.crowned .lg-crown'));
  }
  assert.deepEqual(errors, []);
  console.log(mode, 'passed');
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await Promise.all(['merge', 'knot', 'level', 'chest'].map((mode) => run(browser, mode)));
  } finally {
    await browser.close();
  }
})();
