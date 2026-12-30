// Exercise browser history and the native Capacitor callback against the same screens.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser, native) {
  const page = await browser.newPage({
    locale: native ? 'de' : 'sl', viewport: { width: 360, height: 720 },
    hasTouch: true, serviceWorkers: 'block', colorScheme: native ? 'dark' : 'light',
    reducedMotion: native ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('http://localhost/**', route => {
    const file = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(__dirname, '..', file === '/' ? 'index.html' : file) });
  });
  await page.addInitScript(native => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false}');
    window.exits = 0;
    if (native) window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { App: {
        addListener(name, fn) { window[name] = fn; },
        exitApp() { window.exits++; },
      } },
    };
  }, native);
  const click = selector => page.locator(selector).first().click();
  const back = async selector => {
    if (native) await page.evaluate(() => window.backButton());
    else await page.goBack();
    await page.waitForSelector(selector);
    assert.equal(await page.evaluate(() => window.exits), 0);
  };
  const today = '[data-panel=today][aria-current]';
  await page.goto('http://localhost/');
  await click('[data-goal=hips]');
  await page.selectOption('#finder select', '5');
  await click('[data-act=search]');
  await page.fill('#finder input', 'hips');
  await click('#btn-settings');
  await click('#lang-open');
  await back('#sheet-settings:visible');
  assert.ok(await page.isHidden('#lang-sheet'));
  await back('#finder input');
  assert.equal(await page.inputValue('#finder input'), 'hips');
  await back('#finder select');
  assert.equal(await page.inputValue('#finder select'), '5');
  await click('#hits [data-open]');
  await click('.move-row');
  await back('#dt-start');
  assert.ok(await page.isHidden('#sheet-move'));
  await click('#dt-settings');
  await back('#view-detail.active:not([inert]) #dt-start');
  await page.waitForSelector('#sheet-settings', { state: 'hidden' });
  await back('#finder select');
  await back('[data-goal=hips]');
  await click('[data-goal=breath]');
  await click('[data-breath=box]');
  await click('.br-go');
  await back('#catalog');
  assert.ok(await page.isHidden('#breathe'));
  await back('[data-goal=breath]');
  assert.equal(await page.evaluate(() => history.state.d || 0), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('limber.history')), null);
  // Stop the practice clock exactly at half. Browser Back, the native Back
  // callback and the on-screen Close must all save the same single chest.
  for (const [id, seconds] of [['box', 32], ['shake', 190]]) {
    await click('[data-goal=breath]');
    await click('#hits [data-breath=' + id + ']');
    await page.evaluate(seconds => {
      const raf = window.requestAnimationFrame;
      let tick;
      window.requestAnimationFrame = fn => fn.name === 'tick' ? (tick = fn, 0) : raf(fn);
      performance.now = () => 0;
      try {
        document.querySelector('.br-go').click();
        tick(seconds * 1000);
        if (seconds === 32) document.querySelector('.br-go').click();
      } finally {
        window.requestAnimationFrame = raf;
        delete performance.now;
      }
    }, seconds);
    if (id === 'box') await back('#hits');
    else await click('.br-x');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose && history.state.d === 1);
    await back('#mine #past');
    await click('#past');
    const row = '#sheet-home .mine-link[data-breath=' + id + ']';
    assert.ok((await page.innerText(row)).endsWith(id === 'box' ? '0:32' : '3:10'));
    await click(row);
    await page.waitForSelector('#breathe[data-state=setup][open]');
    await back('#mine #past');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
    const count = id === 'box' ? 1 : 2;
    assert.deepEqual(await page.evaluate(() => [
      JSON.parse(localStorage['limber.history']).length,
      JSON.parse(localStorage['limber.profile']).pendingChests.length,
    ]), [count, count]);
  }
  await page.locator('#home-scroll').evaluate(el => el.scrollTop = 0);
  await click('#btn-album');
  await back(today);
  await click('[data-goal=all]');
  await page.locator('#home-scroll').evaluate(el => el.scrollTop = 1600);
  await click('#btn-album');
  await back('.place');
  assert.equal(await page.locator('#home-scroll').evaluate(el => el.scrollTop), 0);
  await click('#flex-card');
  await click('.fo[data-v="2"]');
  await click('#flex-next');
  await back('.fo[aria-checked=true]');
  await back('#flex-card');
  assert.ok(await page.isHidden('#sheet-flex'));
  await click('#pickFav');
  await click('#sheet-home .mine-link');
  await page.waitForSelector('#dt-start');
  await back('#view-home.active');
  await page.waitForFunction(() => history.state.d === 0);
  await click('[data-goal=quick]');
  await click('#hits [data-open]');
  await click('#dt-start');
  await back('#finder select');
  await page.waitForTimeout(1200);
  assert.ok(await page.isVisible('#finder select'), 'Back cancels the pending launch');
  await click('#hits [data-open]');
  await click('#dt-start');
  await page.waitForSelector('#pl-next');
  await back('#dlg-end[open]');
  await back('#player');
  assert.ok(await page.isHidden('#dlg-end'));
  await page.evaluate(() => {
    const moves = document.querySelectorAll('#pl-segments .seg').length;
    for (let i = 0; i <= moves; i++) document.querySelector('#pl-next').click();
  });
  await page.waitForSelector('#rw-home');
  if (native) await click('#rw-home');
  else await page.goBack();
  await page.waitForSelector('#view-home.active [data-panel=today][aria-current]');
  assert.equal(await page.evaluate(() => history.state.d), 0);
  if (native) {
    await page.evaluate(() => window.backButton());
    assert.equal(await page.evaluate(() => window.exits), 1);
  } else {
    await page.goto('http://localhost/?direct#/r/top5-before');
    await click('.move-row');
    await back('#dt-start');
    assert.ok(await page.isHidden('#sheet-move'));
    await back('#view-home.active');
    await click('[data-goal=breath]');
    await page.reload();
    await page.waitForSelector('#hits [data-breath=box]');
    await back('[data-goal=breath]');
    await page.goForward();
    await page.waitForSelector('#hits [data-breath=box]');
    await click('[data-act=back]');
    await page.waitForFunction(() => !history.state.d);
    await click('[data-goal=all]');
    await click('[data-act=search]');
    await click('#btn-settings');
    await click('#lang-open');
    await page.reload();
    await page.waitForFunction(() => history.state.d === 3);
    await back('#finder input');
    await back('#finder select');
    await click('#hits [data-open]');
    await click('#dt-settings');
    await page.reload();
    await page.waitForSelector('#sheet-settings');
    await back('#dt-start');
    await click('#dt-start');
    await page.waitForSelector('#pl-next');
    await page.reload();
    await page.waitForSelector('#dt-start');
    await back('#finder select');
  }
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), native ? 'Capacitor callback' : 'browser Back', 'passed');
  await page.close();
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser, false);
    await run(browser, true);
  } finally { await browser.close(); }
})();
