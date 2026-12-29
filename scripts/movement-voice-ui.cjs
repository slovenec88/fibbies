// Decode every movement cue and compare actual speech with the next cue or phase.
const { chromium } = require('playwright-core');
const path = require('node:path');
const assert = require('node:assert/strict');

async function check(browser, locale) {
  const page = await browser.newPage({ locale, viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(6000);
  await page.route('http://localhost/**', route => {
    const file = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(__dirname, '..', file === '/' ? 'index.html' : file) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    window.played = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > .2 && !this.loop) played.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  await page.goto('http://localhost/');
  await page.click('[data-panel=catalog]');
  await page.click('[data-goal=breath]');
  await page.click('[data-breath=shake]');
  assert.ok(await page.isChecked('.shake-voice input'));
  await page.click('[data-posture=sit]');
  await page.click('.br-go');
  await page.waitForFunction(() => played.length === 1);
  await page.click('.br-go');
  const result = await page.evaluate(async () => {
    const { getLang, t } = await import('/js/i18n.js');
    const { sequences, cuesFor } = await import('/js/shake-motion.js');
    const { clipFor, prepareCue } = await import('/js/voice-clips.js');
    const copy = t('shaking');
    const ctx = new AudioContext();
    const gaps = new Map([[copy.invitation, 6]]);
    for (const row of sequences) for (const [phase, seconds] of row.entries()) {
      for (const seated of [true, false]) {
        const cues = cuesFor(phase, seconds, copy, seated);
        for (const [i, cue] of cues.entries()) {
          const gap = (cues[i + 1]?.at ?? seconds) - cue.at;
          gaps.set(cue.text, Math.min(gap, gaps.get(cue.text) ?? Infinity));
        }
      }
    }
    const overlaps = [];
    let seatedLength;
    for (const [text, gap] of gaps) {
      const file = clipFor(text);
      if (!file) throw new Error('Missing recording for ' + text);
      const { buffer, offset } = await prepareCue(ctx, file);
      if (text === copy.cues.arrive[1]) seatedLength = buffer.duration;
      const end = buffer.getChannelData(0).findLastIndex(x => Math.abs(x) > .0015);
      if (end < 0 || end / buffer.sampleRate - offset > gap) overlaps.push(text);
    }
    await ctx.close();
    return { lang: getLang(), overlaps, count: gaps.size, seatedLength, heard: played[0] };
  });
  assert.equal(result.lang, locale);
  assert.deepEqual(result.overlaps, []);
  assert.equal(result.heard, result.seatedLength);
  console.log(locale, result.count, 'decoded cues fit, seated recording played');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const languages = process.argv.slice(2);
    for (const locale of languages.length ? languages : ['en', 'de', 'es', 'fr', 'it', 'pt', 'sl'])
      await check(browser, locale);
  } finally { await browser.close(); }
})();
