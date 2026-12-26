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
  await click('#set-scale [data-v="0.8"]');
  await page.waitForSelector('#sheet-settings #set-error:visible');
  assert.ok(await page.locator('#set-error').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === el;
  }));
  assert.equal(await page.getAttribute('#set-scale [aria-checked=true]', 'data-v'), '1');
  await click('#set-voice');
  assert.equal(await page.isChecked('#set-voice'), true);
  await click('#set-lang [lang=en]');
  assert.equal(await page.getAttribute('html', 'lang'), 'sl');
  await page.evaluate(() => window.recover());
  await click('#set-scale [data-v="0.8"]');
  assert.equal(await page.isVisible('#set-error'), false);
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
  await other.click('#btn-settings');
  await other.click('#set-scale [data-v=flex]');
  await other.click('#set-voice');
  await other.click('#set-lang [lang=en]');
  await page.waitForSelector('#set-lang [lang=en][aria-checked=true]');
  assert.equal(await page.isChecked('#set-voice'), false);
  assert.equal(await page.getAttribute('#set-scale [aria-checked=true]', 'data-v'), 'flex');
  assert.match(await page.innerText('#set-scale-note'), /longest/i);
  await click('#set-scale [data-v="1"]');
  await other.waitForSelector('#set-scale [data-v="1"][aria-checked=true]');
  await click('#set-close');

  await click('#flex-card');
  await page.evaluate(() => document.querySelectorAll('.fo[data-v="2"],.fs[data-v="2"]').forEach(b => b.click()));
  await fail('limber.flex');
  await click('#flex-save');
  assert.equal(await page.isVisible('.flex-note'), false);
  assert.equal(await stored('limber.flex'), null);
  await retry();
  await page.waitForSelector('.flex-note');
  assert.equal((await stored('limber.flex')).length, 1);
  await click('#flex-close');

  await page.evaluate(() => { location.hash = '#/r/top5-before'; });
  const duration = '.detail-stats .stat-pill:first-child';
  assert.match(await page.innerText(duration), /5:10/);
  await other.click('#set-scale [data-v="0.8"]');
  await page.waitForSelector(duration + ':has-text("4:16")');
  assert.match(await page.innerText('#dt-start'), /4 min/);
  await other.click('#set-scale [data-v="1"]');
  await page.waitForSelector(duration + ':has-text("5:10")');
  await other.close();
  await click('#dt-start');
  await click('#pl-play');
  await click('#pl-sound');
  await click('#set-scale [data-v="1.25"]');
  await page.waitForSelector('#sheet-settings #set-scale-next');
  assert.match(await page.innerText('#set-scale-next'), /next session/i);
  await click('#set-scale [data-v="1"]');
  assert.equal(await page.isVisible('#set-scale-next'), false);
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
  await page.waitForSelector('#dlg-save[open]');
  assert.equal(await page.isVisible('#merge-fx'), false);
  assert.equal((await stored('limber.profile')).fibs.length, 2);
  await retry();
  await page.waitForSelector('#merge-fx[open]');
  assert.ok(await page.evaluate(async () => {
    const { readBackupCode, makeBackupCode } = await import('/js/storage.js');
    return !!readBackupCode(makeBackupCode());
  }));
  assert.equal((await stored('limber.profile')).fibs.length, 1);
  assert.deepEqual(errors, []);
  console.log('Passed: empty and damaged exports, settings failures, two-tab duration, flexibility, session notice, retry across 02:00 and Back, merge retry');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
