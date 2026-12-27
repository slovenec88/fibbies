// Run with Playwright Core and Chromium. Each run uses empty, isolated browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'sl',
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(5000);
  const errors = [];
  context.on('weberror', (e) => errors.push(e.error()));
  const origin = 'http://localhost';
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  const page = await context.newPage();
  const click = (selector) => page.locator(selector).click();
  const stored = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const beforeReset = await page.evaluate(() => new Date(2026, 11, 26, 1, 59).getTime());
  await page.clock.setFixedTime(new Date(beforeReset));
  await page.goto(origin);
  await click('#dlg-safety-ok');
  const cards = page.locator('.mission');
  const ranks = () => cards.evaluateAll((bs) => bs.map((b) => Number(b.dataset.rank)));
  const pixels = () =>
    page
      .locator('.mission canvas')
      .first()
      .evaluate((c) => c.toDataURL());
  assert.deepEqual(await ranks(), [0, 0, 0, 0]);
  assert.match(await page.getAttribute('#stats', 'aria-label'), /^0 dni zapored, Stopnja /);
  const movingLids = () => page.locator('.daily-art .chest-lid').evaluateAll(lids =>
    lids.filter(lid => lid.getAnimations().some(a => a.animationName === 'lid-hop')).length);
  for (const width of [390, 720]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal((await page.locator('.pal').boundingBox()).width, 64);
    const prize = await page.locator('#prize').boundingBox();
    for (const part of ['.pet svg', '.box svg']) {
      const box = await page.locator('#prize ' + part).boundingBox();
      assert.ok(box.y >= prize.y && box.y + box.height <= prize.y + prize.height);
    }
    await click('#prize');
    assert.match(await page.innerText('#sheet-home'), /18/);
    assert.equal(await page.locator('.daily-chests li').count(), 4);
    assert.equal(await movingLids(), 0);
    assert.equal(await page.locator('[data-browse], .daily-chests .earned').count(), 0);
    await click('#sheet-home .sheet-done');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const ids = await cards.evaluateAll((bs) => bs.map((b) => ({ cat: b.dataset.cat, id: b.dataset.play })));
  const order = [2, 0, 3, 1];
  for (let n = 1; n <= 4; n++) {
    await page.evaluate(
      ({ ids, order, n }) => {
        const d = new Date(Date.now() - 7200000);
        const day = [
          d.getFullYear(),
          String(d.getMonth() + 1).padStart(2, '0'),
          String(d.getDate()).padStart(2, '0'),
        ].join('-');
        const rows = order.slice(0, n).map((i) => ({ ...ids[i], day, secs: 123, ratio: 0.5 }));
        localStorage.setItem(
          'limber.history',
          JSON.stringify([{ ...ids[1], day, secs: 5, ratio: 0.1 }, ...rows, rows[0]]),
        );
      },
      { ids, order, n },
    );
    await page.reload();
    await page.waitForSelector('.mission canvas');
    assert.deepEqual(
      await ranks(),
      ids.map((_, i) => order.slice(0, n).indexOf(i) + 1),
    );
    if (n === 3) assert.match(await page.innerText('#prize'), /Še ena vrsta/);
    assert.equal(await page.locator('.mission canvas').count(), n);
    assert.equal(await page.locator('.mission .tick').count(), n);
    assert.equal(await page.locator('.mission[data-rank="0"] canvas').count(), 0);
    assert.ok(
      await page
        .locator('.mission[data-rank="0"]')
        .evaluateAll((bs) => bs.every((b) => !b.getAnimations({ subtree: true }).length)),
    );
    await page.waitForFunction((n) => JSON.parse(localStorage.getItem('fibbies.bonus-seen'))?.cats.length === n, n);
    const before = await pixels();
    await page.waitForTimeout(210);
    assert.ok(before !== (await pixels()));
    if (n === 2) {
      await click('#prize');
      assert.equal(await movingLids(), 2);
      await click('#sheet-home .sheet-done');
    }
    if (process.env.SHOTS) await page.screenshot({ path: '/tmp/B6-' + n + '.png' });
  }
  await click('#prize');
  const lights = page.locator('.daily-art canvas');
  const frames = () => lights.evaluateAll(canvases => canvases.map(c => c.toDataURL()));
  assert.equal(await lights.count(), 4);
  assert.equal(await movingLids(), 4);
  const initial = await frames();
  const behind = await pixels();
  await page.waitForTimeout(300);
  assert.ok((await frames()).every((frame, i) => frame !== initial[i]));
  assert.equal(await pixels(), behind);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.daily-art canvas:visible').count(), 0);
  assert.equal(await movingLids(), 0);
  const frozen = await frames();
  await page.waitForTimeout(150);
  assert.deepEqual(await frames(), frozen);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await click('#sheet-home .sheet-done');
  await page.waitForSelector('.daily-art canvas', { state: 'detached' });
  await page.waitForTimeout(220);
  assert.notEqual(await pixels(), behind);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(150);
  const still = await pixels();
  await page.waitForTimeout(200);
  assert.ok(still === (await pixels()));
  assert.equal(await page.innerText('#prize strong'), 'Dnevni izziv opravljen!');
  assert.match(await page.innerText('#prize'), /Vsaka dodatna vadba, daljša od 18 minut, ti prinese še eno legendarno skrinjo/);
  await click('#prize');
  assert.equal(await page.locator('.daily-chests .earned').count(), 4);
  assert.equal(await page.innerText('.daily-chests li:last-child b'), '1×');
  assert.match(await page.innerText('.daily-bonus'), /×2/);
  await click('#sheet-home .sheet-done');
  await page.evaluate(() => {
    const history = JSON.parse(localStorage.getItem('limber.history'));
    const extra = { ...history.at(-1), secs: 1081 };
    localStorage.setItem('limber.history', JSON.stringify([...history, extra, extra]));
  });
  await page.reload();
  await click('#prize');
  assert.equal(await page.innerText('.daily-chests li:last-child b'), '3×');
  await click('#sheet-home .sheet-done');
  await page.evaluate(() => localStorage.setItem('limber.history',
    JSON.stringify(JSON.parse(localStorage.getItem('limber.history')).slice(0, -2))));
  await page.reload();
  await click('#past');
  assert.match(await page.locator('#sheet-home .mine-row').first().innerText(), /2:03/);
  await click('#sheet-home .sheet-done');
  await click('#pickFav');
  const recent = await page.getAttribute('#mine .mine-link', 'data-open');
  const pin = page.locator('#sheet-home [data-fav]:not([data-fav="' + recent + '"])').first();
  const id = await pin.getAttribute('data-fav');
  await page.evaluate(() => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'limber.favorites') throw new DOMException('Full', 'QuotaExceededError');
      save.call(this, key, value);
    };
    window.restoreSave = () => { Storage.prototype.setItem = save; };
  });
  await pin.click();
  assert.equal(await pin.getAttribute('aria-pressed'),'false');
  assert.ok(await page.isVisible('#sheet-home [role=alert]'));
  await page.evaluate(() => window.restoreSave());
  await pin.click();
  assert.deepEqual(await stored('limber.favorites'), [id]);
  await page.reload();
  await page.waitForSelector('#mine [data-open="' + id + '"]');
  const original = await stored('limber.history');
  await click('#btn-album');
  const other = await context.newPage();
  await other.goto(origin);
  await other.evaluate(() => localStorage.setItem('limber.favorites', '[]'));
  await click('#album-close');
  await page.waitForSelector('#mine [data-open="' + id + '"]', { state: 'detached' });
  await click('#pickFav');
  await other.evaluate(id => localStorage.setItem('limber.favorites', JSON.stringify([id])), id);
  await page.waitForSelector('#sheet-home [data-fav="' + id + '"][aria-pressed=true] .filled');
  await click('#sheet-home .sheet-done');
  await click('#mine [data-open="' + id + '"]');
  await page.waitForSelector('#pin-detail[aria-pressed=true]');
  const launch = await page.locator('#dt-start').elementHandle();
  await other.evaluate(() => localStorage.setItem('limber.favorites', '[]'));
  await page.waitForSelector('#pin-detail[aria-pressed=false] .ms:not(.filled)');
  await other.evaluate(id => localStorage.setItem('limber.favorites', JSON.stringify([id])), id);
  await page.waitForSelector('#pin-detail[aria-pressed=true] .filled');
  assert.ok(await launch.evaluate(el => el.isConnected));
  await other.close();
  await click('#pin-detail');
  assert.deepEqual(await stored('limber.favorites'), []);
  await click('#dt-back');
  await page.waitForSelector('#stats');
  assert.match(await page.getAttribute('#stats', 'aria-label'), /^1 dan zapored, Stopnja /);
  await page.evaluate(() => {
    const row = JSON.parse(localStorage.getItem('limber.history')).at(-1);
    localStorage.setItem('limber.history', JSON.stringify(Array(51).fill(row)));
  });
  await page.reload();
  await click('#past');
  assert.equal(await page.locator('#sheet-home .mine-row').count(), 50);
  await click('#more-history');
  assert.equal(await page.locator('#sheet-home .mine-row').count(), 51);
  await click('#sheet-home .sheet-done');
  await click('#stats');
  assert.match(await page.innerText('#sheet-home'), /XP/);
  await click('#sheet-home .sheet-done');
  await page.evaluate(rows => localStorage.setItem('limber.history', JSON.stringify(rows)), original);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const lang of ['sl', 'de', 'es', 'fr', 'it', 'pt', 'en']) {
    await page.evaluate(
      (lang) => localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false, scale: 1.25 })),
      lang,
    );
    await page.reload();
    await page.waitForSelector('#prize');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lang);
    assert.match(await page.innerText('#prize'), /18/, lang);
    if (process.env.SHOTS) await page.screenshot({ path: '/tmp/B6-' + lang + '.png' });
  }
  assert.equal(await page.locator('[data-min]').count(), 0);
  assert.equal(await cards.count(), 4);
  assert.equal((await stored('limber.settings')).scale, 1.25);
  // Leave the completed dashboard visible across 2 AM. The first tap must use the new day.
  assert.equal(await page.innerText('#progress-card .score'), '4 / 4');
  await page.clock.setFixedTime(new Date(beforeReset + 120000));
  await click('#prize');
  assert.equal(await page.innerText('.daily-bonus b'), '×1');
  assert.equal(await page.locator('.daily-chests .earned').count(), 0);
  assert.equal(await page.getAttribute('.daily-chests li:first-child', 'aria-current'), 'step');
  assert.equal(await page.innerText('#progress-card .score'), '0 / 4');
  assert.deepEqual(await ranks(), [0, 0, 0, 0]);
  await click('#sheet-home .sheet-done');
  await click('#stats');
  assert.match(await page.innerText('#sheet-home'), /×1/);
  await click('#sheet-home .sheet-done');
  const picked = await cards.first().getAttribute('data-play');
  await cards.first().click();
  await page.waitForSelector('#pl-play');
  assert.ok(page.url().endsWith('#/play/' + picked));
  assert.deepEqual(errors, []);
  console.log(
    'Passed: completion order, repeated and partial workouts, motion, categories, favorites, stats, seven locales, default duration and player',
  );
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
