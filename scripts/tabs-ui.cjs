// Run with Playwright Core. Set BROWSER=firefox or provide CHROMIUM_PATH.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function checkTouchFeedback(page) {
  await page.goto('http://localhost/?feedback');
  await page.waitForSelector('#prize');
  const firstGoal = await page.locator('.place').first().elementHandle();
  await page.tap('#btn-settings');
  // Freeze just the wave on contact, so assertions don't race a short animation.
  await page.evaluate(() => {
    document.addEventListener('pointerdown', e => {
      const wave = e.target.closest('.ripple')?.querySelector('.ripple-wave');
      if (!wave) return;
      const [effect] = wave.getAnimations();
      effect.pause();
      effect.currentTime = 0;
    });
  });
  await page.tap('#set-voice');
  const wave = page.locator('.ripple-wave');
  assert.ok(await page.isChecked('#set-voice'));
  assert.ok(await wave.evaluate(el => {
    const host = el.parentElement.getBoundingClientRect();
    const start = el.getBoundingClientRect();
    const button = el.parentElement.querySelector('input').getBoundingClientRect();
    return el.offsetWidth <= Math.ceil(Math.hypot(host.width, host.height)) &&
      Math.abs(start.x + start.width / 2 - button.x - button.width / 2) < 3;
  }), 'the wave starts under the finger and fits one diagonal');
  await page.tap('#set-voice');
  assert.equal(await wave.count(), 1, 'a repeated press replaces the earlier ripple');
  assert.equal(await page.isChecked('#set-voice'), false);
  await wave.evaluate(el => el.getAnimations()[0].finish());
  await wave.waitFor({ state: 'detached' });
  const positions = await page.locator('#set-voice').evaluate(async input => {
    // Let the rapid reversal settle before measuring a complete trip.
    await Promise.all(input.getAnimations({ subtree: true }).map(a => a.finished));
    input.click();
    const moves = input.getAnimations({ subtree: true }).filter(a => a.transitionProperty === 'transform');
    for (const move of moves) move.pause();
    return Array.from({ length: 11 }, (_, i) => {
      for (const move of moves) move.currentTime = i * move.effect.getTiming().duration / 10;
      return new DOMMatrixReadOnly(getComputedStyle(input, '::after').transform).m41;
    });
  });
  assert.ok(positions[1] > 0 && positions[1] < 5 && positions[5] > 10 && positions[5] < 19, positions.join(', '));
  assert.ok(positions.every((x, i) => !i || x > positions[i - 1]), 'the thumb travels without overshooting');
  await page.tap('#btn-album');
  await page.tap('[data-friends-filter=all]');
  assert.equal(await page.locator('.friends-filters [aria-pressed=true] .ripple-wave').count(), 1);
  await page.tap('[data-panel=today]');
  assert.equal(await wave.count(), 0);
  assert.ok(await firstGoal.evaluate(el => el.isConnected), 'plain tab changes preserve the catalog');
  await page.tap('[data-goal=all]');
  await page.tap('[data-sub=stretch]');
  assert.equal(await page.locator('.subjects [aria-pressed=true] .ripple-wave').count(), 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await wave.waitFor({ state: 'detached' });
  await page.tap('#btn-settings');
  await page.tap('#set-voice');
  assert.equal(await wave.count(), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.tap('#set-calm');
  await page.tap('#set-voice');
  assert.equal(await wave.count(), 0);
}

async function checkAlbumReturn(page) {
  await page.goto('http://localhost/?album-return');
  await page.waitForSelector('#prize');
  await page.evaluate(() => {
    const dex = Object.fromEntries(Array.from({ length: 99 }, (_, i) => ['g_' + (i + 1) + '@1', i + 1]));
    localStorage.setItem('limber.profile', JSON.stringify({ dex, fibs: [] }));
  });
  const previous = page.viewportSize();
  await page.setViewportSize({ width: 411, height: 915 });
  await page.tap('#btn-album');
  for (const filter of ['original', 'all']) {
    await page.tap('[data-friends-filter=' + filter + ']');
    const restore = bottom => page.evaluate(bottom => {
      const scroller = document.querySelector('#home-scroll');
      scroller.scrollTop = bottom ? scroller.scrollHeight : 0;
      const saved = scroller.scrollTop;
      document.querySelector('#btn-settings').click();
      document.querySelector('#btn-album').click();
      const bounds = scroller.getBoundingClientRect();
      const visible = [...document.querySelectorAll('#album-body img')].filter(img => {
        const r = img.getBoundingClientRect();
        return r.bottom > bounds.top && r.top < bounds.bottom;
      });
      return { saved, restored: scroller.scrollTop, total: visible.length, ready: visible.filter(img => img.src).length };
    }, bottom);
    for (const bottom of [false, true]) {
      const state = await restore(bottom);
      assert.ok(bottom ? state.saved > 1000 : state.saved === 0);
      assert.equal(state.restored, state.saved);
      assert.ok(state.total > 0);
      assert.equal(state.ready, state.total, filter + ' restores visible images before the first frame');
    }
  }
  await page.setViewportSize(previous);
}

async function checkTabMotion(page) {
  // Sample the effects in the same task as the tap, even on a slow runner.
  await page.goto('http://localhost/?motion');
  await page.waitForSelector('#prize');
  const tap = (panel, action) => page.evaluate(({ panel, action }) => {
    const root = document.querySelector(panel === 'settings' ? '#sheet-settings' : '#home-scroll');
    document.querySelector('[data-panel=' + panel + ']').click();
    if (action) document.querySelector(action).click();
    return root.getAnimations({ subtree: true })
      .filter(a => a.effect.getTiming().iterations === 1 && a.effect.getKeyframes().some(k => k.opacity != null))
      .map(a => {
        const { duration, delay, easing } = a.effect.getTiming();
        const frames = a.effect.getKeyframes();
        return [a.effect.target === root, duration, delay, easing, frames.map(k => Number(k.opacity))];
      });
  }, { panel, action });
  const fade = [[true, 240, 0, 'ease-out', [.35, 1]]];
  assert.deepEqual(await tap('album', '[data-friends-filter=wild]'), fade, 'rapid filter selection fades once');
  assert.deepEqual(await tap('settings'), fade, 'the heading and all settings enter together');
  const scroller = page.locator('#sheet-settings .settings-content');
  await scroller.evaluate(el => el.scrollTop = 90);
  assert.deepEqual(await tap('today', '[data-goal=strength]'), fade, 'no nested workout reveal');
  assert.deepEqual(await tap('settings'), fade);
  assert.equal(await scroller.evaluate(el => el.scrollTop), 90);
  await page.locator('#sheet-settings').evaluate(el => el.getAnimations().forEach(a => a.finish()));
  assert.deepEqual(await tap('settings'), [], 'a second tap scrolls to the top without another fade');
  assert.equal(await scroller.evaluate(el => el.scrollTop), 0);
  await page.press('#set-calm', 'Space');
  assert.equal(await page.evaluate(() => {
    const album = document.querySelector('#btn-album');
    album.click();
    album.click();
    return album.querySelector('.tab-art').getAnimations().filter(a => a.effect.getTiming().duration === 160).length;
  }), 1, 'repeated calm taps replace the previous gesture');
  await tap('settings');
  for (const panel of ['album', 'today', 'settings']) {
    assert.deepEqual(await tap(panel), [[true, 160, 0, 'ease-out', [.75, 1]]]);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const panel of ['today', 'album', 'settings']) assert.deepEqual(await tap(panel), []);
  await page.press('#set-calm', 'Space');
  assert.deepEqual(await tap('today'), []);
  await page.waitForFunction(() => history.state.home?.[0] === 'strength');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    document.querySelector('#sheet-settings').animate = () => { throw Error('animation unavailable'); };
  });
  assert.deepEqual(await tap('settings'), []);
  assert.equal(await page.evaluate(() => history.state.home.at(-1)), 'settings');
  await page.goBack();
  await page.waitForSelector('[data-panel=today][aria-current]');
  await page.evaluate(() => {
    for (const buddy of document.querySelectorAll('.album-buddy svg')) buddy.getAnimations = undefined;
  });
  assert.deepEqual(await tap('album'), fade);
  assert.equal(await page.evaluate(() => history.state.home.at(-1)), 'album');
  assert.equal(await page.evaluate(() => {
    document.querySelector('#btn-settings').click();
    document.querySelector('#set-calm').click();
    return document.querySelector('#btn-album').getAnimations({ subtree: true }).length;
  }), 0, 'Calm mode stops any remaining Album gesture');
}

async function run(browser) {
  const page = await browser.newPage({
    locale: 'sl', viewport: { width: 360, height: 720 }, hasTouch: true, serviceWorkers: 'block',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false}');
  });
  await page.goto('http://localhost/');
  await page.waitForSelector('#prize');
  await page.evaluate(() => document.fonts.ready);
  const tab = name => page.locator('[data-panel="' + name + '"]').click();
  const check = async () => {
    const result = await page.evaluate(async () => {
      const nav = document.querySelector('.tabs');
      const samples = [];
      for (let i = 0; i < 10; i++) {
        await new Promise(requestAnimationFrame);
        samples.push(Math.round(nav.getBoundingClientRect().bottom - innerHeight));
      }
      return { samples, rootScroll: scrollY };
    });
    assert.ok(result.samples.every(n => Math.abs(n) <= 1), JSON.stringify(result));
    assert.equal(result.rootScroll, 0, 'Only the list should scroll under the tab bar');
  };
  assert.deepEqual(await page.locator('.tabs [data-panel]').evaluateAll(tabs => tabs.map(b => b.dataset.panel)),
    ['today', 'album', 'settings']);
  assert.ok(await page.isVisible('#progress-card'));
  // The scene extends behind the phone's cutout. Its controls stay clear of it.
  const scene = page.locator('.meadow');
  const original = await scene.boundingBox();
  assert.equal(original.x, 0);
  assert.equal(original.y, 0);
  assert.equal(original.width, 360);
  assert.ok(original.height >= 200);
  const insets = await page.addStyleTag({ content: ':root { --safe-area-inset-top: 47px; }' });
  const tall = await scene.boundingBox();
  assert.equal(tall.y, 0);
  assert.ok(Math.abs(tall.height - original.height - 47) < 1);
  const stats = page.locator('#stats');
  const box = await stats.boundingBox();
  assert.ok(box.y >= 47 && box.height >= 44);
  const fade = await page.locator('#catalog').evaluate(el => parseFloat(getComputedStyle(el, '::before').height));
  assert.ok(fade <= (await stats.locator('.lvtag').boundingBox()).y + 1, 'Keep the status bar fade above the level');
  // The scenery should show through the entire streak and level control.
  assert.ok(await stats.evaluate(button => {
    const style = getComputedStyle(button);
    return style.backgroundColor === 'rgba(0, 0, 0, 0)' && style.backgroundImage === 'none'
      && getComputedStyle(button, '::before').content === 'none';
  }));
  await stats.tap();
  await page.waitForSelector('#sheet-home[open] .pc-bar');
  await page.locator('#sheet-home .sheet-done').click();
  assert.ok((await page.locator('.camp .wild').boundingBox()).width > 140);
  await insets.evaluate(el => el.remove());
  await page.setViewportSize({ width: 667, height: 320 });
  const heading = await page.locator('.finderTop').boundingBox();
  assert.ok(heading.y + heading.height <= (await page.locator('.tabs').boundingBox()).y);
  assert.equal((await scene.locator('.marker').evaluate(el => el.offsetLeft)), 0);
  await page.setViewportSize({ width: 360, height: 720 });
  await page.click('[data-goal=strength]');
  await page.mouse.move(160, 360);
  await page.mouse.wheel(0, 410);
  await check();
  const top = () => page.locator('#catalog').evaluate(el => el.getBoundingClientRect().top);
  await page.waitForFunction(() => document.querySelector('#catalog').getBoundingClientRect().top < -80);
  for (const height of [640, 760, 580]) {
    await page.setViewportSize({ width: 360, height });
    await check();
  }
  const settings = page.locator('.tabs #btn-settings');
  assert.equal(await page.locator('#btn-settings').count(), 1);
  assert.equal(await settings.getAttribute('aria-controls'), 'sheet-settings');
  assert.equal(await settings.locator('.settings-buddy svg').count(), 1);
  const closeSettings = async (panel, motion) => {
    await settings.press('Enter');
    await page.waitForSelector('section#sheet-settings:visible');
    assert.equal(await settings.getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('.tabs [aria-current]').count(), 1);
    assert.ok(await page.isHidden('#set-close'));
    assert.equal(await page.locator('#set-back').count(), 0);
    const animations = await settings.evaluate(b => b.getAnimations({subtree:true})
      .map(a => a.animationName).filter(Boolean).sort());
    assert.deepEqual(animations, motion ? ['settings-push', 'settings-spin'] : []);
    await check();
    await page.locator('#set-backup-restore').focus();
    await page.locator('#set-voice').focus();
    assert.ok(await page.locator('#set-voice').evaluate(el =>
      el.getBoundingClientRect().top >= document.querySelector('.settings-head').getBoundingClientRect().bottom));
    if (!motion) await page.keyboard.press('Escape');
    else await tab(panel);
    await page.waitForSelector('#sheet-settings', {state:'hidden'});
    assert.equal(await page.locator('.tabs [aria-current]').getAttribute('data-panel'), panel);
  };
  const saved = await top();
  await closeSettings('today', true);
  assert.ok(Math.abs((await top()) - saved) < 2, 'Settings preserves workout scroll');
  const album = page.locator('#btn-album');
  const buddies = album.locator('.album-buddy');
  assert.deepEqual(await buddies.evaluateAll(nodes => nodes.map(n => n.dataset.species)), ['hippy', 'zenny']);
  assert.equal(await album.locator('.tab-art').getAttribute('aria-hidden'), 'true');
  const motion = await album.evaluate(button => {
    button.click();
    button.click(); // A second tap should restart the hug without stacking animations.
    return [...button.querySelectorAll('.album-buddy svg')].map(svg =>
      svg.getAnimations().map(a => {
        const { duration, delay } = a.effect.getTiming();
        a.pause();
        a.currentTime = delay + duration / 2;
        const x = new DOMMatrix(getComputedStyle(svg).transform).m41;
        a.finish();
        return [duration, delay, Math.sign(x)];
      }));
  });
  assert.deepEqual(motion, [[[780, 0, 1]], [[780, 105, -1]]], 'both lean inward with a stagger');
  assert.equal(await album.getAttribute('aria-current'), 'page');
  await check();
  await tab('today');
  assert.ok(Math.abs((await top()) - saved) < 2, 'tab position restored');
  await tab('today');
  await check();
  assert.ok((await top()) >= 0);
  await page.click('[data-goal=strength]');
  const routine = page.locator('#hits .routine-card').last();
  await routine.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const beforeDetail = await top();
  assert.ok(beforeDetail < -80);
  await closeSettings('today', true);
  await routine.click();
  await page.waitForSelector('#dt-start');
  assert.equal(await page.isVisible('.tabs'), false);
  await page.click('#dt-back');
  await page.waitForSelector('#catalog');
  await check();
  assert.ok(Math.abs((await top()) - beforeDetail) < 2, 'Back restores the selected routine');
  assert.equal(await settings.locator('.settings-cog').evaluate(el => el.getAnimations().length), 0,
    'Back from a workout must not replay the settings animation');
  await closeSettings('today', true);
  const pal = page.locator('.tabs .pal');
  const note = page.locator('.pal-note.show');
  const waving = () => pal.evaluate(el => el.getAnimations({ subtree: true })
    .some(a => a.animationName === 'pal-wave-r' || a.animationName === 'pal-cheer-r'));
  assert.ok(await waving(), 'Fibbie stays alive in the catalog');
  await tab('today');
  assert.equal(await note.count(), 0);
  assert.equal(await page.evaluate(() => localStorage.getItem('fibbies.pal-met')), null);
  const scroll = () => page.locator('#home-scroll').evaluate(el => el.scrollTop);
  await page.locator('#home-scroll').evaluate(el => el.scrollTop = 90);
  const position = await scroll();
  await pal.tap();
  const intro = await note.innerText();
  assert.match(intro, /Živjo/);
  assert.equal(await scroll(), position);
  assert.equal(await pal.locator('.pal-stretch.pal-smile').count(), 1);
  await note.tap();
  assert.equal(await note.count(), 0, 'tapping the note dismisses it without clicking through');
  assert.equal(await page.locator('dialog[open], #view-detail.active').count(), 0);
  await pal.tap();
  const nextLine = await note.locator('b').innerText();
  assert.notEqual(nextLine, intro);
  assert.ok((await page.locator('.tabs').ariaSnapshot()).includes(nextLine.slice(0, 10)));
  await tab('album');
  assert.equal(await note.count(), 0);
  assert.ok(!(await page.locator('.tabs').ariaSnapshot()).includes(nextLine.slice(0, 10)));
  await closeSettings('album', true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await tab('today');
  await album.tap();
  assert.equal(await album.getAttribute('aria-current'), 'page');
  assert.equal(await buddies.locator('svg').evaluateAll(nodes => nodes.flatMap(n => n.getAnimations()).length), 0);
  await tab('today');
  assert.equal(await note.count(), 0);
  await pal.click();
  assert.equal(await note.count(), 1);
  assert.equal(await waving(), false);
  await page.click('[data-goal=all]');
  assert.equal(await note.count(), 0, 'workout navigation dismisses the greeting');
  await tab('today');
  await page.focus('[data-goal=quick]');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await check();
  assert.ok(await page.isVisible('[data-goal=quick]:focus'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await closeSettings('today', false);
  assert.equal(await note.count(), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(() => document.querySelector('.pal-arm-r').getAnimations().length > 0);
  // Settings is a real destination. Back closes only its topmost layer.
  await tab('settings');
  await page.click('#lang-open');
  await page.goBack();
  assert.ok(await page.isHidden('#lang-sheet'));
  assert.ok(await page.isVisible('#sheet-settings'));
  await page.goBack();
  await page.waitForSelector('[data-panel=today][aria-current]');
  await page.goForward();
  await page.waitForSelector('#sheet-settings');
  assert.ok(await page.isVisible('.tabs'));
  assert.equal(await page.locator('#set-scale').count(), 0);
  await page.press('#set-calm', 'Space');
  assert.ok(await page.isChecked('#set-calm:focus'));
  await page.click('#lang-open');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.getAttribute('#set-lang :focus', 'data-v'), 'en');
  await page.keyboard.press('Enter');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key !== 'limber.settings') return write.call(this, key, value);
      Storage.prototype.setItem = write;
      throw new Error('Storage full');
    };
  });
  await page.press('#set-calm', 'Space');
  assert.ok(await page.isVisible('#set-error'));
  assert.ok(await page.isChecked('#set-calm'));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('limber.settings')).calm), true);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tabs .pal:focus');
  await tab('settings');
  assert.ok(await page.isHidden('#set-error'));
  await checkTouchFeedback(page);
  await checkAlbumReturn(page);
  await checkTabMotion(page);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed scroll, resizing, tab fades, interruptions and Back');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
