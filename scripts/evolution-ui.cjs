// Exercise the real album and localStorage with two independent copies of the app.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 568 }, locale: 'en', serviceWorkers: 'block',
  });
  const errors = [];
  context.on('weberror', e => errors.push(e.error()));
  context.setDefaultTimeout(9000);
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  const p = await context.newPage(), q = await context.newPage();
  const boot = async page => {
    await page.goto('http://localhost/');
    await page.waitForFunction(() => window.__booted);
  };
  await boot(p);
  await p.click('#dlg-safety-ok');
  await p.evaluate(() => {
    const fibs = ['hippy','zenny','quaddy'].flatMap(sp => [1,2].map(n => ({ u: sp + n, k: sp + '@1', at: n })));
    localStorage.setItem('limber.profile', JSON.stringify({ xp: 0, fibs }));
    localStorage.setItem('limber.settings', JSON.stringify({ lang: 'en', voice: false }));
  });
  const inventory = () => p.evaluate(() => JSON.parse(localStorage.getItem('limber.profile')).fibs
    .map(f => f.k + (f.sleeping ? ' asleep' : '')).sort());
  const open = async (page, sp) => {
    await boot(page);
    await page.click('#btn-album');
    await page.click('.local[data-fib="' + sp + '@1"]');
    await page.click('#fs-merge');
    await page.waitForSelector('.pair-pull');
  };
  const pull = page => page.locator('.pair-pull').press('Enter');
  const before = await inventory();
  await open(p, 'hippy');
  // The twins and the band remain aligned across device rotation.
  for (const [width, height] of [[768,1024],[320,568]]) {
    await p.setViewportSize({width,height});
    const band = await p.locator('.e-band').boundingBox();
    const twin = await p.locator('.mx-twin.a').boundingBox();
    assert.ok(Math.abs(twin.x + twin.width / 2 - (band.x + band.width * (0.5 - 0.131))) < 1);
  }
  await p.keyboard.press('Escape');
  await p.waitForSelector('#fs-merge:focus');
  assert.deepEqual(await inventory(), before);

  // A queued pull must not consume a pair if the user dismisses the dialog.
  const holdProfile = () => p.evaluate(() => new Promise(ready => {
    navigator.locks.request('fibbies-profile', () => new Promise(done => {
      window.unlockProfile = done;
      ready();
    }));
  }));
  await holdProfile();
  await p.click('#fs-merge');
  await pull(p);
  await p.waitForSelector('.pair-pull:disabled');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#fs-merge:focus');
  await p.evaluate(async () => {
    window.unlockProfile();
    await navigator.locks.request('fibbies-profile', () => {});
  });
  assert.deepEqual(await inventory(), before);

  await open(q, 'zenny');
  await p.click('#fs-merge');
  // Switching Calm in the other tab cancels an uncommitted noisy reveal.
  await q.evaluate(() => localStorage.setItem('limber.settings', JSON.stringify({ lang:'en', voice:false, calm:true })));
  await p.waitForSelector('html.calm #fs-merge:enabled');
  assert.deepEqual(await inventory(), before);
  await open(q, 'zenny');
  await p.click('#fs-merge');
  await Promise.all([p,q].map(pull));
  await Promise.all([p,q].map(page => page.waitForSelector('.can-close .e-next:focus')));
  assert.deepEqual(await inventory(), ['hippy@2 asleep','quaddy@1','quaddy@1','zenny@2 asleep']);
  await Promise.all([p,q].map(page => page.click('.e-next')));
  await Promise.all([p,q].map(page => page.waitForSelector('.fs-stage .asleep')));

  // Unavailable graphics or a restricted locks API cannot strand a pair.
  await p.evaluate(() => localStorage.setItem('limber.settings', JSON.stringify({lang:'en',voice:false})));
  await boot(p);
  await p.click('#btn-album');
  await p.click('.local[data-fib="quaddy@1"]');
  await p.evaluate(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
    Object.defineProperty(navigator, 'locks', {get() { throw new DOMException('Denied', 'SecurityError'); }});
  });
  await p.click('#fs-merge');
  assert.equal(await p.locator('#merge-fx canvas').count(), 0);
  await pull(p);
  await p.waitForSelector('.can-close .e-next:focus');
  await p.keyboard.press('Enter');
  await p.waitForSelector('.fs-stage .asleep:focus');
  assert.deepEqual(await inventory(), ['hippy@2 asleep','quaddy@2 asleep','zenny@2 asleep']);
  // Restore normal browser APIs. Practice credit and deferred chests share
  // the merge lock, so neither can silently overwrite another tab's inventory.
  await Promise.all([boot(p),boot(q)]);
  const asleep = await p.evaluate(() => localStorage['limber.profile']);
  await q.evaluate(async () => {
    // End, Back, a skipped phase and a long early exit cannot wake friends.
    for (const [id, total, active, natural] of [['box',64,32,false], ['slow',300,300,false],
      ['shake',380,342,true], ['slow',1200,1140,false]]) {
      const detail = { id, habitat:'glade', total, active, natural, skips:0 };
      document.dispatchEvent(new CustomEvent('practice-complete', { detail }));
      await detail.saving;
    }
  });
  assert.equal(await p.evaluate(() => localStorage['limber.profile']), asleep);
  assert.equal(await p.evaluate(() => localStorage.getItem('limber.history')), null);
  await holdProfile();
  await q.evaluate(() => {
    const detail = { id:'slow', habitat:'glade', total:300, active:300, skips:0, natural:true };
    // The same result can arrive twice while a save is queued.
    for (let n = 0; n < 2; n++) document.dispatchEvent(new CustomEvent('practice-complete', { detail }));
    window.doneSaving = detail.saving;
  });
  assert.equal((await inventory()).filter(k => k.endsWith('asleep')).length, 3);
  await p.evaluate(() => window.unlockProfile());
  await q.evaluate(() => window.doneSaving);
  assert.deepEqual(await inventory(), ['hippy@2','quaddy@2','zenny@2']);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('limber.profile')));
  assert.equal(saved.pendingChests.length, 1);
  const history = await p.evaluate(() => JSON.parse(localStorage.getItem('limber.history')));
  assert.deepEqual(history.map(e => [e.completed, e.chestTier]), [[true, saved.pendingChests[0].tier]]);
  await holdProfile();
  await q.evaluate(id => {
    document.dispatchEvent(new CustomEvent('open-saved', {detail:id}));
    const skip = document.querySelector('#bank-player #rw-skip');
    skip.click();
    skip.click();
  }, saved.pendingChests[0].id);
  assert.equal(await q.locator('#bank-player .show-loot').count(), 0);
  await p.evaluate(() => window.unlockProfile());
  await q.waitForSelector('#bank-player #rw-home:visible');
  const claimed = await p.evaluate(() => JSON.parse(localStorage.getItem('limber.profile')));
  assert.equal(claimed.pendingChests.length, 0);
  assert.equal(claimed.xp, saved.xp);
  assert.equal(claimed.fibs.length, saved.pendingChests[0].ranAway ? 3 : 4);
  await q.click('#bank-player #rw-home');
  await q.waitForSelector('#bank-player', {state:'hidden'});

  // Again reuses one practice dialog. Failed saves each need their own retry,
  // but only the latest practice can put a shortcut on this result screen.
  await q.evaluate(async () => {
    const { clearScene, settle } = await import('./js/settle.js');
    const dialog = document.createElement('dialog');
    dialog.id = 'practice-test';
    dialog.innerHTML = '<div class="br-controls"></div>';
    document.body.append(dialog);
    dialog.showModal();
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'limber.profile') throw new DOMException('Full', 'QuotaExceededError');
      return write.call(this, key, value);
    };
    try {
      const save = () => settle(dialog, {id:'slow', habitat:'glade', total:300, active:300, skips:0, natural:true});
      const first = save();
      clearScene(dialog);
      await Promise.all([first, save()]);
    } finally { Storage.prototype.setItem = write; }
  });
  for (const n of [1, 2]) {
    await q.click('#dlg-save [value=retry]');
    await q.waitForFunction(count => JSON.parse(localStorage['limber.profile']).pendingChests.length === count, n);
  }
  await q.waitForSelector('#practice-test .open-saved');
  assert.equal(await q.locator('#practice-test .open-saved').count(), 1);
  await q.evaluate(() => document.getElementById('practice-test').close());

  // A new reward or opening an existing chest in the other tab invalidates
  // the restore confirmation, even when the level itself hasn't changed.
  await p.click('#btn-settings');
  await p.click('#set-backup-restore');
  const data = { 'limber.profile': '{"xp":42}' };
  await p.fill('#backup-text', 'FIBBIES1:' + btoa(JSON.stringify({v:1, data})));
  await p.click('#dlg-backup-ok');
  await q.evaluate(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
    const id = JSON.parse(localStorage['limber.profile']).pendingChests[0].id;
    document.dispatchEvent(new CustomEvent('open-saved', {detail:id}));
  });
  await q.click('#bank-player #rw-skip');
  await q.waitForSelector('#bank-player .show-loot #rw-home:focus');
  await q.click('#bank-player #rw-home');
  const updated = await q.evaluate(() => JSON.parse(localStorage['limber.profile']));
  assert.equal(updated.pendingChests.length, 1);
  await p.click('#dlg-backup-ok');
  await p.waitForSelector('#dlg-backup[open] #dlg-backup-ok:enabled');
  assert.match(await p.innerText('#backup-msg'), /progress has changed/);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['limber.profile'])), updated);
  // Closing a queued restore leaves the updated profile untouched.
  await holdProfile();
  await p.click('#dlg-backup-ok');
  await p.waitForSelector('#dlg-backup-ok:disabled');
  await p.click('#dlg-backup-cancel');
  await p.evaluate(() => window.unlockProfile());
  await p.waitForFunction(() => !document.getElementById('dlg-backup-ok').disabled);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['limber.profile'])), updated);
  // A fresh confirmation replaces the profile as requested.
  await p.click('#set-backup-restore');
  await p.fill('#backup-text', 'FIBBIES1:' + btoa(JSON.stringify({v:1, data})));
  await p.click('#dlg-backup-ok');
  await Promise.all([p.waitForEvent('load'), p.click('#dlg-backup-ok')]);
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage['limber.profile'])), {xp:42});
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed rotation, cancellation, focus, concurrent merges, Calm changes, no-canvas fallback, practice, saved-chest credit, retries and restore');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() :
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
