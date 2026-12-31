// Direct links, translated settings, the 02:00 boundary and narrow mascot greetings.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({
    locale: 'sl', viewport: { width: 320, height: 640 }, serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const origin = 'http://localhost';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    if (!localStorage.getItem('limber.settings')) localStorage.setItem('limber.settings', '{"scale":0.8}');
  });
  const click = selector => page.locator(selector).click();
  const habitat = selector => page.getAttribute(selector, 'data-zen');
  const selectLanguage = async lang => {
    await click('#lang-open');
    await click('#set-lang [data-v="' + lang + '"]');
  };
  await page.clock.install({ time: new Date(2026, 11, 26, 1, 59) });
  await page.goto(origin + '/#/r/top5-evening');
  // A legacy Short default cannot override the Standard starting point.
  const options = () => page.locator('.lengths b').allTextContents();
  await page.waitForSelector('#dt-start');
  assert.deepEqual(await options(), ['6:09', '7:31', '8:53']);
  assert.equal(await page.innerText('#dt-time'), '6:09');
  // The sticky launch bar must let the list show through beside the mascot.
  const row = page.locator('.move-row').first();
  const point = await row.evaluate(el => {
    const bar = document.querySelector('.start-bar');
    const style = getComputedStyle(bar);
    const y = bar.getBoundingClientRect().top + 18;
    const rect = el.getBoundingClientRect();
    window.scrollBy(0, rect.top + rect.height / 2 - y);
    const x = rect.right - 32;
    return { x, y, through: el.contains(document.elementFromPoint(x, y)),
      clear: style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none' && style.boxShadow === 'none' };
  });
  assert.ok(point.clear && point.through, JSON.stringify(point));
  await page.mouse.click(point.x, point.y);
  await page.waitForSelector('#sheet-move[open]');
  await click('#move-preview-close');
  await page.evaluate(() => window.scrollTo(0, 0));
  // No home screen has been initialized yet.
  await click('.lengths [data-v="1.25"]');
  await click('#dt-settings');
  assert.equal(await page.locator('#sheet-settings #set-scale').count(), 0);
  assert.match(await page.innerText('#app-version'), /^Različica /);
  await selectLanguage('fr');
  assert.match(await page.innerText('#app-version'), /^Version /);
  await click('#set-close');
  await page.waitForSelector('.lengths [data-v="1.25"][aria-pressed=true]');
  assert.equal(await page.innerText('#dt-time'), '7:31');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('limber.settings')).scale), undefined);
  await page.waitForSelector('#dt-settings:focus');
  assert.deepEqual(errors, []);
  await click('.lengths [data-v=flex]');
  await page.check('#zen-check');
  const initial = await habitat('.detail-hero');
  await click('.move-row >> nth=0');
  assert.equal(await habitat('#move-preview-fig'), initial);
  await page.clock.fastForward(65000);
  const today = await habitat('.detail-hero');
  assert.notEqual(today, initial);
  assert.equal(await habitat('#move-preview-fig'), today);
  assert.equal(await page.getAttribute('.detail-hero .world', 'data-region'), today);
  await click('#move-preview-close');
  // The new day must update the scene while preserving pointer capture.
  const box = await page.locator('#dt-start').boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 15);
  await page.waitForSelector('#dt-start[data-step]');
  await page.clock.setFixedTime(new Date(2026, 11, 27, 2, 1));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const resumed = await habitat('.detail-hero');
  assert.notEqual(resumed, today);
  assert.equal(await page.getAttribute('.detail-hero .world', 'data-region'), resumed);
  assert.ok(await page.isVisible('#dt-start.dragging[data-step]'));
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.mouse.up();
  assert.equal(await page.locator('#dt-start.dragging, #dt-start[data-step], .launch-flight, #zoom').count(), 0);
  assert.ok(await page.isVisible('#view-detail.active'));
  assert.equal(await page.getAttribute('.lengths [aria-pressed=true]', 'data-v'), 'flex');
  assert.equal(await page.innerText('#dt-time'), '8:53');
  assert.ok(await page.isChecked('#zen-check'));
  await page.evaluate(async () => {
    const { voiceGuide } = await import('/js/audio.js');
    window.prompts = [];
    voiceGuide.say = text => window.prompts.push(text);
  });
  await page.press('#dt-start', 'Enter');
  await page.waitForSelector('#view-player.active');
  assert.equal(await habitat('#player'), resumed);
  assert.equal(await page.getAttribute('#pl-stage .world.wide', 'data-region'), resumed);
  const firstMove = await page.innerText('#pl-name');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.innerText('#pl-name'), firstMove);
  assert.deepEqual(await page.evaluate(() => window.prompts), []);
  // Background the app during the zoom. No camera frame or flight should
  // continue on return, and the exercise clock should stay paused.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.locator('#view-detail[inert], #zoom, .launch-flight').count(), 0);
  assert.ok(await page.isVisible('#player.paused'));
  await click('#pl-play');
  assert.equal(await page.evaluate(() => window.prompts.length), 1, 'resume announces first prep');
  await click('#pl-play');
  await click('#pl-play');
  assert.equal(await page.evaluate(() => window.prompts.length), 1, 'later resumes stay quiet');

  for (const [lang, colorScheme] of [['de', 'light'], ['pt', 'dark'], ['sl', 'dark'], ['en', 'light'], ['it', 'dark'], ['fr', 'light'], ['es', 'dark']]) {
    await page.emulateMedia({ colorScheme });
    await page.evaluate(lang => {
      localStorage.removeItem('fibbies.pal-met');
      localStorage.setItem('limber.settings', JSON.stringify({ lang, voice: false }));
    }, lang);
    await page.goto(origin + '/');
    await page.waitForSelector('.tabs .pal svg');
    assert.equal(await page.locator('.home-head strong, .meadow .pal, .meadow .pal-note').count(), 0);
    await page.evaluate(() => document.fonts.ready);
    await click('.pal');
    await page.waitForSelector('.pal-note.show');
    await page.evaluate(() => Promise.all(document.querySelector('.pal-note').getAnimations().map(a => a.finished)));
    const fits = await page.evaluate(() => {
      const nav = document.querySelector('.tabs').getBoundingClientRect();
      const tab = document.querySelector('.pal').getBoundingClientRect();
      const center = tab.left + tab.width / 2;
      const bubble = document.querySelector('.pal-note').getBoundingClientRect();
      return bubble.top >= 0 && bubble.bottom <= nav.top &&
        bubble.left >= 0 && bubble.right <= innerWidth && bubble.left < center && center < bubble.right;
    });
    assert.ok(fits, lang + ' introduction was clipped');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'pal-' + lang + '.png') });
  }
  // An old Max preference still opens on Standard. Longer Tabata sessions add complete blocks.
  await page.clock.setFixedTime(new Date(2026, 11, 26, 1, 59));
  await page.goto(origin + '/?mindfulness');
  await click('[data-goal=breath]');
  await page.locator('#hits [data-breath=box]').first().click();
  await click('#breathe [data-length="2"]');
  const scene = () => habitat('#breathe .br-card');
  const before = await scene();
  async function nextDay(day) {
    await page.clock.setFixedTime(new Date(2026, 11, day, 2, 1));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  }
  await nextDay(26);
  const atStart = await scene();
  assert.notEqual(atStart, before);
  assert.match(await page.innerText('#breathe .br-go'), /3:12$/);
  await click('#breathe .br-go');
  await nextDay(27);
  assert.equal(await scene(), atStart);
  await click('#breathe .br-skip');
  await click('#breathe .br-skip');
  assert.notEqual(await scene(), atStart);
  assert.match(await page.innerText('#breathe .br-go'), /3:12$/);

  // Return to a jungle day in Normal mode. Water and unsolicited greetings
  // must stay quiet until the user interacts with Home again.
  await page.clock.setFixedTime(new Date(2026, 11, 30, 12));
  await page.goto(origin + '/?quiet');
  await click('[data-goal=breath]');
  await page.locator('#hits [data-breath=box]').first().click();
  await click('#breathe .br-go');
  await page.clock.fastForward(65000);
  await page.waitForSelector('#breathe .open-saved');
  await click('#breathe .br-go');
  await page.waitForSelector('.quiet-return #prize');
  const rings = page.locator('.meadow .life :is(.rings, .splash, .cave-ring)');
  assert.ok(await rings.count());
  assert.ok(await rings.evaluateAll(nodes => nodes.every(el => getComputedStyle(el).opacity === '0')));
  await page.clock.fastForward(80000);
  assert.equal(await page.locator('.pal-note.show, .pal :is(.pal-blink,.pal-stretch,.pal-smile)').count(), 0);
  await click('#prize');
  assert.equal(await page.locator('#app.quiet-return').count(), 0);

  await page.evaluate(() => localStorage.setItem('limber.settings', '{"scale":"flex","voice":false}'));
  await page.goto(origin + '/?legacy#/r/hiit-tabata');
  await page.waitForSelector('#dt-start');
  assert.deepEqual(await options(), ['24:43', '29:33', '34:23']);
  assert.equal(await page.innerText('#dt-time'), '24:43');
  await click('.lengths [data-v="1.25"]');
  assert.equal(await page.innerText('#dt-time'), '29:33');
  assert.equal(await page.locator('.mr-rounds').count(), 5);
  await click('.lengths [data-v=flex]');
  assert.equal(await page.innerText('#dt-time'), '34:23');
  assert.equal(await page.locator('.mr-rounds').count(), 6);
  await click('.lengths [data-v="1"]');
  assert.equal(await page.locator('.mr-rounds').count(), 4);

  // Keep the valid voice preference and rescue the original before repairing other fields.
  const damaged = '{"lang":"unknown","voice":false,"scale":999}';
  await page.evaluate(raw => localStorage.setItem('limber.settings', raw), damaged);
  await page.goto(origin + '/?damaged#/r/top5-evening');
  await page.waitForSelector('#dt-settings');
  assert.equal(await page.locator('.lengths [aria-pressed=true]').count(), 1);
  assert.equal(await page.getAttribute('.lengths [aria-pressed=true]', 'data-v'), '1');
  await click('#dt-settings');
  assert.equal(await page.isChecked('#set-voice'), false);
  assert.equal(await page.getAttribute('#lang-current', 'lang'), 'sl');
  await click('#set-calm');
  assert.equal(await page.evaluate(() => localStorage.getItem('fibbies.rescue.limber.settings')), damaged);

  // Follow the device until a theme is explicitly chosen. Check the first
  // paint before the module runs, including with the opposite device palette.
  await page.emulateMedia({ colorScheme: 'dark' });
  const palette = scheme => page.waitForFunction(expected =>
    getComputedStyle(document.documentElement).colorScheme === expected, scheme);
  await palette('dark');
  assert.ok(await page.isChecked('#set-theme [value=system]'));
  await page.press('#set-theme [value=system]', 'ArrowRight');
  await palette('light');
  assert.ok(await page.isChecked('#set-theme [value=light]'));
  assert.ok(await page.isChecked('#set-calm'));
  const pending = page.waitForRequest('**/js/app.js');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/js/app.js', async route => { await gate; await route.fallback(); }, { times: 1 });
  const restart = page.reload();
  await pending;
  try { assert.equal(await page.getAttribute('html', 'data-theme'), 'light'); }
  finally { release(); }
  await restart;
  await page.waitForSelector('#sheet-settings');
  assert.ok(await page.isChecked('#set-theme [value=light]'));
  await page.emulateMedia({ colorScheme: 'light' });
  await click('#set-theme [value=dark]');
  await palette('dark');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.emulateMedia({ colorScheme: 'light' });
  assert.equal(await page.getAttribute('html', 'data-theme'), 'dark');
  await click('#set-theme [value=system]');
  await palette('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await palette('dark');
  assert.ok(await page.isChecked('#set-theme [value=system]'));
  if (browser.browserType() === chromium) {
    await page.emulateMedia({ forcedColors: 'active' });
    await click('#set-theme [value=dark]');
    await page.locator('#set-theme [value=dark]').blur();
    const marked = await page.locator('#set-theme label > span').evaluateAll(options =>
      options.map(el => getComputedStyle(el, '::after').borderTopStyle === 'solid'));
    assert.deepEqual(marked, [false, false, true]);
  }
  assert.deepEqual(errors, []);
  console.log('Passed direct-link settings, themes, recovery, translation, day rollover, resume, launch and narrow greetings');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
