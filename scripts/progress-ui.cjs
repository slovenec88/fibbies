// Run with Playwright Core and Chromium. Each run uses empty, isolated browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'sl', serviceWorkers: 'block' });
  context.setDefaultTimeout(5000);
  const errors = [];
  context.on('weberror', e => errors.push(e.error()));
  const origin = 'http://localhost';
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  const page = await context.newPage();
  const click = selector => page.locator(selector).click();
  const stored = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const fail = key => page.evaluate(k => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === k) throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, name, value);
    };
    window.recover = () => { Storage.prototype.setItem = set; };
  }, key);
  async function retry() {
    await page.waitForSelector('#dlg-save[open]');
    await page.evaluate(() => window.recover());
    await click('#dlg-save [value=retry]');
  }

  await page.goto(origin);
  await click('#dlg-safety-ok');
  await click('#btn-settings');
  await click('#set-backup-copy');
  assert.equal(await page.isVisible('#dlg-backup'), false);
  assert.match(await page.innerText('#set-backup-copy small'), /napredka/);

  await page.evaluate(() => {
    localStorage.setItem('limber.profile', '{"xp":500}');
    localStorage.setItem('limber.flex', '{');
  });
  await click('#set-backup-copy');
  assert.match(await page.innerText('#set-backup-copy small'), /poškodovan/i);
  assert.equal((await stored('limber.profile')).xp, 500);
  await page.evaluate(() => {
    localStorage.removeItem('limber.profile');
    localStorage.removeItem('limber.flex');
  });

  await fail('limber.settings');
  await click('#set-voice');
  await page.waitForSelector('#sheet-settings #set-error:visible');
  assert.ok(await page.locator('#set-error').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === el;
  }));
  assert.equal(await page.locator('#set-scale, [data-i18n=holdLength], #set-scale-next').count(), 0);
  assert.equal(await page.isChecked('#set-voice'), true);
  await click('#lang-open');
  await click('#set-lang [lang=en]');
  assert.equal(await page.getAttribute('html', 'lang'), 'sl');
  await click('#set-calm');
  assert.equal(await page.isChecked('#set-calm'), false);
  assert.equal(await page.locator('html.calm').count(), 0);
  const palette = await page.getAttribute('html', 'data-theme');
  await click('#set-theme [value=dark]');
  assert.ok(await page.isChecked('#set-theme [value=system]'));
  assert.equal(await page.getAttribute('html', 'data-theme'), palette);
  assert.ok(await page.isVisible('#set-error'));
  await page.evaluate(() => window.recover());
  await click('#set-calm');
  assert.equal(await page.isVisible('#set-error'), false);
  assert.equal((await stored('limber.settings')).calm, true);
  assert.equal((await stored('limber.settings')).scale, undefined);

  const broken = 'FIBBIES1:' + btoa(JSON.stringify({ v: 1, data: { 'limber.profile': '{"xp":5,"fibs":[null]}' } }));
  await click('#set-backup-restore');
  await page.fill('#backup-text', broken);
  await click('#dlg-backup-ok');
  assert.match(await page.innerText('#backup-msg'), /varnostna koda/);
  assert.equal(await page.innerText('#dlg-backup-ok'), 'Obnovi');
  await click('#dlg-backup-cancel');

  const other = await context.newPage();
  await other.goto(origin);
  await other.click('#btn-settings');
  assert.equal(await other.isChecked('#set-calm'), true);
  await other.click('#set-theme [value=dark]');
  await page.waitForSelector('html.calm[data-theme=dark] #set-theme [value=dark]:checked', { state: 'attached' });
  await click('#set-theme [value=system]');
  await other.waitForSelector('html.calm #set-theme [value=system]:checked', { state: 'attached' });
  await other.click('#set-calm');
  await other.click('#set-voice');
  await other.click('#lang-open');
  await other.click('#set-lang [lang=en]');
  await page.waitForSelector('#lang-current[lang=en]');
  assert.equal(await page.isChecked('#set-voice'), false);
  assert.equal(await page.isChecked('#set-calm'), false);
  await click('#set-calm');
  await other.waitForSelector('html.calm #set-calm:checked');
  await click('#set-calm');
  await other.waitForSelector('html:not(.calm) #set-calm:not(:checked)');
  await click('[data-panel=today]');
  await click('#flex-card');
  // Exactly one question at a time. Zero is a valid answer, and both sides are required.
  for (const id of ['toe', 'quad', 'squat', 'shoulder']) {
    assert.equal(await page.locator('#flex-body .ft').count(), 1);
    assert.equal(await page.getAttribute('.ft', 'data-t'), id);
    assert.ok(await page.isDisabled('#flex-next'));
    if (await page.isVisible('.fo2-head')) {
      await click('.fs[data-s="0"][data-v="0"]');
      assert.ok(await page.isDisabled('#flex-next'));
      await click('.fs[data-s="1"][data-v="3"]');
    } else await click('.fo[data-v="2"]');
    await click('#flex-next');
  }
  assert.equal(await page.locator('.flex-edit').count(), 4);
  assert.equal(await stored('limber.flex'), null);
  await click('.flex-edit[data-step="1"]');
  await click('.fs[data-s="0"][data-v="1"]');
  await other.click('#lang-open');
  await other.click('#set-lang [lang=sl]');
  await page.waitForSelector('#flex-next:has-text("Naprej")');
  assert.equal(await page.getAttribute('.ft', 'data-t'), 'quad');
  await other.click('#lang-open');
  await other.click('#set-lang [lang=en]');
  await page.waitForSelector('#flex-next:has-text("Next")');
  await click('#flex-next');
  await click('.flex-actions [data-step="1"]');
  assert.equal(await page.getAttribute('.fs[data-s="0"][aria-pressed=true]', 'data-v'), '1');
  assert.equal(await page.getAttribute('.fs[data-s="1"][aria-pressed=true]', 'data-v'), '3');
  for (let i = 0; i < 3; i++) await click('#flex-next');
  await fail('limber.flex');
  await click('#flex-save');
  assert.equal(await page.isVisible('.flex-note'), false);
  assert.equal(await stored('limber.flex'), null);
  await retry();
  await page.waitForSelector('.flex-note');
  assert.equal((await stored('limber.flex')).length, 1);
  assert.deepEqual((await stored('limber.flex'))[0].s, { quad: [1, 3], shoulder: [0, 3] });
  await click('#flex-close');
  await click('#flex-card');
  await page.waitForSelector('.flex-chart-box');
  await click('#flex-next');
  assert.equal(await page.getAttribute('.fo[aria-checked=true]', 'data-v'), '2');
  await click('#flex-close');

  // A long translated cue must leave room for the figure and replay button on a small phone.
  const compact = await context.newPage();
  await compact.setViewportSize({ width: 320, height: 568 });
  await compact.goto(origin + '/?compact#/r/upper-warmup');
  await compact.press('#dt-start', 'Enter');
  await compact.click('#pl-play');
  for (let i = 0; i < 3; i++) await compact.click('#pl-next');
  await other.click('#lang-open');
  await other.click('#set-lang [lang=it]');
  await compact.waitForSelector('html[lang=it]');
  assert.ok((await compact.locator('#pl-fig').boundingBox()).height >= 100);
  await compact.click('#pl-preview');
  await compact.click('#pl-play');
  await compact.waitForSelector('#pl-preview', { state: 'hidden' });
  await compact.close();
  await other.click('#lang-open');
  await other.click('#set-lang [lang=en]');
  await page.waitForSelector('html[lang=en]');

  await page.evaluate(() => { location.hash = '#/r/top5-before'; });
  const duration = '.lengths [aria-pressed=true]';
  await page.waitForSelector('#dt-start');
  assert.deepEqual(await page.locator('.lengths button b').allTextContents(), ['5:10','6:19','7:26']);
  assert.match(await page.innerText(duration), /5:10/);
  assert.equal(await page.innerText('#dt-time'), '5:10');
  await click('.lengths [data-v="1.25"]');
  assert.equal(await page.innerText('#dt-time'), '6:19');
  assert.match(await page.locator('.mr-time').first().innerText(), /38/);
  assert.equal((await stored('limber.settings')).scale, undefined);
  await other.click('#set-voice');
  await click('#dt-settings');
  await click('#set-close');
  await page.waitForSelector('.lengths [data-v="1.25"][aria-pressed=true]');
  await page.press('#dt-start', 'Enter');
  await click('#pl-play');
  await click('#pl-next');
  assert.match(await page.innerText('#pl-badge'), /6:11/); // 6:19 minus the skipped preparation
  assert.match(await page.innerText('#pl-side'), /left leg/i);
  const pose = () => page.locator('#pl-fig path').first().getAttribute('d');
  const frozen = await pose();
  await click('#pl-preview');
  await page.waitForFunction(d => document.querySelector('#pl-fig path').getAttribute('d') !== d, frozen);
  await page.waitForSelector('#pl-preview:enabled', { timeout: 10000 });
  assert.equal(await pose(), frozen);
  assert.equal(await page.innerText('#pl-time'), '0:38');
  assert.equal(await page.isVisible('#pl-paused'), true);
  await page.setViewportSize({ width: 568, height: 320 });
  await page.waitForFunction(() => {
    const rect = id => document.getElementById(id).getBoundingClientRect();
    return rect('pl-preview').bottom <= rect('pl-side').top && rect('pl-play').bottom <= innerHeight;
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await click('#pl-preview');
  await click('#pl-next');
  assert.equal(await page.isEnabled('#pl-preview'), true);
  assert.match(await page.innerText('#pl-badge'), /5:29/);
  assert.match(await page.innerText('#pl-side'), /right leg/i);
  await click('#pl-prev');
  await click('#pl-sound');
  // A setting changed in another tab must not reset a paused Long workout.
  await other.click('#set-calm');
  await page.waitForSelector('html.calm #set-calm:checked');
  await other.click('#set-calm');
  await page.waitForSelector('html:not(.calm) #set-calm:not(:checked)');
  await other.close();
  await click('#set-close');
  assert.equal(await page.innerText('#pl-time'), '0:38');
  assert.equal(await page.isVisible('#player.paused'), true);
  const finished = await page.evaluate(() => new Date(2026, 11, 26, 1, 59).getTime());
  await page.clock.setFixedTime(new Date(finished));
  await fail('limber.profile');
  await page.evaluate(async () => {
    const { Session } = await import('/js/session.js');
    Session.prototype.activeSeconds = function () { return this.total; };
    const moves = document.querySelectorAll('#pl-segments .seg').length;
    for (let i = 0; i <= moves; i++) document.querySelector('#pl-next').click();
  });
  await page.waitForSelector('#dlg-save[open]');
  assert.equal(await stored('limber.history'), null);
  assert.equal(await stored('limber.profile'), null);
  await page.clock.setFixedTime(new Date(finished + 120000));
  await page.goBack();
  await page.waitForURL('**/#/play/top5-before');
  await retry();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('limber.profile'))?.chests === 1);
  const history = await stored('limber.history');
  assert.equal(history.length, 1);
  assert.equal(history[0].secs, 379);
  assert.equal(history[0].day, '2026-12-25');
  assert.equal(history[0].at, finished);
  await page.waitForURL('**/#/done/top5-before');
  await page.waitForSelector('#view-done:visible');
  await click('#rw-skip');
  await click('#rw-again');
  await page.waitForSelector('#player:not([inert]) #pl-play');
  await click('#pl-play');
  await click('#pl-next');
  assert.match(await page.innerText('#pl-badge'), /6:11/, 'Again repeats the chosen duration');

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('limber.profile'));
    p.fibs.push({ ...p.fibs[0], u: 'second' });
    localStorage.setItem('limber.profile', JSON.stringify(p));
  });
  await page.goto(origin + '/?merge');
  await click('.camp [data-fib]');
  await fail('limber.profile');
  await click('#fs-merge');
  await page.locator('.pair-pull').press('Enter');
  await page.waitForSelector('#dlg-save[open]');
  assert.equal(await page.isVisible('#merge-fx'), false);
  assert.equal((await stored('limber.profile')).fibs.length, 2);
  await retry();
  await page.waitForSelector('#merge-fx[open]');
  await page.locator('.pair-pull').press('Enter');
  assert.ok(await page.evaluate(async () => {
    const { readBackupCode, makeBackupCode } = await import('/js/storage.js');
    return !!readBackupCode(makeBackupCode());
  }));
  assert.equal((await stored('limber.profile')).fibs.length, 1);

  // A retry across 02:00 belongs to the practice that just ended. Again
  // keeps the duration while picking up the new day's habitat.
  await page.clock.setFixedTime(new Date(finished));
  await page.goto(origin + '/?practice');
  await click('[data-goal=breath]');
  await page.locator('#hits [data-breath=box]').first().click();
  await click('[data-length="1"]');
  const habitat = await page.getAttribute('.br-card', 'data-zen');
  const endPractice = action => page.evaluate(async action => {
    let tick;
    const raf = window.requestAnimationFrame;
    const now = performance.now;
    window.requestAnimationFrame = fn => fn.name === 'tick' ? (tick = fn, 0) : raf(fn);
    let ms = 0;
    performance.now = () => ms;
    try {
      document.querySelector('.br-go').click();
      // The tap crosses halfway between frames. Eligibility uses the tap time.
      tick(ms = 63993);
      ms = 64007;
      document.querySelector(action).click();
      await Promise.resolve();
    } finally {
      window.requestAnimationFrame = raf;
      performance.now = now;
    }
  }, action);
  await fail('limber.profile');
  await endPractice('.br-skip');
  await page.waitForSelector('#dlg-save[open]');
  await page.clock.setFixedTime(new Date(finished + 120000));
  await retry();
  await page.waitForSelector('.open-saved');
  assert.equal(await page.innerText('#br-count'), '1:04');
  const recorded = (await stored('limber.history')).at(-1);
  assert.deepEqual([recorded.at, recorded.secs, recorded.day], [finished, 64, '2026-12-25']);
  assert.equal((await stored('limber.profile')).pendingChests[0].habitat, habitat);
  await click('.br-skip');
  const replay = await page.getAttribute('.br-card', 'data-zen');
  assert.notEqual(replay, habitat);
  assert.equal(await page.innerText('#breathe .lengths [aria-pressed=true] b'), '2:08');
  await fail('limber.profile');
  await endPractice('.br-x');
  await retry();
  await page.waitForFunction(() => JSON.parse(localStorage['limber.profile']).pendingChests.length === 2);
  assert.deepEqual((await stored('limber.profile')).pendingChests.map(c => c.habitat), [habitat, replay]);
  assert.ok(await page.isHidden('#breathe'));

  // A second tap before the queued close event must not leave an empty modal.
  await click('[data-act=back]');
  await click('#prize');
  await page.locator('[data-saved="0"]').evaluate(button => {
    button.click();
    document.querySelector('#bank-player #rw-later').click();
    button.click();
  });
  await page.waitForSelector('#bank-player .reward', { state: 'detached' });
  assert.ok(await page.isHidden('#bank-player'));
  assert.equal((await stored('limber.profile')).pendingChests.length, 2);
  await click('[data-saved="0"]');
  await click('#bank-player #rw-skip');
  await page.waitForSelector('#bank-player #rw-home');
  await page.evaluate(async () => {
    const { voiceGuide, haptics } = await import('/js/audio.js');
    window.stops = [];
    voiceGuide.stop = () => window.stops.push('voice');
    haptics.stop = () => window.stops.push('haptics');
  });
  await click('#bank-player #rw-home');
  await page.waitForSelector('#bank-player .reward', { state: 'detached' });
  assert.deepEqual(await page.evaluate(() => window.stops), ['voice', 'haptics']);
  assert.equal((await stored('limber.profile')).pendingChests.length, 1);
  assert.deepEqual(errors, []);
  console.log('Passed: empty and damaged exports, settings failures and two-tab sync, workout length and replay, paused preview, remaining time and side swaps, guided flexibility, retry across 02:00 and Back, merge retry');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
