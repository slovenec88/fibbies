// Run with Playwright Core and CHROMIUM_PATH. The app skips SW installation on 127.0.0.1.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');
const sl = require('../voice/sl/index.json');
const host = '127.0.0.2';
const types = {
  html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json',
  wav: 'audio/wav', mp3: 'audio/mpeg', ogg: 'audio/ogg', webmanifest: 'application/manifest+json', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png',
};

// Hold the worker until the first spoken cue is requested, as on a slow first install.
let release, update = false, indexUnavailable = false;
const firstCue = new Promise(resolve => { release = resolve; });
const server = http.createServer(async (req, res) => {
  const pathname = req.url.split('?')[0];
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  try {
    if (!/^(index\.html|sw\.js|styles\.css|friends\.css|manifest\.webmanifest|(?:js|icons|fonts|voice\/sl)\/[\w./-]+)$/.test(file)
        || file.includes('..')) return res.writeHead(404).end();
    if (file === 'sw.js') await firstCue;
    if (file === 'voice/sl/index.json' && indexUnavailable) return res.writeHead(503).end();
    if (file === 'voice/sl/' + sl.Vdih) release();
    const body = await fs.readFile(path.join(__dirname, '..', file));
    if (update && file === 'index.html') {
      return res.writeHead(200, { 'Content-Type': types.html, 'Cache-Control': 'no-store' })
        .end(body.toString().replace('</head>', '<meta name="next-release"></head>'));
    }
    if (update && file === 'sw.js') {
      return res.writeHead(200, { 'Content-Type': types.js, 'Cache-Control': 'no-store' })
        .end(body.toString().replace(/const VERSION = .*;/, "const VERSION = 'fibbies-next';"));
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file).slice(1)], 'Cache-Control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});

async function run(browser) {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, host, ok));
  const origin = 'http://' + host + ':' + server.address().port;
  const context = await browser.newContext({ locale: 'sl' });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(2026, 11, 28, 12));
  await page.context().route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  await page.addInitScript(() => localStorage.setItem('fibbies.safety-seen', '1'));
  await page.goto(origin);
  await page.click('[data-panel=catalog]');
  await page.click('[data-goal=breath]');
  await page.evaluate(() => Promise.all(['unrelated-cache', 'fibbies-v1'].map(key => caches.open(key))));
  await page.click('[data-breath=slow]');
  await page.evaluate(async () => {
    const { hasClips, clipFor } = await import('./js/voice-clips.js');
    if (await hasClips()) await fetch(clipFor('Vdih'));
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const ready = await page.evaluate(async count => {
    const cache = await caches.open('fibbies-voice');
    for (let i = 0; i < 120; i++) {
      if ((await cache.keys()).filter(r => r.url.endsWith('.ogg')).length === count) return true;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    return false;
  }, new Set(Object.values(sl)).size);
  assert.ok(ready, 'the first voice request should warm the cache after installation');

  assert.ok(await page.evaluate(() => caches.has('unrelated-cache')));
  assert.equal(await page.evaluate(() => caches.has('fibbies-v1')), false);
  indexUnavailable = true;
  assert.equal(await page.evaluate(async () => {
    const response = await fetch('/voice/sl/index.json');
    return (await response.json()).Vdih;
  }), sl.Vdih, 'temporary server errors should use the cached voice index');
  indexUnavailable = false;

  // An old workout may still write its profile. Do not mix versions across tabs.
  const other = await page.context().newPage();
  await other.goto(origin);
  const originalWorker = context.serviceWorkers()[0];
  update = true;
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await reg.update();
    window.upgrade = reg.installing || reg.waiting;
  });
  await page.waitForFunction(() => window.upgrade?.state === "installed", null, { timeout: 10000 });
  await other.goto(origin + '/index.html?source=bookmark');
  assert.equal(await other.locator('meta[name=next-release]').count(), 0, 'index.html must use the active shell while an update waits');
  await other.close();
  assert.ok(await page.evaluate(async () => !!(await navigator.serviceWorker.ready).waiting));

  server.close();
  server.closeAllConnections();
  await page.context().setOffline(true);
  const served = new Set();
  page.on('response', r => {
    if (r.ok() && r.fromServiceWorker()) served.add(new URL(r.url()).pathname);
  });
  await page.reload();
  await page.click('[data-panel=catalog]');
  await page.click('[data-goal=breath]');
  await page.waitForSelector('[data-breath=slow]');
  const decoded = await page.evaluate(async () => {
    const { hasClips, clipFor, prepareCue } = await import('./js/voice-clips.js');
    if (!await hasClips()) return [];
    const ctx = new AudioContext();
    const durations = [];
    for (const word of ['Vdih', 'Izdih', 'Zadrži']) durations.push((await prepareCue(ctx, clipFor(word))).buffer.duration);
    await ctx.close();
    return durations;
  });
  await page.click('[data-breath=slow]');
  assert.ok(await page.isChecked('.br-switch input'));
  await page.evaluate(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.tones = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 3) window.tones.push(this.playbackRate.value);
      return start.apply(this, args);
    };
  });
  await page.click('.br-go');
  await page.waitForFunction(() => window.tones.length > 0);
  await page.click('.br-x');
  await page.click('[data-panel=today]');
  await page.locator('.mission').first().click();
  await page.waitForSelector('#dt-start .launch-buddy');
  await page.press('#dt-start', 'Enter');
  await page.waitForSelector('#view-player.active .world.wide[data-region=cave] .vista img');
  await page.locator('#pl-stage .world img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
  for (const url of ['/', '/js/camp.js', '/js/launch.js', '/js/breathing.js', '/js/breath-patterns.js', '/js/level-meter.js', '/js/habitats.js',
    '/js/garden.js', '/js/cave.js', '/js/gems.js', '/js/ornaments.js', '/js/camera.js',
    '/voice/sl/index.json', '/voice/sl/' + sl.Vdih, '/voice/sl/' + sl.Izdih, '/voice/sl/' + sl.Zadrži]) assert.ok(served.has(url), url);
  assert.ok(decoded.length === 3 && decoded.every(d => d > 0));
  // Closing the final client lets the waiting worker take over even offline.
  // page.close() can resolve before Chromium has detached the last controlled client.
  const worker = context.serviceWorkers().find(w => w !== originalWorker);
  assert.ok(worker, 'the waiting worker should be running');
  const activated = worker.evaluate(() => new Promise(resolve => {
    self.addEventListener('activate', () => resolve(true), { once: true });
  }));
  await worker.evaluate(() => true); // ensure the listener is installed before closing
  await page.close();
  await Promise.race([activated, new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Offline worker did not activate')), 10000).unref())]);
  const next = await context.newPage();
  await next.goto(origin + '/index.html');
  assert.equal(await next.locator('meta[name=next-release]').count(), 1);
  await next.waitForSelector('#btn-album');
  assert.ok(await next.evaluate(() => caches.has('fibbies-voice')));
  console.log('Offline after one visit: app, breathing, habitats, inline progress and all three Slovenian cues passed');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); }
  finally {
    release();
    if (server.listening) server.close();
    await browser.close();
  }
})();
