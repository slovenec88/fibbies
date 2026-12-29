// Run with Playwright Core and CHROMIUM_PATH. All requests use local files.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  page.setDefaultTimeout(5000);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false}');
    window.notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.notes++;
      return start.apply(this, args);
    };
  });
  await page.goto('http://localhost/#/r/top5-after');
  const launch = page.locator('#dt-start');
  await launch.scrollIntoViewIfNeeded();
  await launch.evaluate(el => el.addEventListener('pointerdown', e => { window.pullId = e.pointerId; }, { once: true }));
  const box = await launch.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 15);
  assert.equal(await page.evaluate(() => window.notes), 0, 'drag distance must not trigger tones');
  await page.waitForSelector('#dt-start[data-step="4"]');
  assert.ok(await page.evaluate(() => window.notes > 0), 'holding charges before release');
  const notes = await page.evaluate(() => window.notes);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.notes), notes, 'tones stop at full charge');
  assert.ok(await launch.evaluate(el => el.hasPointerCapture(window.pullId)));
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await launch.evaluate(el => el.hasPointerCapture(window.pullId)), false);
  await page.mouse.up();
  assert.ok(await launch.isVisible(), 'a hold interrupted in the background must not launch');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 15);
  await page.mouse.up();

  await page.waitForSelector('#player');
  await page.goto('http://localhost/?keyboard#/r/top5-after');
  await launch.focus();
  await page.keyboard.down('Space');
  await page.waitForFunction(() => window.notes > 0);
  await page.keyboard.up('Space');
  await page.waitForSelector('#player');
  await page.goto('http://localhost/?short-key#/r/top5-after');
  await launch.press('Space');
  await page.waitForSelector('#player');

  // A cancelled line that fails to load must never fall back to device speech.
  const fallback = await page.evaluate(async () => {
    const { playClip, stopClips } = await import('/js/voice-clips.js');
    const fetch = window.fetch;
    const results = [];
    try {
      for (const state of ['running', 'suspended']) {
        for (const cancel of [false, true]) {
          async function fail() {
            if (cancel) stopClips();
            throw new Error('offline or suspended');
          }
          window.fetch = (src, ...args) => src === 'missing.ogg' ? fail() : fetch(src, ...args);
          const ok = await playClip({ state, resume: fail }, null, 'missing.ogg', true);
          results.push(!ok);
        }
      }
    } finally {
      window.fetch = fetch;
    }
    return results;
  });
  assert.deepEqual(fallback, [true, false, true, false]);
  console.log('First hold, Space and cancelled voice playback passed');
  await page.close();
}

// Listen at the Web Audio output so the test covers real Ogg decoding, start
// offsets and cancellations, including the first breath after a workout.
async function breathing(browser, locale, mode) {
  const ending = mode === 'ending';
  const page = await browser.newPage({ locale, serviceWorkers: 'block' });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on('pageerror', e => errors.push(e));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    window.played = [];
    window.late = [];
    window.sources = new Map();
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (at, offset = 0) {
      if (sources.has(this.buffer)) {
        const first = this.buffer.getChannelData(0).findIndex(x => Math.abs(x) > 0.0015);
        played.push({
          phase: document.querySelector('#br-action')?.textContent,
          text: sources.get(this.buffer),
          lead: first / this.buffer.sampleRate - offset,
          duration: this.buffer.duration,
        });
        window.lastSource = this;
        this.addEventListener('ended', () => { window.stopped = true; });
      }
      return start.apply(this, arguments);
    };
  });
  await page.goto('http://localhost/');
  // Identify each real buffer through the app's cache without initiating playback.
  const labels = await page.evaluate(async () => {
    const { t } = await import('/js/i18n.js');
    const { voiceGuide } = await import('/js/audio.js');
    const { prepareCue, clipFor, hasClips } = await import('/js/voice-clips.js');
    await hasClips();
    const ctx = new AudioContext();
    const labels = [t('inhale'), t('exhale'), t('holdBreath')];
    for (const label of labels) {
      const file = clipFor(label);
      if (!file) throw new Error('Missing recording ' + label);
      const cue = await prepareCue(ctx, file);
      sources.set(cue.buffer, label);
    }
    await ctx.close();
    const say = voiceGuide.say.bind(voiceGuide);
    voiceGuide.say = (...args) => {
      if (window.finished) late.push(args[0]);
      say(...args);
    };
    return labels;
  });
  if (ending) {
    await page.evaluate(() => { location.hash = '#/r/top5-after'; });
    await page.check('#zen-check');
    await page.press('#dt-start', 'Enter');
    await page.waitForSelector('#pl-next');
    await page.evaluate(() => {
      const now = performance.now();
      performance.now = () => now + 420000;
      for (let i = 0; i < 30; i++) document.querySelector('#pl-next').click();
      delete performance.now;
      window.finished = true;
    });
    await page.waitForSelector('#breathe[open][data-end]');
  } else {
    await page.click('[data-panel=catalog]');
    await page.click('[data-goal=breath]');
    await page.click('[data-breath="' + mode + '"]');
    await page.click('.br-go');
  }
  await page.waitForFunction(() => played.length === 1);
  const resume = mode === 'box' && locale === 'sl';
  if (resume) {
    await page.waitForFunction(() => played.length === 2);
    await page.click('.br-go');
    await page.waitForFunction(() => window.stopped);
    await page.evaluate(() => lastSource.context.suspend());
    await page.click('.br-go');
  }
  const pattern = mode === 'box' ? [0, 2, 1, 2] : ending ? [0, 1, 0, 1, 0, 1] : [0, 1];
  if (resume) pattern.unshift(0, 2); // returning from a hold starts again with an inhale
  const count = pattern.length;
  await page.waitForFunction(n => played.length >= n, count, { timeout: 27000 });
  const result = await page.evaluate(() => ({ played, late }));
  assert.deepEqual(result.played.map(p => p.text), pattern.map(i => labels[i]));
  for (const p of result.played) {
    assert.equal(p.phase, p.text);
    assert.ok(p.duration < 3 && p.lead >= 0 && p.lead < .05, 'audio alignment');
  }
  if (ending) {
    assert.deepEqual(result.late, [], 'old workout prompt overlapped breathing');
    await page.waitForSelector('.rw-chest');
  } else {
    await page.click('.br-x');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, mode, count, 'synchronized cues passed');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
    for (const lang of ['sl', 'de', 'en', 'fr', 'es', 'it', 'pt']) {
      await breathing(browser, lang, 'box');
    }
    for (const mode of ['slow', 'long', 'ending']) await breathing(browser, 'sl', mode);
  } finally {
    await browser.close();
  }
})();
