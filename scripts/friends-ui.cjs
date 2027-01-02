// Run with Playwright Core and Chromium. Each run uses empty, isolated browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');
const finishWorkout = require('./finish-workout.cjs');

async function run(browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'sl', hasTouch: true, isMobile: true,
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
  await page.goto(origin);
  await click('#dlg-safety-ok');
  const seed = async (profile, lang = 'sl') => {
    await page.evaluate(({ profile, lang }) => {
      // Older profiles infer their next chest from the same user's history.
      localStorage.removeItem('limber.history');
      localStorage.setItem('limber.profile', JSON.stringify(profile));
      localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false, scale: 1.25 }));
    }, { profile, lang });
    await page.reload();
    await page.waitForSelector('#btn-album');
  };
  const keys = (selector) => page.locator(selector).evaluateAll((buttons) => buttons.map((b) => b.dataset.fib));
  const filter = (name) => click('[data-friends-filter="' + name + '"]');
  const checkRegions = async () => {
    // Visit each habitat, including those outside the initial decode window.
    const regions = page.locator('.region');
    assert.ok(await regions.last().locator('img:not([src])').count());
    for (const region of await regions.all()) {
      await region.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await region.locator('img:not([src])').first().waitFor({ state: 'detached' });
      await region.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    }
    await page.locator('#home-scroll').evaluate(el => el.scrollTop = 0);
  };
  const habitat = async expected => {
    const scene = page.locator('#sheet-fib[open] .fs-stage .world');
    assert.equal(await scene.count(), 1);
    assert.equal(await scene.getAttribute('data-region'), expected);
    assert.equal(await scene.evaluate(el => el.classList.contains('wide')), false);
    assert.equal(await page.locator('.fs-stage .fs-landscape').count(), 0);
    assert.ok(await scene.locator('.vista img').isVisible(), expected);
    await scene.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    assert.ok(await scene.evaluate(el => el.clientHeight > 100 && el.clientWidth > 200), expected);
    if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      assert.equal(await scene.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    }
  };
  const shot = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ animations: 'disabled', path: '/tmp/friends-' + name + '.png' });
  };
  const fits = async (selector) =>
    assert.ok(await page.locator(selector).evaluate((el) => el.scrollWidth <= el.clientWidth), selector);
  // Only test the friends UI motion, leaving shared button feedback and backdrop fades alone.
  const still = async (selector) => {
    const running = await page.locator(selector).evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => a.animationName).filter((name) => /^(friend|fs-|sheet-up)/.test(name)),
    );
    assert.deepEqual(running, [], selector);
  };
  const slots = page.locator('.camp [data-fib]');
  const checkCamp = async () => {
    const buttons = await page.locator('.camp button').evaluateAll(nodes => nodes.map(button => {
      const {x, y, width, height} = button.getBoundingClientRect();
      const hit = document.elementFromPoint(x + width / 2, y + height / 2);
      return { slot: button.dataset.slot, width, height, reachable: hit?.closest('button') === button };
    }));
    const lead = buttons.find(b => b.slot === '0');
    for (const button of buttons) {
      assert.ok(button.reachable, 'A neighboring friend intercepted slot ' + button.slot);
      assert.ok(button.width >= 44 && button.height >= 44);
      if (button !== lead) assert.ok(lead.width > button.width);
    }
  };
  const session = await context.newCDPSession(page);
  const point = async (item) => {
    const rect = await item.boundingBox();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  };
  const drag = async (from, to, cancel = false) => {
    const touch = (type, pt) => session.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
    await touch('touchStart', from);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', { x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 });
    }
    await touch(cancel ? 'touchCancel' : 'touchEnd');
    await page.waitForSelector('.moving-friend', { state: 'detached' });
    await page.locator('.camp').evaluate(el => Promise.all(
      [...el.children].flatMap(b => b.getAnimations().filter(a => a.effect.getTiming().iterations === 1).map(a => a.finished))));
    assert.equal(await page.locator('dialog[open], #album:visible').count(), 0);
  };
  const guest = page.locator('.camp .wild');
  assert.equal(await slots.count(), 0);
  const chest = page.locator('.camp #prize');
  await checkCamp();
  await drag(await point(chest), await point(guest));
  assert.equal(await chest.getAttribute('data-slot'), '0');
  await chest.tap();
  await page.waitForSelector('#sheet-home .daily-chests');
  await click('#sheet-home .sheet-done');
  assert.equal(await guest.getAttribute('data-slot'), '1');
  await guest.tap();
  await page.waitForSelector('#album');
  assert.equal(await page.locator('.region').count(), 8);
  assert.deepEqual(await page.locator('.region').evaluateAll(rows =>
    rows.map(row => row.querySelectorAll('.locals .unknown').length)), Array(8).fill(7));
  assert.equal(await page.getAttribute('.region', 'data-region'), await page.getAttribute('.meadow .world', 'data-region'));
  assert.deepEqual((await page.locator('.region header span').allInnerTexts()).slice(0, 2), ['Danes', 'Jutri']);
  assert.equal(await page.locator('#album .world, #album .local').count(), 0);
  await checkRegions();
  await click('[data-panel=today]');

  // Copies can be merged in the album, but share one spot in the meadow.
  const fibs = [], dex = {};
  for (const k of ['quaddy@1', 'g_8@1', 'hippy@1', 'hippy@1']) {
    const at = Date.now() - (5 - fibs.length) * 86400000;
    fibs.push({ k, at });
    dex[k] ??= at;
    await page.setViewportSize({ width: 390, height: 600 });
    await page.evaluate((profile) => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      localStorage.setItem('limber.profile', JSON.stringify(profile));
      window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key: 'limber.profile' }));
    }, { fibs, dex, catches: [...fibs].reverse() });
    const expected = [...new Set(fibs.map(f => f.k).reverse())];
    await page.waitForFunction(count => document.querySelectorAll('.camp [data-fib]').length === count, expected.length);
    assert.deepEqual(await keys('.camp [data-fib]'), expected);
    await checkCamp();
    for (const slot of await slots.all()) assert.ok(await slot.isVisible());
    await shot(fibs.length);
  }
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await fits('.camp');
  await click('#btn-album');
  assert.deepEqual(await keys('.locals .local'), ['quaddy@1', 'hippy@1']);
  assert.equal(await page.innerText('.local i'), '×2');
  assert.equal(await page.innerText('.region[data-region=glade] header b'), '2 / 7');
  await filter('all');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1', 'g_8@1', 'quaddy@1']);
  const latest = page.locator('.friends-tile').first();
  assert.equal(await latest.evaluate(el => getComputedStyle(el).boxShadow), 'none');
  await page.locator('[data-friends-filter=pairs]').focus();
  await page.keyboard.press('Tab');
  assert.ok(await latest.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
  const portrait = await page.locator('[data-fib="g_8@1"].friends-tile img[src]').getAttribute('src');
  assert.equal(await page.locator('.region').count(), 0);
  await filter('wild');
  const wild = page.locator('.friends-tile img.critter[src]');
  await wild.evaluate(img => img.decode());
  assert.equal(await wild.getAttribute('src'), portrait, 'filtering reuses the same portrait');
  assert.deepEqual(await keys('button.friends-tile'), ['g_8@1']);
  await filter('pairs');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1']);
  await click('[data-panel=today]');
  await click('[data-goal=before]');
  await click('#btn-album');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1']);
  assert.ok(await page.isVisible('#btn-album[aria-current=page]'));
  assert.equal(await page.locator('#catalog:visible, #progress-card:visible, dialog[open]').count(), 0);
  await click('[data-panel=today]');
  assert.ok(await page.isVisible('#hits [data-open="runner-warmup"]:not(.widePick)'));
  await click('#btn-album');
  await click('button.friends-tile');
  await fits('#sheet-fib');
  await still('#sheet-fib');
  // The other tab spends a copy, then restores the pair while this sheet stays open.
  const other = await page.context().newPage();
  await other.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<title>Other tab</title>' }));
  await other.goto(new URL('/other', page.url()).href);
  const original = await stored('limber.profile');
  const save = profile => other.evaluate(p => localStorage.setItem('limber.profile', JSON.stringify(p)), profile);
  const single = structuredClone(original);
  single.fibs.splice(single.fibs.findIndex(f => f.k === 'hippy@1'), 1);
  await save(single);
  await page.waitForSelector('#fs-merge', { state: 'detached' });
  assert.ok(await page.isVisible('#sheet-fib'));
  await save(original);
  await page.waitForSelector('#fs-merge');
  await other.close();
  // A second finger can start a merge while the first still holds the friend.
  const actor = page.locator('#sheet-fib .fs-critter');
  const hand = await point(actor);
  await page.mouse.move(hand.x, hand.y);
  await page.mouse.down();
  await page.mouse.move(hand.x + 70, hand.y);
  assert.ok(await actor.evaluate(a => a.classList.contains('held')));
  await page.locator('#fs-merge').evaluate(button => button.click());
  await page.mouse.up();
  assert.ok(await actor.evaluate(a => !a.classList.contains('held') && !a.style.transform));
  await page.locator('#merge-fx .pair-pull').press('Enter');
  await click('#merge-fx .can-close .e-next');
  await page.waitForSelector('.fs-forms [data-fib="hippy@2"][aria-pressed=true]');
  await habitat('glade');
  assert.ok((await actor.getAttribute('aria-label')).includes(await page.innerText('.fs-name')));
  const story = await page.innerText('.fs-blurb');
  const wakeHint = page.locator('.fs-wake-hint');
  assert.equal(await wakeHint.textContent(), '');
  await actor.tap();
  assert.equal(await actor.locator('.nap-right').evaluate(el => getComputedStyle(el).overflow), 'visible',
    'Turning on the leaf must leave room for wide wings and tails');
  assert.match(await wakeHint.innerText(), /Ti vadiš, jaz smrčim…/);
  await actor.tap();
  assert.match(await wakeHint.innerText(), /Tudi umirjanje šteje!/);
  const habitatBox = await page.locator('.fs-stage').boundingBox();
  const bubble = await wakeHint.boundingBox();
  assert.ok(bubble.y >= habitatBox.y && bubble.y + bubble.height < (await actor.locator('.nap-mouth').boundingBox()).y);
  assert.equal(await actor.locator('.nap-dreams').isVisible(), false);
  assert.equal(await page.innerText('.fs-blurb'), story);
  assert.equal(await actor.evaluate(a => a.getAnimations().length), 0);
  await wakeHint.tap();
  assert.equal(await actor.locator('.nap-dreams').isVisible(), true);
  assert.ok(await page.isVisible('#sheet-fib'));
  assert.equal(await wakeHint.textContent(), '');
  await actor.tap();
  assert.match(await wakeHint.innerText(), /Hop, na drugi bok!/);
  await page.locator('#sheet-fib .sheet-handle').tap();
  assert.equal(await wakeHint.textContent(), '');
  await actor.tap();
  const merged = await stored('limber.profile');
  assert.deepEqual(merged.catches, [...fibs].reverse());
  assert.deepEqual(merged.fibs.map((f) => f.k), ['quaddy@1', 'g_8@1', 'hippy@2']);
  await click('.fs-forms [data-fib="hippy@1"]');
  assert.equal(await wakeHint.textContent(), '');
  assert.match(await page.innerText('.fs-owned'), /0/);
  assert.ok(await page.isVisible('.fs-status'));
  assert.equal(await page.locator('#fs-merge').count(), 0);
  await shot('profile');
  await click('#fib-close');
  assert.deepEqual(await keys('button.friends-tile'), []);
  await filter('all');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@2', 'g_8@1', 'quaddy@1']);
  await click('[data-panel=today]');
  await click('[data-act=back]');
  assert.deepEqual(await keys('.camp [data-fib]'), ['hippy@2', 'g_8@1', 'quaddy@1']);
  await slots.first().tap();
  await page.waitForSelector('.fs-forms [data-fib="hippy@2"][aria-pressed=true]');
  await click('#fib-close');

  // Saves without a catch log still have all owned forms available.
  await seed({ fibs: merged.fibs, dex: merged.dex });
  assert.equal(await slots.count(), 3);
  await seed({ fibs: [merged.fibs.at(-1)], dex: { 'hippy@1': 1, 'hippy@2': 1 } });
  assert.deepEqual(await keys('.camp [data-fib]'), ['hippy@2']);

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' });
    await seed({ fibs: [...merged.fibs, { k: 'lumi@1', at: 1 }, { k: 'octi@1', at: 2 }] });
    await page.evaluate(() => {
      const detail = { id: 'slow', habitat: document.querySelector('.meadow').dataset.place, total: 300, active: 300, skips: 0, natural: true };
      document.dispatchEvent(new CustomEvent('practice-complete', { detail }));
      return detail.saving;
    });
    assert.deepEqual(await keys('.camp [data-fib]'), ['octi@1', 'lumi@1', 'hippy@2', 'g_8@1']);
    const [octi, lumi] = await slots.all();
    await checkCamp();
    // Both outer spots are behind the lead, at different heights.
    const far = slots.nth(3);
    await drag(await point(octi), await point(far));
    assert.equal(await octi.getAttribute('data-slot'), '3');
    await checkCamp();
    await drag(await point(far), await point(octi));
    assert.equal(await octi.getAttribute('data-slot'), '0');
    await lumi.hover();
    assert.equal(await lumi.evaluate(b => getComputedStyle(b, '::after').content), 'none');
    assert.equal(await lumi.getAttribute('aria-label'), 'Lumi');
    const a = await point(lumi), b = await point(octi);
    await drag(a, b);
    assert.equal(await lumi.getAttribute('data-slot'), '0');
    assert.equal(await octi.getAttribute('data-slot'), '1');
    await drag(b, a, true);
    assert.equal(await lumi.getAttribute('data-slot'), '0');
    await drag(await point(chest), await point(octi));
    assert.equal(await chest.getAttribute('data-slot'), '1');
    assert.equal(await octi.getAttribute('data-slot'), '4');
    await drag(await point(chest), await point(lumi), true);
    // The full count, including the part over a neighboring friend, opens Rewards.
    for (const slot of ['1', '3']) {
      if (slot === '3') {
        await drag(await point(chest), await point(far));
        await click('#btn-album');
        await click('[data-panel=today]');
      }
      assert.equal(await chest.getAttribute('data-slot'), slot);
      const badge = chest.locator('.bank-count');
      const { width, height } = await badge.boundingBox();
      await badge.tap({ position: { x: width - 3, y: height / 2 } });
      await page.waitForSelector('#sheet-home .daily-chests [data-saved="0"]');
      assert.equal(await page.locator('#sheet-home .daily-chests [data-saved]').count(), 1);
      await click('#sheet-home .sheet-done');
    }
    await lumi.tap();
    await page.waitForSelector('#sheet-fib[open]');
    await habitat('reef');
    await click('#fib-close');
    assert.equal(await lumi.getAttribute('data-slot'), '0');
  }

  // The world follows the species, even for an evolved wild Fibbie viewed
  // on a different region's day. Old discoveries need no remaining copies.
  const homes = { hippy: 'glade', calfy: 'alps', sprinty: 'savanna', prancy: 'snow',
    w_1: 'reef', w_6: 'jungle', g_12p7: 'moon', iskra: 'cave' };
  const families = Object.keys(homes).map(sp => ({ k: sp + '@2', at: 1 }));
  await seed({ fibs: families, dex: { 'iskra@1': 1, 'iskra@3': 1, 'iskra@4': 1, 'g_12p7@1': 1, 'g_12p7@3': 2, 'g_12p7@4': 3 } });
  const today = await page.getAttribute('.meadow .world', 'data-region');
  await click('#btn-album');
  await filter('all');
  for (const [sp, region] of Object.entries(homes)) {
    await click('button.friends-tile[data-fib="' + sp + '@2"]');
    await habitat(region);
    await shot('habitat-' + region);
    if (region === 'cave') assert.equal(await page.innerText('.fs-mineral'), 'Kamena strela');
    if (region === 'moon' || region === 'cave') {
      if (region === 'moon') assert.match(await page.innerText('.fs-name'), /Piraly/);
      const world = await page.locator('.fs-stage .world').elementHandle();
      for (const stage of [1, 3, 4, 2]) {
        await click('.fs-forms [data-fib="' + sp + '@' + stage + '"]');
        assert.ok(await world.evaluate(el => el.isConnected), 'switching forms must reuse the scenery');
        await habitat(region);
      }
      await world.dispose();
    }
    await click('#fib-close');
    await page.waitForSelector('.fs-stage .world', { state: 'detached' });
    assert.equal(await page.getAttribute('.meadow .world', 'data-region'), today);
  }

  await seed({ fibs: [{ k: 'svilka@4', at: 1 }, { k: 'svilka@1', at: 2 }], catches: [{ k: 'svilka@1', at: 2 }] });
  await click('#btn-album');
  assert.deepEqual(await keys('.local'), ['svilka@1']);
  await click('.local');
  await habitat('moon');
  await click('#fib-close');

  // A device clock reset to the Unix epoch starts on the previous workout day.
  // Keep the goals available and advance album and meadow together at 02:00.
  await page.clock.setFixedTime(new Date(1970, 0, 1, 1, 59));
  await seed({});
  assert.equal(await page.locator('.places [data-goal]').count(), 6);
  await click('#btn-album');
  const tomorrow = await page.locator('.region').nth(1).getAttribute('data-region');
  await page.clock.setFixedTime(new Date(1970, 0, 1, 2, 1));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await page.getAttribute('.region', 'data-region'), tomorrow);
  assert.equal(await page.getAttribute('.meadow .world', 'data-region'), tomorrow);
  await page.clock.setFixedTime(new Date(2026, 11, 1, 2, 1));

  // The next album visit reveals a returnee even when it is a duplicate
  // and the user previously left a different filter selected.
  for (const [escaped, panel] of [['g_8', 'wild'], ['svilka', 'original']]) {
    const k = escaped + '@1';
    await seed({ escaped, fibs: [{ k, at: 1 }] });
    await click('#btn-album');
    await filter('pairs');
    await click('[data-panel=today]');
    await click('[data-goal=before]');
    await click('#hits [data-open="runner-warmup"]:not(.widePick)');
    await page.waitForSelector('#view-detail.active #dt-start');
    await page.press('#dt-start', 'Enter');
    await finishWorkout(page);
    await click('#rw-skip');
    await page.waitForSelector('.reward.done');
    await click('#rw-home');
    await page.waitForSelector('#view-home.active .camp');
    await click('#btn-album');
    assert.equal(await page.getAttribute('[data-friends-filter][aria-pressed=true]', 'data-friends-filter'), panel);
    assert.deepEqual(await keys('#album .caught'), [k]);
    await filter('all');
    await click('[data-panel=today]');
    await click('#btn-album');
    assert.equal(await page.locator('#album .caught').count(), 0);
  }

  const collection = Object.fromEntries(await page.evaluate(async () => (await import('./js/fibbies.js')).FIBBIES.map(f => [f.id + '@4', 1])));
  for (const lang of ['sl', 'de', 'es', 'fr', 'it', 'pt', 'en']) {
    await seed({ ...merged, dex: { ...merged.dex, ...collection } }, lang);
    await fits('html');
    await fits('.camp');
    await shot(lang);
    await still('.camp');
    await click('#btn-album');
    await fits('#album');
    assert.deepEqual(await page.locator('.region').evaluateAll(rows =>
      rows.map(row => row.querySelectorAll('.local').length)), Array(8).fill(7));
    assert.equal(new Set(await page.locator('.region header span').allTextContents()).size, 8);
    await checkRegions();
    assert.ok(await page.locator('.region').evaluateAll(rows => rows.every(el => el.scrollWidth <= el.clientWidth)));
    await still('#album');
    await shot(lang + '-album');
    assert.equal(await page.locator('[data-friends-tab], .friends-entry').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log('Passed: camp drag, cancellation, tap, filters, profile, merge, eight album habitats, legacy saves, reduced motion and seven narrow locales');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
