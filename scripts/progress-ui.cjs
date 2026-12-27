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
  assert.equal(await page.getAttribute('#set-scale [aria-checked=true]', 'data-v'), '1');
  assert.equal(await page.isChecked('#set-voice'), true);
  await click('#lang-open');
  await click('#set-lang [lang=en]');
  assert.equal(await page.getAttribute('html', 'lang'), 'sl');
  await click('#set-close');
  await click('.home-length summary');
  await click('#set-scale [data-v="0.8"]');
  await page.waitForSelector('#scale-error:visible');
  assert.equal(await page.getAttribute('#set-scale [aria-checked=true]', 'data-v'), '1');
  await page.evaluate(() => window.recover());
  await click('#set-scale [data-v="0.8"]');
  assert.equal(await page.isVisible('#scale-error'), false);
  await click('#btn-settings');
  assert.equal((await stored('limber.settings')).scale, 0.8);

  const broken = 'FIBBIES1:' + btoa(JSON.stringify({ v: 1, data: { 'limber.profile': '{"xp":5,"fibs":[null]}' } }));
  await click('#set-backup-restore');
  await page.fill('#backup-text', broken);
  await click('#dlg-backup-ok');
  assert.match(await page.innerText('#backup-msg'), /varnostna koda/);
  assert.equal(await page.innerText('#dlg-backup-ok'), 'Obnovi');
  await click('#dlg-backup-cancel');

  const other = await context.newPage();
  await other.goto(origin);
  await other.click('.home-length summary');
  await other.click('#set-scale [data-v=flex]');
  await other.click('#btn-settings');
  await other.click('#set-voice');
  await other.click('#lang-open');
  await other.click('#set-lang [lang=en]');
  await page.waitForSelector('#lang-current[lang=en]');
  assert.equal(await page.isChecked('#set-voice'), false);
  assert.equal(await page.getAttribute('#set-scale [aria-checked=true]', 'data-v'), 'flex');
  assert.match(await page.innerText('#set-scale-note'), /longest/i);
  await click('#set-close');
  await click('#set-scale [data-v="1"]');
  await other.waitForSelector('#set-scale [data-v="1"][aria-checked=true]');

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
  await compact.click('#dt-start');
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
  assert.match(await page.innerText(duration), /5:10/);
  await other.click('#set-close');
  await other.click('#set-scale [data-v="0.8"]');
  await page.waitForSelector(duration + ':has-text("4:16")');
  assert.match(await page.innerText('#dt-start'), /4:16/);
  await other.click('#set-scale [data-v="1"]');
  await page.waitForSelector(duration + ':has-text("5:10")');
  await click('.lengths [data-v=flex]');
  assert.equal(await page.getAttribute(duration, 'data-v'), 'flex');
  await click('.lengths [data-v="0.8"]');
  assert.match(await page.innerText('#dt-time'), /4:16/);
  assert.match(await page.locator('.mr-time').first().innerText(), /24/);
  assert.equal((await stored('limber.settings')).scale, 1);
  await other.click('#btn-settings');
  await other.click('#set-voice');
  await other.click('#set-close');
  await click('#dt-settings');
  await click('#set-close');
  await page.waitForSelector('.lengths [data-v="0.8"][aria-pressed=true]');
  await click('#dt-start');
  await click('#pl-play');
  await click('#pl-next');
  assert.match(await page.innerText('#pl-badge'), /4:08/); // 4:16 minus the skipped preparation
  assert.match(await page.innerText('#pl-upnext'), /right leg/i);
  assert.doesNotMatch(await page.innerText('#pl-upnext'), /swing/i);
  const pose = () => page.locator('#pl-fig path').first().getAttribute('d');
  const frozen = await pose();
  await click('#pl-preview');
  await page.waitForFunction(d => document.querySelector('#pl-fig path').getAttribute('d') !== d, frozen);
  await page.waitForSelector('#pl-preview:enabled', { timeout: 10000 });
  assert.equal(await pose(), frozen);
  assert.equal(await page.innerText('#pl-time'), '0:24');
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
  assert.match(await page.innerText('#pl-badge'), /3:40/);
  await click('#pl-prev');
  await click('#pl-sound');
  await other.click('#set-scale [data-v="1.25"]');
  await page.waitForSelector('#sheet-settings #set-scale-next');
  assert.match(await page.innerText('#set-scale-next'), /next session/i);
  await other.click('#set-scale [data-v="1"]');
  await page.waitForSelector('#set-scale-next', { state: 'hidden' });
  await other.close();
  await click('#set-close');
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
  assert.equal(history[0].secs, 256);
  assert.equal(history[0].day, '2026-12-25');
  assert.equal(history[0].at, finished);
  await page.waitForURL('**/#/done/top5-before');
  await page.waitForSelector('#view-done:visible');

  await page.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('limber.profile'));
    p.fibs.push({ ...p.fibs[0], u: 'second' });
    localStorage.setItem('limber.profile', JSON.stringify(p));
  });
  await page.goto(origin + '/?merge');
  await click('.col-item.can-merge');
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
  assert.deepEqual(errors, []);
  console.log('Passed: empty and damaged exports, settings failures, two-tab and temporary durations, paused preview, remaining time and side swaps, guided flexibility, session notice, retry across 02:00 and Back, merge retry');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
