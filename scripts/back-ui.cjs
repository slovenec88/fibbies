// Exercise browser history and the native Capacitor callback against the same screens.
const assert = require('node:assert/strict');
const path = require('node:path');
const finishWorkout = require('./finish-workout.cjs');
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
  if (!native) {
    // Interrupt a dismissing sheet with Back, then immediately reuse the
    // same dialog for the chest trail. The old timer must not close it.
    await click('#stats');
    const handle = page.locator('#sheet-home .sheet-handle');
    await handle.evaluate(el => Promise.all(el.parentElement.getAnimations().map(a => a.finished)));
    const box = await handle.boundingBox();
    await page.mouse.move(box.x + 10, box.y + 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 10, box.y + 139, {steps: 2});
    await page.locator('#sheet-home').evaluate(d => d.addEventListener('pointerup', () => {
      window.wasClosing = d.style.translate.includes('100%');
      setTimeout(() => {
        d.close();
        document.querySelector('#prize').click();
      }, 0);
    }, {once:true}));
    await page.mouse.up();
    assert.ok(await page.evaluate(() => window.wasClosing));
    await page.waitForTimeout(300);
    assert.ok(await page.isVisible('#sheet-home .daily-chests'));
    await back('[data-goal=hips]');
  }
  await click('[data-goal=hips]');
  await page.selectOption('#finder select', '5');
  await click('[data-act=search]');
  await page.fill('#finder input', 'hips');
  // A background sync must preserve the live input, keyboard and selection.
  assert.ok(await page.locator('#finder input').evaluate(input => {
    input.setSelectionRange(1, 3);
    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key:'limber.settings' }));
    return document.activeElement === input && input.selectionStart === 1 && input.selectionEnd === 3;
  }));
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
  // The sticky launch control should never hide the row selected by Tab.
  await page.focus('#dt-settings');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const el = document.activeElement;
      const box = el.getBoundingClientRect();
      return {id:el.id, hidden: el.matches('.move-row') && box.bottom > document.querySelector('#dt-start').getBoundingClientRect().top};
    });
    assert.ok(!focused.hidden);
    if (focused.id === 'dt-start') break;
  }
  await back('#finder select');
  await page.waitForSelector('#hits .widePick:focus');
  assert.ok(await page.locator('#hits .widePick').evaluate(row => {
    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key:'limber.profile' }));
    return document.activeElement === row;
  }));
  await back('[data-goal=hips]');
  await click('[data-goal=breath]');
  await click('[data-breath=box]');
  // A change seen while a dialog is open gets processed on close. It must
  // keep the same opener in the catalog so focus can return there.
  await page.evaluate(() => window.dispatchEvent(new StorageEvent('storage',
    { storageArea: localStorage, key:'limber.history' })));
  await click('.br-go');
  await back('#catalog');
  assert.ok(await page.isHidden('#breathe'));
  await page.waitForSelector('#hits [data-breath=box]:focus');
  await back('[data-goal=breath]');
  assert.equal(await page.evaluate(() => history.state.d || 0), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('limber.history')), null);
  // Back or Close halfway must leave the practice uncredited. After a
  // natural finish, closing the same dialog keeps exactly one saved chest.
  for (const [id, seconds] of [['box', 64], ['shake', 380]]) {
    for (const complete of [false, true]) {
      await click('[data-goal=breath]');
      await click('#hits [data-breath=' + id + ']');
      await page.evaluate(({ seconds, complete }) => {
        const raf = window.requestAnimationFrame;
        let tick;
        window.requestAnimationFrame = fn => fn.name === 'tick' ? (tick = fn, 0) : raf(fn);
        let ms = 0;
        performance.now = () => ms;
        try {
          document.querySelector('.br-go').click();
          tick(ms = seconds * (complete ? 1000 : 500));
          if (!complete) document.querySelector('.br-go').click();
        } finally {
          window.requestAnimationFrame = raf;
          delete performance.now;
        }
      }, { seconds, complete });
      if (complete) await page.waitForSelector('#breathe .open-saved');
      if (id === 'box') await back('#hits');
      else await click('.br-x');
      await page.waitForFunction(() => !document.querySelector('#breathe').onclose && history.state.d === 1);
      await back('[data-goal=breath]');
      const expected = (id === 'box' ? 0 : 1) + Number(complete);
      assert.deepEqual(await page.evaluate(() => [
        JSON.parse(localStorage.getItem('limber.history'))?.length || 0,
        JSON.parse(localStorage.getItem('limber.profile'))?.pendingChests.length || 0,
      ]), [expected, expected]);
    }
    await click('#past');
    const row = '#sheet-home .mine-link[data-breath=' + id + ']';
    assert.ok((await page.innerText(row)).endsWith(id === 'box' ? '1:04' : '6:20'));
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
  await page.locator('#hits .routine-card').nth(7).focus();
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('Shift+Tab');
    assert.ok(await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      return document.activeElement.getBoundingClientRect().top + 1 >=
        document.querySelector('.finderTop').getBoundingClientRect().bottom;
    }), 'Keyboard navigation must keep results clear of the sticky header');
  }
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
  await page.waitForSelector('#pickFav:focus');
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
  if (native) {
    // Let Back win the race with the reveal, then deliver its delayed credit
    // notice after restarting the workout. No timer races on a slow runner.
    await page.evaluate(() => {
      const schedule = window.setTimeout;
      window.setTimeout = (fn, delay, ...args) => {
        if (delay === 900) return; // Hold the chest reveal until Back cancels it.
        if (delay !== 400) return schedule(fn, delay, ...args);
        window.showCredit = fn;
        window.setTimeout = schedule;
      };
    });
    await finishWorkout(page);
    await back('#view-detail.active #dt-start');
    await click('#dt-start');
    await page.waitForSelector('#player:not([inert]) #pl-next');
    await page.evaluate(() => window.showCredit());
    assert.ok(await page.isHidden('#snackbar.show'), 'The previous chest must not interrupt a new workout');
  }
  await finishWorkout(page);
  await click('#rw-skip');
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
