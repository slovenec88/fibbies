// Check decoded audio lengths against complete breathing cycles, including offline exports.
const { chromium } = require('playwright-core');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 }, locale: 'en',
      offline: !!process.env.FILE, serviceWorkers: 'block' });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (!process.env.FILE) await page.route('http://localhost/**', route => {
      const file = new URL(route.request().url()).pathname;
      return route.fulfill({ path: path.join(__dirname, '..', file === '/' ? 'index.html' : file) });
    });
    await page.addInitScript(() => {
      localStorage.setItem('fibbies.safety-seen', '1');
      window.notes = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration > 5) notes.push(this.buffer.duration);
        if (this.buffer?.duration > 15.5) window.boxAudio = this.buffer;
        return start.apply(this, args);
      };
    });
    await page.goto(process.env.FILE || 'http://localhost/');
    const click = selector => page.click(selector);
    const shot = async name => {
      if (process.env.SHOTS) await page.screenshot({path: path.join(process.env.SHOTS, name + '.png')});
    };
    await click('[data-panel=catalog]');
    await click('[data-goal=breath]');
    for (const [id, steady, slower] of [['hum', 10, 12], ['slow', 6, 10], ['long', 10, 15], ['box', 16, 24]]) {
      await click('[data-breath=' + id + ']');
      const hum = id === 'hum';
      const selected = hum ? 'slower' : 'steady';
      assert.equal(await page.getAttribute('[data-pace=' + selected + ']', 'aria-pressed'), 'true');
      if (hum) {
        assert.deepEqual(await page.locator('.lengths b').allTextContents(), ['2:00', '5:00', '10:00', '15:00']);
        await shot('humming');
      }
      assert.ok(await page.isChecked('.br-switch input'));
      assert.equal(await page.locator('.lengths:visible').count(), 1);
      assert.equal(await page.locator('.br-audio, .br-preview, [data-guide]').count(), 0);
      for (const [pace, duration] of [['steady', steady], ['slower', slower]]) {
        await click('[data-pace=' + pace + ']');
        if (id === 'box') {
          const side = duration / 4;
          assert.deepEqual(await page.locator('.br-card .stat-pill').allTextContents(),
            ['Breathe in', 'Hold', 'Breathe out', 'Hold'].map(label => label + ' ' + side + 's'));
          await shot('box-setup');
        }
        await page.evaluate(() => { notes.length = 0; });
        await click('.br-go');
        await page.waitForFunction(() => notes.length > 0);
        assert.ok(await page.evaluate(d => Math.abs(notes[0] - d) < .1, duration));
        if (id === 'box') {
          if (pace === 'steady') {
            await page.waitForFunction(() => document.querySelector('#br-guide').textContent.includes('Breathe out when'), null, {timeout: 6000});
            await shot('box-hold');
            await page.waitForFunction(() => document.querySelector('#br-guide').textContent.includes('Breathe in when'), null, {timeout: 10000});
          }
          // A replay of the plucks during either hold can sound like an extra breath.
          const levels = await page.evaluate(() => {
            const a = boxAudio.getChannelData(0), part = Math.round(a.length / 4);
            return [0, 1, 2, 3].map(i => {
              const middle = a.slice(Math.round((i + .35) * part), Math.round((i + .85) * part));
              return Math.sqrt(middle.reduce((sum, x) => sum + x*x, 0) / middle.length);
            });
          });
          assert.ok(levels[0] > .002 && levels[2] > .002);
          assert.ok(levels[1] < .0002 && levels[3] < .0002);
        }
        if (hum && pace === 'slower') {
          await page.waitForFunction(() => document.querySelector('#br-action').textContent === 'Hum softly', null, {timeout: 7500});
          await shot('hum-exhale');
        }
        await click('.br-skip');
        await click('.br-skip');
      }
      if (hum) {
        await click('.br-switch input');
      }
      await click('.br-x');
      await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
    }
    await click('[data-breath=focus]');
    await click('.br-switch input');
    await click('.br-x');
    assert.doesNotMatch(await page.innerText('[data-breath=focus]'), /bell/i);
    if (!process.env.FILE) {
      await page.reload();
      await page.route('**/petalbox6.mp3', route => route.abort());
      await click('[data-panel=catalog]');
      await click('[data-goal=breath]');
      await click('[data-breath=box]');
      await click('.br-go');
      await page.waitForFunction(() => document.querySelector('#br-guide').textContent.includes('Sound unavailable'));
      assert.equal(await page.getAttribute('#breathe', 'data-state'), 'play');
    }
    assert.deepEqual(errors, []);
    console.log('Passed both tracks per exercise, independent guidance and four humming lengths');
  } finally { await browser.close(); }
})();
