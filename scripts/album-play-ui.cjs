// Play with the real album, using a disposable profile and no network.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname) });
  });
  await page.clock.install();
  await page.goto('http://localhost');
  await page.click('#dlg-safety-ok');
  const species = await page.evaluate(async () => {
    const { FIBBIES } = await import('./js/fibbies.js');
    const ids = [...FIBBIES.map(f => f.id), 'g_12p7', 'w_1'];
    const dex = Object.fromEntries(ids.flatMap(id => [1, 2, 3, 4].map(n => [id + '@' + n, 1])));
    localStorage.setItem('limber.profile', JSON.stringify({ dex, fibs: [{ k: 'hippy@1', at: 1 }] }));
    localStorage.setItem('limber.settings', JSON.stringify({ lang: 'sl', voice: false }));
    return ids;
  });
  await page.reload();
  await page.click('#btn-album');
  await page.click('[data-friends-filter=all]');
  const profile = () => page.evaluate(() => localStorage.getItem('limber.profile'));
  const before = await profile();
  const sheet = page.locator('#sheet-fib');
  const actor = page.locator('.fs-critter');
  const open = async () => {
    await page.click('.friends-tile[data-fib="hippy@1"]');
    await sheet.evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
  };
  await open();
  await page.getByRole('button', { name: 'Hippy · Poigraj se' }).waitFor();
  await page.waitForSelector('.fs-critter.hop');
  const center = async () => {
    const box = await actor.boundingBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const drag = async (dx, dy) => {
    const { x, y } = await center();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    await page.waitForFunction(() => document.querySelector('.fs-critter.held')?.style.transform.includes('translate'));
  };
  const returned = async () => {
    await page.waitForFunction(() => {
      const a = document.querySelector('.fs-critter');
      return !a.matches('.held,.hop') && !a.getAnimations().length && getComputedStyle(a).transform === 'none';
    });
    assert.ok(await sheet.isVisible());
  };

  // Catch a flip, hold longer than a whole idle interval, then re-grab on the way home.
  await actor.evaluate(a => {
    const flip = a.getAnimations().find(anim => anim.animationName === 'fs-hop');
    flip.pause();
    flip.currentTime = flip.effect.getTiming().duration * .52;
  });
  const peak = await center();
  await page.mouse.move(peak.x, peak.y);
  await page.mouse.down();
  assert.ok(Math.abs((await center()).y - peak.y) < 1, 'grabbing a flip keeps its height');
  await page.mouse.move(peak.x + 90, peak.y - 35, { steps: 4 });
  await page.clock.fastForward(13000);
  assert.equal(await actor.evaluate(a => a.getAnimations().length), 0);
  assert.ok((await center()).x > 255);
  await page.mouse.up();
  await drag(-55, 24);
  await page.mouse.up();
  await returned();
  await page.clock.fastForward(13000);
  await page.waitForSelector('.fs-critter.hop');
  await returned();
  for (const key of ['Enter', 'Space']) {
    await actor.press(key);
    assert.ok(await actor.evaluate(a => a.getAnimations().some(anim => anim.effect.getTiming().duration === 360)));
    await returned();
  }

  if (browser.browserType() === chromium) {
    // A real vertical touch on the character must not drag its containing sheet.
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
    const { x, y } = await center();
    for (const end of ['touchEnd', 'touchCancel']) {
      await touch('touchStart', { x, y });
      await touch('touchMove', { x, y: y + 145 });
      await touch('touchMove', { x: x - 80, y: y + 150 });
      await page.waitForFunction(() => document.querySelector('.fs-critter').getBoundingClientRect().x < 48);
      assert.equal(await sheet.evaluate(el => el.style.translate), '');
      await touch(end);
      await returned();
    }
    await touch('touchStart', { x: 25, y });
    await touch('touchMove', { x: 25, y: y + 160 });
    await touch('touchEnd');
    await sheet.waitFor({ state: 'hidden' });
    await open();
  }

  await drag(88, 30);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await returned();
  await page.mouse.up();
  await drag(-90, -40);
  await page.mouse.up();
  await page.clock.fastForward(13000);
  assert.equal(await actor.evaluate(a => a.getAnimations().length), 0);
  await returned();
  await page.evaluate(() => {
    window.motionReady = new Promise(resolve => matchMedia('(prefers-reduced-motion: reduce)')
      .addEventListener('change', () => resolve(true), { once: true }));
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => window.motionReady);
  await sheet.evaluate(el => Promise.all(el.getAnimations().map(anim => anim.finished)));
  await drag(90, 0);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await sheet.waitFor({ state: 'hidden' });

  // Exercise every original, a generated visitor and a legacy family. Switching
  // form while a hop runs must cancel it without writing to the collection.
  const played = await page.evaluate(async ids => {
    const sheet = document.querySelector('#sheet-fib');
    let count = 0;
    for (const id of ids) {
      document.querySelector('.friends-tile[data-fib^="' + id + '@"]').click();
      const actor = sheet.querySelector('.fs-critter');
      for (let n = 1; n <= 4; n++) {
        const key = id + '@' + n;
        sheet.querySelector('.fs-forms [data-fib="' + key + '"]').click();
        if (!sheet.open || actor.getAnimations().length || !actor.querySelector('svg')) throw Error(key);
        actor.click();
        if (actor.getAnimations().length !== 1) throw Error('missing hop ' + key);
        count++;
      }
      const closed = new Promise(resolve => sheet.addEventListener('close', resolve, { once: true }));
      sheet.close();
      await closed;
      if (actor.getAnimations().length || actor.childElementCount) throw Error('stale ' + id);
    }
    return count;
  }, species);
  assert.equal(played, species.length * 4);
  // Still Album tiles crop at the SVG viewport. Paint with an extra margin
  // so we can detect a lost wing tip, even on a rotated sleeping portrait.
  const cropped = await page.evaluate(async () => {
    const { FIBBIES, fibbie, MAX_STAGE } = await import('./js/fibbies.js');
    const { critterSVG } = await import('./js/critter.js');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const outside = [];
    for (const { id } of FIBBIES.filter(f => f.poses)) {
      for (let n = 1; n <= MAX_STAGE; n++) for (const sleeping of [false, true]) {
        const f = fibbie(id, n);
        const svg = new DOMParser().parseFromString(critterSVG(f, { sleeping }), 'text/html').querySelector('svg');
        const { x, y, width, height } = svg.viewBox.baseVal;
        const pad = 12;
        canvas.width = width + pad * 2;
        canvas.height = height + pad * 2;
        svg.setAttribute('viewBox', [x - pad, y - pad, canvas.width, canvas.height].join(' '));
        const img = new Image();
        img.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(svg));
        await img.decode();
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.clearRect(pad, pad, width, height);
        if (ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 50)) {
          outside.push([f.key, sleeping]);
        }
      }
    }
    return outside;
  });
  assert.deepEqual(cropped, []);
  assert.equal(await profile(), before);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed', played, 'forms, drag, idle flips, cancellation and keyboard');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
