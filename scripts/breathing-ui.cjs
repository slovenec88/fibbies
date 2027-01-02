// Exercise the real dialog and Web Audio graph with an independently advanced practice clock.
const { chromium, firefox } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'en', serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    if (!localStorage.getItem('limber.settings'))
      localStorage.setItem('limber.settings', '{"voice":false,"scale":1.25}');
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    window.tones = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 3) tones.push({ rate: this.playbackRate.value, note: this, offset: args[1] });
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const current = tones.find(t => t.note === this);
      if (current && !args.length) current.cancelled = true;
      return stop.apply(this, args);
    };
  });
  await page.clock.setFixedTime(new Date(2027, 0, 2, 12));
  await page.goto('http://localhost/');
  const click = selector => page.click(selector);
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'practice-' + name + '.png') });
  };
  await click('[data-goal=breath]');
  for (const id of ['slow', 'long', 'box', 'hum', 'focus', 'shake']) {
    await click('[data-breath=' + id + ']:not(.widePick)');
    // A previous global Long preference must not influence the new session.
    if (id === 'shake') {
      assert.equal(await page.locator('#breathe :is(.lengths, .br-length-title)').count(), 0);
      assert.match(await page.innerText('.br-go'), /6:20$/);
    } else {
      const times = id === 'box' ? ['1:04', '2:08', '3:12'] : ['5:00', '10:00', '15:00'];
      assert.deepEqual(await page.locator('.lengths b').allTextContents(), times);
      assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), times[0]);
    }
    for (const [width, height] of [[390,844], [700,390], [1280,800]]) {
      await page.setViewportSize({ width, height });
      const bounds = await page.locator('#breathe').boundingBox();
      assert.deepEqual(bounds, { x: 0, y: 0, width, height }, id);
      const header = await page.locator('.br-header').boundingBox();
      const app = await page.locator('#app').boundingBox();
      assert.equal(header.x, app.x + (height <= 740 ? 8 : 16), id);
    }
    assert.ok(await page.isVisible('.br-card .detail-hero #br-heading'));
    assert.match(await page.innerText('.br-card .kicker'), /mindfulness/i);
    assert.equal(await page.getAttribute('.br-x', 'aria-label'), 'Back');
    await shot(id + '-wide');
    await click('.br-x');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click('[data-breath=box]');
  assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), '1:04');
  assert.ok(await page.isChecked('.br-switch input'));
  assert.equal(await page.locator('.br-audio, .br-preview, [data-guide], #br-options').count(), 0);
  assert.equal(await page.evaluate(() => tones.length), 0);
  const unavailable = process.env.NO_AUDIO_DEVICE === '1';
  await click('.br-go');
  assert.ok(await page.isVisible('.br-header #br-heading'));
  assert.equal(await page.isVisible('.br-card .detail-hero'), false);
  if (unavailable) {
    await page.waitForFunction(() => document.querySelector('#br-guide').textContent.includes('Sound unavailable'));
  } else await page.waitForFunction(() => tones.length === 1);
  await click('.br-go');
  if (!unavailable) {
    assert.ok(await page.evaluate(() => tones[0].cancelled));
    // A cached cue can be ready before Firefox finishes resuming the device.
    // Pause during that wait, then resume. Only the second cue should start.
    await page.evaluate(() => {
      Object.defineProperty(tones[0].note.context, 'state', { configurable: true, value: 'suspended' });
    });
    await click('.br-go');
    await click('.br-go');
    await click('.br-go');
    assert.equal(await page.evaluate(() => tones.length), 1);
    await page.evaluate(() => {
      const context = tones[0].note.context;
      delete context.state;
      context.dispatchEvent(new Event('statechange'));
    });
    await page.waitForFunction(() => tones.length === 2);
    await click('.br-go');
    assert.ok(await page.evaluate(() => tones[1].cancelled));
  }
  await page.uncheck('.br-switch input');
  await click('.br-go');
  await click('.br-dim');
  await shot('dim');
  assert.ok(await page.locator('.br-orbit').isVisible());
  await click('.br-go');
  await page.check('.br-switch input');
  await click('.br-x');
  await page.reload();
  await click('[data-panel=today]');
  await click('[data-goal=breath]');
  await page.evaluate(() => {
    const frame = window.requestAnimationFrame;
    let tick, now = 0;
    window.requestAnimationFrame = fn => fn.name === 'tick' ? (tick = fn, 0) : frame(fn);
    performance.now = () => now;
    window.advance = ms => tick(now += ms);
  });
  const advance = ms => page.evaluate(delta => window.advance(delta), ms);
  const checkTones = async n => assert.equal(await page.evaluate(() => tones.length), unavailable ? 0 : n);
  const completed = [];
  async function finishPractice(id) {
    completed.push(id);
    await page.waitForSelector('#breathe[data-state=done] .open-saved');
    assert.equal(await page.isVisible('#bank-player'), false);
    const { history, pending } = await page.evaluate(() => ({
      history: JSON.parse(localStorage['limber.history']),
      pending: JSON.parse(localStorage['limber.profile']).pendingChests,
    }));
    assert.deepEqual(history.map(entry => entry.id), completed);
    assert.ok(history.every(entry => entry.cat === 'breath'));
    assert.deepEqual(pending.map(chest => chest.tier), history.map(entry => entry.chestTier));
    assert.deepEqual(pending.map(chest => chest.bonuses.daily), completed.map((_, i) => i ? 1.25 : 1));
    await click('.br-go');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
    assert.equal(await page.innerText('#prize .bank-count'), String(completed.length));
    await click('#prize');
    assert.equal(await page.innerText('.daily-bonus b'), '×1.25');
    const done = page.locator('.bonus-groups li.done');
    assert.equal(await done.count(), 1);
    assert.equal(await done.locator(':scope > span:nth-child(2)').innerText(), 'Mindfulness');
    assert.deepEqual(await done.locator('b').allTextContents(), completed.length > 1 ? ['(' + completed.length + ')'] : []);
    await click('#sheet-home .sheet-done');
    await click('[data-goal=breath]');
  }
  for (const id of ['slow', 'long', 'box', 'hum', 'focus']) {
    await click('[data-breath=' + id + ']');
    const durations = id === 'box' ? ['1:04', '2:08', '3:12'] : ['5:00', '10:00', '15:00'];
    assert.ok(await page.isChecked('.br-switch input'));
    for (const [i, time] of durations.entries()) {
      await click('[data-length="' + i + '"]');
      assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), time);
      assert.ok((await page.innerText('.br-go')).endsWith(time));
    }
    await click('[data-length="0"]');
    await shot(id + '-ready');
    await page.evaluate(() => { tones.length = 0; });
    await click('.br-go');
    if (!unavailable && id !== 'focus') await page.waitForFunction(() => tones.length === 1);
    await shot(id + '-start');
    if (id === 'box') {
      for (let i = 0; i < 3; i++) await advance(4000);
      await checkTones(1);
      await advance(52000);
      await checkTones(1);
    } else if (id === 'hum') {
      // Interrupt only the audio device. The visual clock continues and
      // the next cue starts at the same offset as its inhale.
      if (!unavailable) {
        await page.evaluate(() => tones[0].note.context.suspend());
        await page.waitForFunction(() => tones[0].cancelled);
        await page.evaluate(() => tones[0].note.context.resume());
      }
      await advance(12125);
      if (!unavailable) {
        await page.waitForFunction(() => tones.length === 2);
        assert.equal(await page.evaluate(() => tones[1].offset), .125);
        assert.ok(await page.evaluate(() => Math.abs(tones[1].note.buffer.duration - 12) < .1));
      }
      await click('.br-go');
      await click('.br-go');
      const inhale = await page.innerText('#br-action');
      await advance(-40); // first queued animation frame predates Resume
      assert.equal(await page.innerText('#br-action'), inhale);
      await advance(288040);
    } else if (id === 'focus') {
      // The audio clock was suspended while the practice clock moved on.
      // Even if the bell is cached, a queued strike cannot play this late.
      await page.evaluate(async () => {
        const { ringMinuteBell } = await import('/js/audio.js');
        ringMinuteBell();
        window.advance(59999);
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      await checkTones(0);
      await advance(1);
      await click('.br-go');
      await click('.br-go');
      await checkTones(1);
      await advance(240000);
      await checkTones(3);
    } else {
      const first = id === 'slow' ? 3000 : 4000;
      await advance(first);
      await shot(id + '-exhale');
      await advance(300000 - first);
      await checkTones(1);
    }
    assert.equal(await page.getAttribute('#breathe', 'data-state'), 'done');
    await shot(id + '-done');
    await finishPractice(id);
  }
  for (const id of ['slow', 'long', 'box']) {
    await click('[data-breath=' + id + ']');
    assert.equal(await page.locator('#breathe select').count(), 0);
    assert.equal(await page.isVisible('#br-options'), false);
    await click('[data-pace=slower]');
    await click('[data-length="0"]');
    assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), id === 'box' ? '1:36' : '5:00');
    await shot(id + '-slower');
    await click('.br-go');
    await click('.br-dim');
    await page.waitForTimeout(800);
    const shape = () => page.locator(id === 'box' ? '.br-orbit .br-square' : '.br-halo').evaluate(el =>
      [el.getBoundingClientRect().width, Number(getComputedStyle(el).opacity)]);
    const small = await shape();
    await shot(id + '-dim-small');
    await advance(id === 'slow' ? 5000 : 6000);
    const large = await shape();
    await shot(id + '-dim-large');
    assert.ok(large[0] > small[0] && large[1] > small[1]);
    if (id === 'box') {
      await advance(6000);
      assert.deepEqual(await shape(), large);
    }
    await advance(id === 'slow' ? 5000 : id === 'box' ? 6000 : 9000);
    assert.deepEqual(await shape(), small);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.breath), id);
    await click('[data-breath=' + id + ']');
    assert.equal(await page.getAttribute('[data-pace=slower]', 'aria-pressed'), 'true');
    await click('[data-pace=steady]');
    await click('.br-x');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await click('[data-breath=box]');
  await shot('compact');
  for (const [width, height] of [[720,390], [568,320], [568,280], [320,568]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await page.locator('.br-card .stat-pill:visible').count(), 4);
    assert.ok(await page.evaluate(() => document.querySelector('.br-card .detail-stats').getBoundingClientRect().bottom <=
      document.querySelector('.br-orbit').getBoundingClientRect().top));
    assert.ok(await page.locator('#breathe').evaluate(el => el.scrollHeight <= el.clientHeight + 1));
  }
  await page.uncheck('.br-switch input');
  await page.evaluate(() => { tones.length = 0; });
  // Each pause replays the current cycle. Time spent can reach the cap
  // without finishing the practice, and End must never convert that to a win.
  const progress = () => page.evaluate(() => [localStorage['limber.history'], localStorage['limber.profile']]);
  const before = await progress();
  for (let i = 0; i < 5; i++) {
    await click('.br-go');
    await advance(15999);
    await click('.br-go');
  }
  await click('.br-skip');
  assert.equal(await page.innerText('#br-count'), '1:04');
  assert.equal(await page.isVisible('#breathe .open-saved'), false);
  assert.deepEqual(await progress(), before);
  await click('.br-skip'); // Again
  await click('.br-go');
  await advance(4000);
  await advance(60000);
  await checkTones(0);
  assert.deepEqual(await page.evaluate(() => {
    const { voice, scale, breathGuidance } = JSON.parse(localStorage['limber.settings']);
    return [voice, scale, breathGuidance];
  }), [false, undefined, 'silent']);
  await finishPractice('box');
  await click('[data-breath=slow]');
  await page.check('.br-switch input');
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage['limber.settings']);
    saved.breathPace.slow = 'slower';
    saved.breathGuidance = 'silent';
    localStorage['limber.settings'] = JSON.stringify(saved);
    dispatchEvent(new StorageEvent('storage', { key: 'limber.settings', storageArea: localStorage }));
  });
  await click('[data-length="0"]');
  assert.equal(await page.getAttribute('[data-pace=steady]', 'aria-pressed'), 'true');
  assert.ok(await page.isChecked('.br-switch input'));
  await click('.br-go');
  if (!unavailable) await page.waitForFunction(() => tones.some(t => Math.abs(t.note.buffer.duration - 6) < .1));
  await click('.br-x');
  await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
  await click('[data-breath=slow]');
  assert.equal(await page.getAttribute('[data-pace=slower]', 'aria-pressed'), 'true');
  assert.equal(await page.isChecked('.br-switch input'), false);
  assert.deepEqual(errors, []);
  console.log('Passed lengths, preferences, silence, dim view and',
    unavailable ? 'visual fallback without an audio device' : 'pause cancellation, focus bells and full cycles');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch()
    : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})();
