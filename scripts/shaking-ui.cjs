// Exercise the complete practice with a controllable monotonic clock.
const { chromium, firefox } = require('playwright-core');
const path = require('node:path');
const assert = require('node:assert/strict');

async function run(browser, width, height, seated, reduced) {
  const page = await browser.newPage({ locale: process.env.FILE ? 'sl' : 'en', viewport: { width, height },
    reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: seated ? 'dark' : 'light', serviceWorkers: 'block' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (!process.env.FILE) await page.route('http://localhost/**', route => {
    const file = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(__dirname, '..', file === '/' ? 'index.html' : file) });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    if (innerWidth === 390 && !localStorage.getItem('limber.settings'))
      localStorage.setItem('limber.settings', JSON.stringify({ shakeMusic: false, shakeGuidance: 'silent' }));
    window.lines = [];
    if (window.speechSynthesis) speechSynthesis.speak = u => { if (u.text.trim()) lines.push(u.text); };
    window.score = [];
    window.recordings = [];
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (...args) {
      const pending = decode.apply(this, args);
      pending.then(b => { if (b.duration > 75) window.movementReady = true; }, () => {});
      return pending;
    };
    const playSource = AudioBufferSourceNode.prototype.start;
    const stopSource = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!this.loop && this.buffer?.duration > .2) {
        if (Math.abs(this.buffer.duration - 3.8) < .001) notes++;
        else recordings.push(this);
      }
      if (this.loop) score.push({ node: this, duration: this.buffer.duration, offset: args[1] });
      return playSource.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const current = score.find(x => x.node === this);
      if (current) current.stopped = true;
      return stopSource.apply(this, args);
    };
    window.notes = 0;
  });
  await page.goto(process.env.FILE || 'http://localhost/');
  const click = s => page.click(s);
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({path: path.join(process.env.SHOTS, width + '-' + name + '.png')});
  };
  await click('[data-panel=catalog]');
  await click('[data-goal=breath]');
  await click('[data-breath=shake]');
  await page.evaluate(() => {
    let extra = 0;
    const now = performance.now.bind(performance);
    performance.now = () => now() + extra;
    const raf = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    window.pendingTicks = new Set();
    window.requestAnimationFrame = f => {
      const id = raf(t => { pendingTicks.delete(id); f(t + extra); });
      if (f.name === 'tick') pendingTicks.add(id);
      return id;
    };
    window.cancelAnimationFrame = id => { pendingTicks.delete(id); cancel(id); };
    window.jump = s => { extra += s * 1000; };
  });
  assert.equal((await page.innerText('.br-go')).split(' ').at(-1), '6:20');
  for (const [i, time] of ['3:00','6:20','14:00','20:00'].entries()) {
    await click('[data-length="' + i + '"]');
    assert.equal((await page.innerText('.br-go')).split(' ').at(-1), time);
  }
  await click('[data-length="0"]');
  if (seated) await click('[data-posture=sit]');
  await shot('setup');
  await click('.shake-dim');
  assert.equal(await page.getAttribute('.shake-dim','aria-pressed'), 'true');
  if (seated) assert.equal(await page.locator('.shake-stage .fig-chair:visible').evaluate(el =>
    getComputedStyle(el).stroke), 'rgb(136, 136, 136)');
  await click('.shake-dim');
  assert.equal(await page.isVisible('.shake-demo'), !reduced);
  if (!reduced) {
    await click('.shake-demo');
    if (width === 390 && !process.env.BROWSER) {
      assert.equal(await page.isChecked('.shake-voice input'), false);
      await page.waitForFunction(() => score.some(s => !s.stopped));
    }
    await page.evaluate(() => jump(4));
    await page.waitForTimeout(100);
    await click('.shake-demo');
    assert.equal((await page.innerText('.br-go')).split(' ').at(-1), '3:00');
  }
  assert.equal(await page.locator('.shake-stage .fig-chair:visible').count(), Number(seated));
  assert.equal(await page.evaluate(() => document.querySelector('#breathe').scrollWidth <= document.querySelector('#breathe').clientWidth), true);
  if (width === 390 && !process.env.BROWSER) {
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key !== 'limber.settings') return set.call(this, key, value);
        Storage.prototype.setItem = set;
        throw new DOMException('Full', 'QuotaExceededError');
      };
    });
    await click('.shake-voice input');
    assert.equal(await page.isChecked('.shake-voice input'), false);
    assert.ok(await page.isVisible('.br-title [role=alert]'));
    await page.check('.shake-voice input');
    await page.evaluate(() => { score.length = 0; });
    await click('.br-go');
    await page.waitForFunction(() => recordings.length === 1);
    await page.evaluate(() => recordings[0].context.suspend());
    await page.waitForSelector('#breathe[data-state=pause]');
    await click('.br-go');
    await click('.shake-next');
    await page.waitForFunction(() => score.length === 1 && recordings.length === 2);
    assert.equal(await page.evaluate(() => lines.length), 0);
    assert.ok(await page.evaluate(() => Math.abs(score[0].duration - 44 * 240 / 162) < .2));
    const spoken = await page.evaluate(() => recordings.length);
    await page.evaluate(() => score[0].node.context.suspend());
    await page.waitForSelector('#breathe[data-state=pause]');
    await click('.br-go');
    await page.waitForFunction(() => score.length === 2);
    assert.equal(await page.evaluate(() => recordings.length), spoken);
    await page.evaluate(() => { score.shift(); jump(5); });
    await page.waitForTimeout(100);
    await click('.br-go');
    assert.ok(await page.evaluate(() => score[0].stopped));
    await click('.br-go');
    await page.waitForFunction(() => score.length === 2);
    assert.ok(await page.evaluate(() => score[1].offset >= 5));
    await click('.shake-next');
    assert.ok(await page.evaluate(() => score.every(s => s.stopped)));
    await page.waitForFunction(() => window.movementReady);
    await page.evaluate(() => jump(18));
    await page.waitForFunction(() => document.querySelector('.shake-caption').textContent === 'Let the music move you.');
    await click('.shake-next');
    await page.waitForFunction(() => score.length === 3);
    assert.ok(await page.evaluate(() => Math.abs(score[2].duration - 36 * 240 / 108) < .2));
    await click('.shake-end');
    assert.ok(await page.evaluate(() => score.every(s => s.stopped)));
    await click('.shake-end');
    await page.uncheck('.shake-voice input');
    const before = await page.evaluate(() => [recordings.length, notes, lines.length]);
    await click('.br-go');
    await click('.shake-next');
    await page.waitForFunction(() => score.length === 4);
    assert.ok(await page.evaluate(() => score[3].duration === score[0].duration));
    await click('.shake-next');
    assert.ok(await page.evaluate(() => score.every(s => s.stopped)));
    await click('.shake-next');
    await page.waitForFunction(() => score.length === 5);
    assert.ok(await page.evaluate(() => score[4].duration === score[2].duration));
    if (!process.env.FILE) assert.equal(await page.evaluate(() => pendingTicks.size), 1);
    assert.deepEqual(await page.evaluate(() => [recordings.length, notes, lines.length]), before);
    await click('.shake-end');
    await click('.shake-end');
    await page.check('.shake-voice input');
  }
  const audio = width === 390 && !process.env.FILE && !process.env.BROWSER;
  assert.equal(await page.locator('#breathe input[type=file], .shake-preview, .shake-music, .shake-audio').count(), 0);
  await click('.br-go');
  const advance = async seconds => {
    await page.evaluate(s => jump(s), seconds);
    await page.waitForTimeout(100);
  };
  await advance(20);
  await advance(15);
  await advance(4);
  await shot('shake');
  const pose = () => page.locator('.shake-stage .fig-torso').getAttribute('d');
  const before = await pose();
  if (reduced) {
    await page.waitForTimeout(300);
    assert.equal(await pose(), before);
  } else {
    await page.waitForFunction(d => document.querySelector('.shake-stage .fig-torso').getAttribute('d') !== d, before);
  }
  if (audio) {
    await page.waitForFunction(() => score.some(s => !s.stopped));
    assert.ok((await page.evaluate(() => recordings.length)) >= 3);
  }
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await page.getAttribute('#breathe','data-state'), 'pause');
  if (audio) assert.equal(await page.evaluate(() => score.every(s => s.stopped)), true);
  const time = await page.innerText('#br-count');
  await advance(70);
  assert.equal(await page.innerText('#br-count'), time);
  await page.uncheck('.shake-voice input');
  assert.ok(await page.locator('#breathe').evaluate(el => el.scrollHeight <= el.clientHeight + 1));
  assert.ok(await page.locator('.shake-end').evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  await click('.br-go');
  await click('.shake-next');
  assert.equal(await page.innerText('#br-action'), 'Be still');
  const still = await pose();
  await advance(-.25);
  assert.equal(await page.innerText('#br-action'), 'Be still');
  await advance(3);
  assert.equal(await pose(), still);
  if (audio) {
    assert.equal(await page.evaluate(() => score.every(s => s.stopped)), true);
    assert.equal(await page.evaluate(() => notes), 0);
  }
  await click('.shake-next');
  await advance(4);
  await shot('dance');
  await click('.br-go');
  assert.equal(await page.isChecked('.shake-voice input'), false);
  const notes = await page.evaluate(() => window.notes);
  await click('.br-go');
  await advance(47);
  const sceneHeight = await page.locator('.br-scene').evaluate(el => el.offsetHeight);
  await advance(30);
  assert.ok(await page.locator('.br-scene').evaluate(el => el.offsetHeight) <= sceneHeight + 1);
  assert.equal(await page.getAttribute('#breathe','data-state'), 'done');
  assert.equal(await page.evaluate(() => window.notes), notes);
  await shot('done');
  await click('.shake-end');
  await click('.br-go');
  await click('.shake-end');
  await click('.br-go');
  await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
  assert.equal(await page.evaluate(() => localStorage.getItem('limber.history')), null);
  if (audio) {
    await page.route('**/*.mp3', route => route.abort());
    await page.route('**/*.ogg', route => route.abort());
    await page.reload();
    await click('[data-panel=catalog]');
    await click('[data-goal=breath]');
    await click('[data-breath=shake]');
    await page.check('.shake-voice input');
    await click('.br-go');
    for (let i = 0; i < 3; i++) await click('.shake-next');
    await page.waitForFunction(() => lines.some(line => line.includes('a little sway')));
    await click('.br-go');
    await click('.br-go');
    await page.waitForSelector('.br-title [role=alert]:visible');
    assert.equal(await page.evaluate(() => lines.filter(line => line.includes('a little sway')).length), 1);
    await click('.br-x');
    await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
  }
  await click('[data-breath=box]');
  assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), '1:04');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, height, seated ? 'seated' : 'standing', 'passed');
}
(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() :
    await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const args of [[390,844,false,false],[360,740,true,false],[320,568,false,true],
      [768,1024,true,false],[720,390,false,false],[568,320,false,false],[375,667,true,false],[1280,800,false,false]]) {
      await run(browser, ...args);
      if (process.env.FILE) break;
    }
  } finally { await browser.close(); }
})();
