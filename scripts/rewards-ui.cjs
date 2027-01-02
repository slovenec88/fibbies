// Exercise the real Rewards dialog in Chromium and Firefox, including a
// full chest trail with older rewards still waiting in the same tier.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const context = await browser.newContext({
    locale: 'en', hasTouch: true, serviceWorkers: 'block', viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const origin = 'http://localhost';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  const noon = new Date(2027, 0, 2, 12);
  await page.clock.setFixedTime(noon);
  await page.goto(origin);
  await page.tap('#dlg-safety-ok');
  const profile = () => page.evaluate(() => JSON.parse(localStorage['limber.profile']));
  const sheet = page.locator('#sheet-home[open]');
  const total = sheet.locator('.sheet-title span');
  const mindfulness = sheet.locator('.bonus-groups li').last();
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({path: path.join(process.env.SHOTS, name + '.png')});
  };
  await page.tap('#prize');
  assert.equal(await sheet.locator('.bonus-groups li').count(), 5);
  assert.equal(await mindfulness.innerText(), 'Mindfulness');
  assert.equal(await sheet.locator('.bonus-groups .done').count(), 0);
  await sheet.locator('.sheet-done').tap();
  // Seven chests. Legendary is waiting and is also next. Two Wooden chests
  // were earned four sessions apart. Each opens its original saved roll.
  await page.evaluate(async () => {
    const { loadProfile, computeReward, bankChest, saveProfile } = await import('/js/rewards.js');
    const p = loadProfile([]), history = [], priorToday = new Set();
    const sessions = ['before', 'strength', 'after', 'evening', 'breath', 'after', 'breath'];
    for (const [i, cat] of sessions.entries()) {
      const habitat = i % 2 ? 'reef' : 'glade';
      const roll = computeReward({ profile:p, habitat, holdSecs:300, secs:300, ratio:1,
        skips:0, priorToday }, () => .57);
      bankChest(p, roll, habitat);
      priorToday.add(cat);
      const id = cat === 'breath' ? (i === 4 ? 'slow' : 'hum') : 'top5-' + cat;
      history.push({id, cat, day:'2027-01-02', secs:300, completed:true, chestTier:roll.tier});
    }
    localStorage['limber.history'] = JSON.stringify(history);
    saveProfile(p);
  });
  for (const [i, lang] of ['sl', 'de', 'fr', 'es', 'it', 'pt', 'en'].entries()) {
    await page.evaluate(({lang,calm})=>{
      localStorage['limber.settings'] = JSON.stringify({ lang, calm, theme:calm ? 'dark' : 'light' });
    }, {lang,calm:i % 2 === 0});
    await page.reload();
    await page.tap('#prize');
    await total.waitFor();
    assert.match(await total.innerText(), /^7 /);
    assert.equal(await sheet.locator('.bonus-groups li.done').count(), 5);
    assert.equal(await mindfulness.locator('.group-mark .ms').innerText(), 'check');
    assert.equal(await mindfulness.locator(':scope > span:nth-child(2)').innerText(), await page.innerText('[data-goal=breath] b'));
    assert.equal(await mindfulness.locator('b').innerText(), '(2)');
    assert.equal(await sheet.locator('.daily-bonus b').innerText(), lang === 'en' ? '×2.25' : '×2,25');
    assert.deepEqual(await sheet.locator('.chest-art b').allTextContents(), ['2','2','2','1']);
    assert.equal(await sheet.locator('button[data-saved]').count(), 4);
    assert.equal(await sheet.locator('[aria-current=step] button[data-saved="3"]').count(), 1);
    assert.equal(await sheet.locator('.daily-art canvas').count(), i % 2 === 0 ? 0 : 1);
    assert.ok(await sheet.locator('.reward-rules').isHidden());
    await sheet.locator('summary').tap();
    await sheet.locator('.reward-rules').waitFor();
    const clipped = await sheet.evaluate(el => {
      const issues = [];
      if (el.scrollWidth > el.clientWidth + 1) issues.push('horizontal overflow');
      for (const node of el.querySelectorAll('.chest-name strong,.chest-name small,.chest-action,.reward-rules li span,.bonus-groups li > span:nth-child(2),.bonus-groups li b')) {
        const a = node.getBoundingClientRect(), b = node.parentNode.getBoundingClientRect();
        if (a.left < b.left - 1 || a.right > b.right + 1 || node.scrollWidth > node.clientWidth + 1) issues.push(node.textContent);
        if (node.matches('.bonus-groups li b') && a.height > parseFloat(getComputedStyle(node).lineHeight) + 1) issues.push(node.textContent);
      }
      return issues;
    });
    assert.deepEqual(clipped, [], lang);
    if(process.env.SHOTS) {
      await page.waitForTimeout(510);
      await shot(lang+'-tips');
      await sheet.evaluate(el=>el.scrollTop=0);
      await shot(lang+'-trail');
    }
    await sheet.locator('.sheet-done').tap();
  }
  await page.setViewportSize({width:390,height:844});
  await page.tap('#prize');
  const saved = await profile();
  const first = sheet.locator('[data-saved="0"]');
  await first.tap();
  const bank = page.locator('#bank-player');
  const chest = bank.locator('.rw-chest');
  for (let i=0; i<4; i++) await chest.tap();
  assert.equal(await bank.locator('.reward').getAttribute('data-hits'), null);
  await chest.press('Enter');
  await bank.locator('#rw-later').tap();
  await bank.waitFor({state:'hidden'});
  assert.deepEqual(await profile(), saved);
  await first.tap();
  await bank.locator('#rw-skip').tap();
  await bank.locator('#rw-home').tap();
  await sheet.waitFor({state:'hidden'});
  const claimed = await profile();
  assert.deepEqual(claimed.pendingChests, saved.pendingChests.slice(1));
  assert.equal(claimed.xp, saved.xp);
  assert.equal(claimed.fibs.length, saved.fibs.length + 1);
  await page.tap('#prize');
  assert.match(await total.innerText(), /^6 /);
  assert.equal(await sheet.locator('.daily-chests li:first-child button').getAttribute('data-saved'), '3');
  await shot('saved-on-next');
  const habitat = await sheet.locator('.trail-note').getAttribute('data-place');
  await sheet.locator('.trail-note').tap();
  await page.waitForSelector('#album:not([hidden]) .regions');
  assert.equal(await page.getAttribute('.regions .region:first-child', 'data-region'), habitat);
  assert.equal(await page.getAttribute('[data-friends-filter="original"]','aria-pressed'), 'true');
  await page.goBack();
  await page.waitForSelector('#prize');
  assert.ok(await sheet.isHidden());
  assert.deepEqual(await profile(), claimed);
  // The dialog stays open past the local day boundary. Follow the habitat
  // in the original illustration even after the album reorders itself.
  await page.tap('#prize');
  await page.clock.setFixedTime(new Date(noon.getTime() + 86400000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await sheet.locator('.bonus-groups .done').count(), 0);
  assert.equal(await sheet.locator('.daily-bonus b').innerText(), '×1');
  assert.equal(await sheet.locator('.trail-note').getAttribute('data-place'), habitat);
  await sheet.locator('.trail-note').tap();
  await page.waitForSelector('#album:not([hidden]) .regions');
  assert.notEqual(await page.getAttribute('.regions .region:first-child', 'data-region'), habitat);
  const region = page.locator('.region[data-region="' + habitat + '"]');
  assert.ok(await region.locator('h3:focus').isVisible());
  const box = await region.boundingBox();
  assert.ok(box.y >= -1 && box.y + 40 < page.viewportSize().height);
  await page.goBack();
  await page.tap('#prize');
  assert.equal(await sheet.locator('.bonus-groups .done').count(), 0);
  assert.equal(await sheet.locator('.daily-bonus b').innerText(), '×1');
  await sheet.locator('.sheet-done').tap();

  // Done can be faster than a queued practice save. The open sheet must
  // pick up the new chest and checkmark without losing its expanded help.
  await page.tap('[data-goal=breath]');
  await page.locator('[data-breath=box]').first().tap();
  await page.evaluate(() => new Promise(ready => {
    navigator.locks.request('fibbies-profile', () => new Promise(release => {
      window.releaseSave = release;
      ready();
    }));
  }));
  await page.evaluate(() => {
    const frame = window.requestAnimationFrame;
    let tick;
    window.requestAnimationFrame = fn => fn.name === 'tick' ? (tick = fn, 0) : frame(fn);
    document.querySelector('.br-go').click();
    window.requestAnimationFrame = frame;
    tick(performance.now() + 64500);
  });
  await page.tap('#breathe[data-state=done] .br-go');
  await page.tap('[data-panel=today]');
  await page.tap('#prize');
  await sheet.locator('summary').tap();
  assert.equal(await sheet.locator('.daily-bonus b').innerText(), '×1');
  await page.evaluate(() => window.releaseSave());
  await sheet.locator('.bonus-groups li.done').waitFor();
  assert.equal(await sheet.locator('.daily-bonus b').innerText(), '×1.25');
  assert.equal(await mindfulness.locator('.group-mark .ms').innerText(), 'check');
  assert.match(await total.innerText(), /^7 /);
  assert.ok(await sheet.locator('.reward-rules').isVisible());
  // Another tab can change both language and progress behind an open sheet.
  const other = await context.newPage();
  await other.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<title>Storage</title>' }));
  await other.goto(origin);
  await other.evaluate(() => {
    localStorage['limber.settings'] = JSON.stringify({ lang: 'sl' });
    const profile = JSON.parse(localStorage['limber.profile']);
    profile.escaped = 'octi';
    localStorage['limber.profile'] = JSON.stringify(profile);
  });
  await sheet.locator('.trail-text').filter({ hasText: 'Octi' }).waitFor();
  assert.match(await sheet.locator('.sheet-title').innerText(), /^Nagrade/);
  assert.equal(await mindfulness.locator(':scope > span:nth-child(2)').innerText(), 'Umirjanje');
  assert.match(await sheet.locator('summary').innerText(), /Kako do nagrad/);
  assert.equal(await sheet.locator('.daily-bonus b').innerText(), '×1,25');
  assert.ok(await sheet.locator('.reward-rules').isVisible());
  for (const calm of [true, false]) {
    await other.evaluate(calm => {
      localStorage['limber.settings'] = JSON.stringify({ lang: 'sl', calm });
    }, calm);
    await sheet.locator('.daily-art canvas').first().waitFor({ state: calm ? 'detached' : 'attached' });
    assert.ok(await sheet.locator('.reward-rules').isVisible());
  }
  await other.close();
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed Rewards in seven languages, oldest saved roll, interrupted pull, Album and Back');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() : await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
