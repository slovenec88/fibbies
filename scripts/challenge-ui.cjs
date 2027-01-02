// Run with Playwright Core in Chromium and Firefox. Each run uses empty, isolated browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');
const finishWorkout = require('./finish-workout.cjs');

async function run(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'sl',
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(9000);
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
  const cards = page.locator('.place');
  const poses = () => cards.locator('.fig').evaluateAll(nodes => nodes.map(node => node.innerHTML));
  const ids = ['before', 'strength', 'after', 'evening'].map(cat => ({cat, id: 'top5-' + cat}));
  const nextChest = () => page.innerText('.daily-chests li[aria-current=step] .chest-name strong');
  assert.match(await page.getAttribute('#stats', 'aria-label'), /^0 dni zapored.*Stopnja /);
  const movingLids = () => page.locator('.daily-art .chest-lid').evaluateAll(lids =>
    lids.filter(lid => lid.getAnimations().some(a => a.animationName === 'lid-hop')).length);
  for (const width of [390, 720]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok((await page.locator('.pal').boundingBox()).width >= 44);
    assert.ok(await page.isVisible('.meadow .camp'));
    assert.equal(await cards.count(), 6);
    await click('#prize');
    assert.ok(await page.isHidden('.reward-rules'));
    await click('.reward-tips summary');
    assert.match(await page.innerText('#sheet-home'), /18/);
    assert.match(await page.innerText('.trail-note'), /Izvirniki · 0\/[57]/);
    assert.equal(await page.locator('.daily-chests li').count(), 4);
    assert.equal(await movingLids(), 0);
    assert.equal(await page.locator('[data-browse], .daily-chests .earned').count(), 0);
    await click('#sheet-home .sheet-done');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const { cat, id } of ids) {
    await click('[data-goal="' + cat + '"]');
    await click('#hits [data-open="' + id + '"]:not(.widePick)');
    await page.waitForSelector('#dt-start');
    assert.ok(page.url().endsWith('#/r/' + id));
    await click('#dt-back');
    await click('[data-act=back]');
    await page.waitForSelector('#prize');
  }
  await page.evaluate(ids => localStorage.setItem('limber.favorites', JSON.stringify(ids)), ids.map(r => r.id));
  await page.reload();
  const times = page.locator('#mine .rc-dur');
  await times.first().waitFor();
  const standard = await times.allInnerTexts();
  // Legacy defaults and a one-off Long pick leave the favorite badges unchanged.
  await page.evaluate(() => localStorage.setItem('limber.settings', '{"scale":"1.25"}'));
  await page.reload();
  await times.first().waitFor();
  assert.deepEqual(await times.allInnerTexts(), standard);
  const favorite = '#mine [data-open="top5-before"]';
  await click(favorite);
  assert.equal(await page.innerText('#dt-time'), '5:10');
  await click('.lengths [data-v="1.25"]');
  assert.equal(await page.innerText('#dt-time'), '6:19');
  await click('#dt-back');
  await times.first().waitFor();
  assert.deepEqual(await times.allInnerTexts(), standard);
  await click(favorite);
  await page.waitForSelector('.lengths [data-v="1"][aria-pressed=true]');
  assert.equal(await page.innerText('#dt-time'), '5:10');
  await click('#dt-back');
  await page.evaluate(() => localStorage.removeItem('limber.favorites'));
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
        // A repeat advances the chest cycle but not the number of different categories.
        localStorage.setItem('limber.profile', JSON.stringify({ xp: 0, chests: n + 1, chestTrail: [0,1,2].slice(0, (n + 1) % 4) }));
        const rows = order.slice(0, n).map((i) => ({ ...ids[i], day, secs: 123, ratio: 0.5 }));
        localStorage.setItem(
          'limber.history',
          JSON.stringify([{ ...ids[1], day, secs: 5, ratio: 0.1 }, ...rows, rows[0]]),
        );
      },
      { ids, order, n },
    );
    await page.reload();
    await page.waitForSelector('#mine .routine-card');
    assert.equal(await page.getAttribute('#mine .routine-card', 'data-open'), ids[order[0]].id);
    await click('#prize');
    const opened = (n + 1) % 4;
    assert.equal(await movingLids(), opened);
    assert.equal(await page.locator('.daily-chests li.earned').count(), opened);
    assert.equal(await page.locator('.daily-chests li').nth(opened).getAttribute('aria-current'), 'step');
    assert.equal(await page.locator('.bonus-groups li.done').count(), n);
    assert.equal(await page.locator('.bonus-groups li').nth(order[0]).locator('b').innerText(), '(2)');
    if (n === 4) {
      assert.equal(await page.innerText('.daily-bonus b'), '×2');
      assert.equal(await page.innerText('.bonus-groups li:not(.done)'), 'Umirjanje');
      assert.match(await page.innerText('.reward-tips > p'), /še en sklop/);
    }
    await click('#sheet-home .sheet-done');
    if (process.env.SHOTS) await page.screenshot({ path: '/tmp/home-' + n + '.png' });
  }
  await click('#prize');
  const lights = page.locator('.daily-art canvas');
  const frames = () => lights.evaluateAll(canvases => canvases.map(c => c.toDataURL()));
  assert.equal(await lights.count(), 2); // One opened chest and the next reward.
  assert.equal(await movingLids(), 1);
  const initial = await frames();
  const behind = await poses();
  await page.waitForTimeout(300);
  assert.ok((await frames()).every((frame, i) => frame !== initial[i]));
  assert.deepEqual(await poses(), behind);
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
  assert.notDeepEqual(await poses(), behind);
  // The home animation loop should sleep on another tab, then wake even
  // when no workout, gesture or reward has taken place in the meantime.
  await click('#btn-album');
  await page.waitForSelector('.meadow .world.offscreen', { state: 'attached' });
  const hidden = await poses();
  await page.waitForTimeout(210);
  assert.deepEqual(await poses(), hidden);
  await click('[data-panel=today]');
  await page.waitForSelector('.meadow .world:not(.offscreen)');
  await page.waitForTimeout(210);
  assert.notDeepEqual(await poses(), hidden);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(150);
  const still = await poses();
  await page.waitForTimeout(200);
  assert.deepEqual(await poses(), still);
  await click('#past');
  assert.match(await page.locator('#sheet-home .mine-row').first().innerText(), /2:03/);
  await click('#sheet-home .sheet-done');
  await click('#pickFav');
  const recent = await page.getAttribute('#mine .routine-card', 'data-open');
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
  await click('[data-panel=today]');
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
  assert.match(await page.getAttribute('#stats', 'aria-label'), /^1 dan zapored.*Stopnja /);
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
  // One of seven pins overlaps the last workout. All must stay reachable exactly once.
  await click('#pickFav');
  const pins = await page.locator('#sheet-home [data-fav]').evaluateAll(
    (buttons, recent) => [recent, ...buttons.map(b => b.dataset.fav).filter(id => id !== recent).slice(0, 6)], recent);
  await page.evaluate(ids => localStorage.setItem('limber.favorites', JSON.stringify(ids)), pins);
  await page.reload();
  await page.waitForSelector('#mine .routine-card');
  assert.deepEqual(await page.locator('#mine .routine-card').evaluateAll(buttons => buttons.map(b => b.dataset.open)), pins);
  assert.equal(await page.locator('#mine .routine-card .rc-dur').count(), pins.length);
  assert.equal(await page.locator('#mine [data-play]').count(), 0);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  for (const lang of ['sl', 'de', 'es', 'fr', 'it', 'pt', 'en']) {
    await page.evaluate(
      (lang) => localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false })),
      lang,
    );
    await page.reload();
    await page.waitForSelector('#prize');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), lang);
    assert.equal(await page.innerText('[data-panel=today]'), await page.evaluate(async () => (await import('/js/i18n.js')).t('navWorkouts')));
    await click('#prize');
    assert.ok(await page.isHidden('.reward-rules'));
    await click('.reward-tips summary');
    assert.match(await page.innerText('#sheet-home'), /18/, lang);
    await click('#sheet-home .sheet-done');
    if (process.env.SHOTS) await page.screenshot({ path: '/tmp/home-' + lang + '.png' });
  }
  assert.equal(await page.locator('[data-min]').count(), 0);
  assert.equal(await cards.count(), 6);
  assert.equal((await stored('limber.settings')).scale, undefined);
  // Leave the completed dashboard visible across 2 AM. The first tap must use the new day.
  const previousPlace = await page.getAttribute('.meadow', 'data-place');
  await page.clock.setFixedTime(new Date(beforeReset + 120000));
  await click('#prize');
  assert.equal(await page.innerText('.daily-bonus b'), '×1');
  assert.equal(await page.locator('.daily-chests .earned').count(), 1);
  assert.equal(await page.getAttribute('.daily-chests li:nth-child(2)', 'aria-current'), 'step');
  assert.notEqual(await page.getAttribute('.meadow', 'data-place'), previousPlace);
  await click('#sheet-home .sheet-done');
  await click('#stats');
  assert.match(await page.innerText('#sheet-home'), /×1/);
  await click('#sheet-home .sheet-done');
  await page.evaluate(() => localStorage.setItem('limber.profile', JSON.stringify({
    xp: 800, chests: 2, escaped: 'octi', lastRanAway: true, chestTrail: [3, 1],
  })));
  await page.reload();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await click('#prize');
  assert.equal(await nextChest(), 'Epic chest');
  assert.match(await page.innerText('.trail-note'), /Octi/);
  // A Legendary upgrade lights that tier without displacing other rows.
  assert.deepEqual(await page.locator('.daily-chests .chest-art').evaluateAll(nodes => nodes.map(n => n.dataset.tier)), ['0','1','2','3']);
  assert.equal(await page.getAttribute('.daily-chests li.earned:last-child .daily-art', 'data-tier'), '3');
  assert.equal(await page.locator('.daily-chests .earned').count(), 2);
  await click('#sheet-home .sheet-done');
  await click('[data-goal=before]');
  const picked = 'runner-warmup';
  await click('#hits [data-open="' + picked + '"]:not(.widePick)');
  await page.waitForSelector('#dt-start');
  await page.press('#dt-start','Enter');
  await page.waitForSelector('#player:not([inert]) #pl-play');
  assert.ok(page.url().endsWith('#/play/' + picked));
  await finishWorkout(page);
  await page.waitForSelector('#rw-skip');
  await click('#rw-skip');
  await page.waitForSelector('.reward.done');
  assert.equal(await page.innerText('.rw-new'), 'Together again!');
  const saved = await stored('limber.profile');
  assert.equal(saved.escaped, null);
  assert.equal(saved.catches[0].k, 'octi@1');
  assert.deepEqual(saved.chestTrail, [3, 1, 2]);
  assert.equal((await stored('limber.history')).at(-1).chestTier, 2);
  await click('#rw-home');
  await page.waitForSelector('#view-home.active .camp [data-fib="octi@1"]');
  await click('#prize');
  assert.equal(await nextChest(), 'Legendary chest');
  // A repeated Legendary is next. Never show both an opened lid and a next marker.
  assert.equal(await page.locator('.daily-chests [aria-current=step].earned').count(), 0);
  assert.equal(await page.locator('.daily-chests li.earned').count(), 2);
  assert.match(await page.locator('.daily-chests li.earned').last().innerText(), /Epic chest/);
  await click('#sheet-home .sheet-done');
  await page.clock.setFixedTime(new Date(beforeReset + 86400000 + 120000));
  await click('#prize');
  assert.equal(await page.locator('.daily-chests .earned').count(), 2);
  assert.equal(await nextChest(), 'Legendary chest');
  assert.equal(await page.innerText('.daily-bonus b'), '×1');
  await page.evaluate(() => localStorage.setItem('limber.profile', JSON.stringify({
    xp: 800, chests: 3, escaped: 'g_8', lastRanAway: true, chestTrail: [0, 1, 2],
  })));
  await page.reload();
  await click('#prize');
  assert.equal(await nextChest(), 'Legendary chest');
  assert.match(await page.innerText('.trail-note'), /is waiting for you/);
  assert.deepEqual(errors, []);
  console.log(
    'Passed: chest order, repeated and partial workouts, motion, categories, favorites, stats, seven locales, one-off duration and player',
  );
}
(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
