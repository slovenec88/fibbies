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
  await page.goto(origin);
  await click('#dlg-safety-ok');
  const seed = async (profile, lang = 'sl') => {
    await page.evaluate(({ profile, lang }) => {
      localStorage.setItem('limber.profile', JSON.stringify(profile));
      localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false, scale: 1.25 }));
    }, { profile, lang });
    await page.reload();
    await page.waitForSelector('#btn-album');
  };
  const keys = (selector) => page.locator(selector).evaluateAll((buttons) => buttons.map((b) => b.dataset.fib));
  const filter = (name) => click('[data-friends-filter="' + name + '"]');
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
  const slots = page.locator('.friend-slot');
  assert.ok(await page.isVisible('.col-empty'));
  assert.equal(await slots.count(), 0);
  await click('#btn-album');
  assert.equal(await page.locator('button.friends-tile').count(), 0);
  await click('#album-close');

  // A new profile grows a visible stack of catches, including duplicate copies.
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
    await page.waitForSelector('.new-catch.waiting');
    await page.locator('.friends-feature').scrollIntoViewIfNeeded();
    await page.waitForSelector('.new-catch:not(.waiting)');
    const arrivals = await page.locator('.cast').evaluate(async el => {
      const animations = el.getAnimations({ subtree: true }).filter(a => a.animationName === 'friend-arrive');
      await Promise.all(animations.map(a => a.finished));
      return animations.length;
    });
    assert.equal(arrivals, fibs.length);
    assert.deepEqual(await keys('.friends-feature'), [k]);
    assert.equal(await slots.count(), fibs.length);
    for (const slot of await slots.all()) assert.ok(await slot.isVisible());
    await page.locator('.friends-feature').scrollIntoViewIfNeeded();
    await shot(fibs.length);
  }
  assert.ok((await page.innerText('.friends-copy')).includes('Hippy'));
  assert.ok(await page.isVisible('.friends-feature.can-merge'));
  assert.ok(await page.locator('.cast').evaluate((el) => el.getAnimations({ subtree: true }).length > 0));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  await fits('#collection');
  await click('#btn-album');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1', 'g_8@1', 'quaddy@1']);
  await filter('original');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1', 'quaddy@1']);
  assert.ok(await page.isVisible('.friends-tile.locked'));
  await filter('wild');
  assert.deepEqual(await keys('button.friends-tile'), ['g_8@1']);
  await filter('pairs');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@1']);
  await click('button.friends-tile');
  await fits('#sheet-fib');
  await still('#sheet-fib');
  await click('#fs-merge');
  await page.locator('#merge-fx .pair-pull').press('Enter');
  await click('#merge-fx .can-close .e-next');
  await page.waitForSelector('.fs-forms [data-fib="hippy@2"][aria-pressed=true]');
  const merged = await stored('limber.profile');
  assert.deepEqual(merged.catches, [...fibs].reverse());
  assert.deepEqual(merged.fibs.map((f) => f.k), ['quaddy@1', 'g_8@1', 'hippy@2']);
  await click('.fs-forms [data-fib="hippy@1"]');
  assert.match(await page.innerText('.fs-owned'), /0/);
  assert.ok(await page.isVisible('.fs-status'));
  assert.equal(await page.locator('#fs-merge').count(), 0);
  await shot('profile');
  await click('#fib-close');
  assert.deepEqual(await keys('button.friends-tile'), []);
  await filter('all');
  assert.deepEqual(await keys('button.friends-tile'), ['hippy@2', 'g_8@1', 'quaddy@1']);
  await click('#album-close');
  assert.equal(await slots.count(), 4);
  assert.deepEqual(await keys('.friends-feature'), ['hippy@1']);
  assert.equal(await page.locator('.friends-feature.can-merge').count(), 0);
  await click('.friends-feature');
  assert.match(await page.innerText('.fs-owned'), /0/);
  await click('#fib-close');

  // A save without catch history must not treat a newer evolution as a chest drop.
  await seed({ fibs: merged.fibs, dex: merged.dex });
  assert.deepEqual(await keys('.friends-feature'), ['g_8@1']);
  assert.equal(await slots.count(), 2);
  await seed({ fibs: [merged.fibs.at(-1)], dex: { 'hippy@1': 1, 'hippy@2': 1 } });
  assert.deepEqual(await keys('.friends-feature'), ['hippy@2']);
  assert.doesNotMatch(await page.innerText('.friends-copy'), /1970/);

  for (const lang of ['sl', 'de', 'es', 'fr', 'it', 'pt', 'en']) {
    await seed(merged, lang);
    await fits('html');
    await fits('#collection');
    await page.locator('.friends-feature').scrollIntoViewIfNeeded();
    await shot(lang);
    await still('#collection');
    await click('#btn-album');
    await fits('#sheet-album');
    await still('#sheet-album');
    await shot(lang + '-album');
    assert.equal(await page.locator('[data-friends-tab], .friends-entry').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log('Passed: 0–4 catches, profile, merge, album, legacy saves, reduced motion and seven narrow locales');
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
