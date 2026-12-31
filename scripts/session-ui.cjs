// Exercise eligibility, Settings and launch notifications in isolated browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 742 }, locale: 'sl', serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const origin = 'http://localhost';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false,"scale":1}');
    if (!localStorage.getItem('limber.profile')) localStorage.setItem('limber.profile', '{"xp":456}');
  });
  const click = selector => page.locator(selector).click();
  const background = () => page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const stored = key => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const launch = async () => {
    // Hash navigation may briefly leave the previous workout's launch control in the DOM.
    const start = page.locator('#view-detail.active #dt-start');
    await start.waitFor();
    await page.evaluate(() => {
      window.elapsed = 0;
      performance.now = () => window.elapsed;
    });
    await start.press('Enter');
    await page.waitForSelector('#player:not(.paused):visible');
    await click('#pl-next');
  };
  const finishAt = async seconds => {
    const count = await page.evaluate(ms => {
      const n = JSON.parse(localStorage.getItem('limber.history') || '[]').length;
      window.elapsed += ms;
      const moves = document.querySelectorAll('#pl-segments .seg').length;
      for (let i = 0; i <= moves; i++) document.querySelector('#pl-next').click();
      document.querySelector('#pl-sound').click();
      return n;
    }, seconds * 1000);
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('limber.history') || '[]').length === n + 1, count);
    return (await stored('limber.history')).at(-1);
  };

  // A slow preparation prompt must not play or fall back to device speech
  // after the countdown has ended and the first move is underway.
  await page.goto(origin + '/#/r/runner-warmup');
  await page.waitForSelector('#dt-start');
  assert.equal(await page.evaluate(async () => {
    const { Session } = await import('/js/session.js');
    const { ROUTINES, PREP_SECS } = await import('/js/data.js');
    const { playClip } = await import('/js/voice-clips.js');
    const s = new Session(ROUTINES.find(r => r.id === 'runner-warmup'));
    const ctx = {
      state: 'suspended',
      async resume() {
        s.elapsedBefore = PREP_SECS * 1000;
        s.tick();
        throw new Error('Audio unavailable');
      },
    };
    s.start();
    try { return await playClip(ctx, null, 'slow.ogg', true); }
    finally { s.destroy(); }
  }), true, 'An expired preparation prompt cannot fall back to device speech');

  // Rendering a new pose takes time. Even with a slow frame for each
  // transition, a full Max Tabata must match the Start button.
  const timing = await page.evaluate(async () => {
    const { Session } = await import('/js/session.js');
    const { ROUTINES } = await import('/js/data.js');
    let ms = 0;
    performance.now = () => ms;
    const s = new Session(ROUTINES.find(r => r.id === 'hiit-tabata'), {
      scale: 'flex', onStep: () => { ms += 100; },
    });
    try {
      s.start();
      for (let i = 0; i < s.steps.length && !s.finished; i++) {
        ms += Math.round(s.remaining() * 1000);
        s.tick();
      }
      return [s.activeSeconds(), s.total];
    } finally { s.destroy(); delete performance.now; }
  });
  assert.equal(timing[0], timing[1], 'Drawing each new move must not stretch the workout');

  // Direct launches used to let a delayed notice cover the pause button.
  await launch();
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme });
    assert.equal(await page.locator('#pl-upnext, .up-next').count(), 0);
    assert.ok(await page.locator('#pl-time').evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 36));
    assert.ok(await page.locator('.player-controls').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  }
  await page.waitForTimeout(1400);
  assert.equal(await page.isVisible('#snackbar.show'), false);
  assert.equal(await stored('limber.levels-v2'), null);
  assert.ok(await page.locator('#pl-play').evaluate(button => {
    const { x, y, width, height } = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  }));

  // Even an entire workout's worth of time behind the sheet must not grant a reward.
  await click('#pl-sound');
  await page.waitForSelector('#player.paused', {state:'attached'});
  assert.ok(await page.isHidden('#player'));
  const frozen = await page.textContent('#pl-time');
  await page.evaluate(() => { window.elapsed += 720000; });
  await page.waitForTimeout(250);
  assert.equal(await page.textContent('#pl-time'), frozen);
  assert.equal(await stored('limber.history'), null);
  await click('#set-close');
  await page.waitForSelector('#player:not(.paused)');
  assert.equal(await page.textContent('#pl-time'), frozen);

  await click('#pl-play');
  // Pausing stops work on the pose. A preview or a resume must wake it again.
  await page.waitForSelector('#player.paused');
  await page.evaluate(() => {
    window.poseDraws = 0;
    window.poseObserver = new MutationObserver(() => { window.poseDraws++; });
    window.poseObserver.observe(document.querySelector('#pl-fig'), { attributes: true, subtree: true });
  });
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => window.poseDraws), 0);
  await click('#pl-preview');
  await page.waitForFunction(() => window.poseDraws > 1);
  assert.ok(await page.isVisible('#player.paused'));
  await click('#pl-play');
  const draws = await page.evaluate(() => window.poseDraws);
  await page.waitForFunction(n => window.poseDraws > n + 1, draws);
  await page.evaluate(() => window.poseObserver.disconnect());
  await click('#pl-play');
  await click('#pl-sound');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#sheet-settings', { state: 'hidden' });
  await page.waitForTimeout(150);
  assert.ok(await page.isVisible('#player.paused'));
  await click('#pl-play');
  await click('#pl-sound');
  await background();
  await click('#set-close');
  await page.waitForTimeout(150);
  assert.ok(await page.isVisible('#player.paused'));

  await click('#pl-play');
  await click('#pl-close');
  await background();
  await click('#dlg-keep');
  await page.waitForTimeout(150);
  assert.ok(await page.isVisible('#player.paused'), 'Keep must respect a background pause');

  // The actual fraction goes into history. Rounding displayed seconds cannot unlock a chest.
  await click('#pl-play');
  for (const seconds of [132, 145.99, 146]) {
    const entry = await finishAt(seconds);
    assert.equal(await page.isVisible('#sheet-settings'), false);
    assert.equal(entry.ratio, seconds / 292);
    if (seconds < 146) {
      assert.equal(entry.chestTier, undefined);
      assert.equal((await stored('limber.profile')).xp, 456);
      await click('#rw-home');
      await page.waitForSelector('#prize');
      if (seconds === 132) {
        await page.waitForSelector('#snackbar.show');
        assert.equal(await stored('limber.levels-v2'), 1);
      }
      await click('#prize');
      assert.equal(await page.locator('.bonus-groups li.done').count(), 0);
      await click('#sheet-home .sheet-done');
      await page.evaluate(() => { location.hash = '#/r/runner-warmup'; });
      await launch();
      assert.equal(await page.isVisible('#snackbar.show'), false);
    } else {
      assert.equal(entry.chestTier, 0);
      assert.equal((await stored('limber.profile')).chests, 1);
    }
  }
  for (const seconds of [1080, 1080.01]) {
    await page.goto(origin + '/?time=' + seconds + '#/r/hiit-classic');
    await launch();
    const entry = await finishAt(seconds);
    assert.equal(entry.secs, 1080);
    assert.equal(entry.chestTier, seconds === 1080 ? 1 : 3);
  }

  // Open Settings before the first cue and change language. Back dismisses
  // each sheet first, then the active clock delivers only the translated cue.
  await page.goto(origin + '/#/r/runner-warmup');
  await launch();
  await page.evaluate(async () => {
    const { voiceGuide } = await import('/js/audio.js');
    window.spoken = [];
    window.stops = 0;
    const stop = voiceGuide.stop.bind(voiceGuide);
    voiceGuide.stop = () => { window.stops++; stop(); };
    voiceGuide.say = text => window.spoken.push(text);
  });
  await click('#pl-sound');
  await click('#lang-open');
  await page.goBack();
  await page.waitForSelector('#lang-sheet', { state: 'hidden' });
  assert.ok(await page.isVisible('#sheet-settings'));
  await click('#lang-open');
  await click('#set-lang [data-v="de"]');
  await page.waitForTimeout(500);
  assert.deepEqual(await page.evaluate(() => window.spoken), []);
  await page.goBack();
  await page.waitForSelector('#player:not(.paused)');
  assert.equal(await page.isVisible('#dlg-end'), false);
  await page.evaluate(() => { window.elapsed += 500; });
  await page.waitForFunction(() => window.spoken.length);
  const cue = await page.innerText('#pl-cue');
  assert.deepEqual(await page.evaluate(() => window.spoken), [cue]);
  // A stalled clock must not announce halfway with only one second left.
  await page.evaluate(() => { window.elapsed = 29000; });
  await page.waitForFunction(() => document.querySelector('#pl-time').textContent.endsWith('01'));
  assert.deepEqual(await page.evaluate(() => window.spoken), [cue]);
  const stops = await page.evaluate(() => window.stops);
  await click('#pl-next');
  assert.ok(await page.evaluate(() => window.stops) > stops, 'skip cancels the previous prompt');
  await click('#pl-play');
  await click('#pl-next');
  await click('#pl-play');
  await page.evaluate(() => { window.elapsed += 500; });
  await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(() => window.spoken), [cue]);
  await page.goBack();
  await click('#dlg-end-ok');
  await page.waitForSelector('#dt-start');
  assert.equal(await page.isVisible('#sheet-settings'), false);
  await launch();
  await click('#pl-sound');
  await page.evaluate(() => history.go(-2));
  await page.waitForSelector('#dlg-end[open]');
  assert.ok(await page.isHidden('#sheet-settings'));
  assert.ok(await page.isVisible('#player.paused'));
  await click('#dlg-keep');
  assert.ok(await page.isVisible('#player.paused'));
  await page.setViewportSize({ width: 320, height: 701 });
  await page.evaluate(() => localStorage.setItem('limber.settings', '{"lang":"es","voice":false}'));
  await page.goto(origin + '/?compact#/r/top5-before');
  await launch();
  await click('#pl-play');
  await page.waitForSelector('#player.paused');
  assert.equal(await page.locator('#pl-upnext').count(), 0);
  assert.ok(await page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    return rect('#pl-stage').bottom <= rect('.player-info').top &&
      rect('#pl-preview').bottom <= innerHeight && rect('#pl-fig').height > 90;
  }));
  assert.deepEqual(errors, []);
  console.log('Passed: level notice, Settings, Back, voice, background, half-completion and legendary threshold');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
