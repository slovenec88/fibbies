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
    // Include a legacy seed, wide wrists, tall ears, mixed tails, tentacles,
    // tall antennae, a lantern, plumes and coral in the same portrait checks.
    const ids = [...FIBBIES.map(f => f.id), 'g8', 'g_12p7', 'g_dk', 'g_15', 'g_b',
      'w_0', 'w_b', 'w_2', 'w_5', 'w_9', 'w_1s', 'w_1m', 'w_n', 'w_mv', 'w_1fr',
      'g_1tc', 'g_lf', 'g_n6n', 'g_ao', 'w_28', 'w_c', 'w_p'];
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
  const cropped = await page.evaluate(async ids => {
    const { fibbie, MAX_STAGE } = await import('./js/fibbies.js');
    const { critterSVG } = await import('./js/critter.js');
    const { ornament } = await import('./js/ornaments.js');
    const { growth } = await import('./js/gems.js');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const paint = async svg => {
      const img = new Image();
      img.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(svg));
      await img.decode();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    const pixels = () => ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    // Count connected shapes, ignoring shadows and antialiasing at their edges.
    function pieces(minPixels = 1) {
      const data = pixels(), stride = canvas.width * 4;
      let count = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] < 128) continue;
        let area = 0;
        const stack = [i];
        while (stack.length) {
          const p = stack.pop();
          if (data[p] >= 128) {
            area++;
            data[p] = 0;
            stack.push(p - 4, p + 4, p - stride, p + stride);
          }
        }
        if (area >= minPixels) count++;
      }
      return count;
    }
    // Include the actual turn and Z offsets when rasterizing the sleeping SVG.
    const napStyles = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
      .filter(rule => rule.selectorText?.includes('.nap-')).map(rule => rule.cssText).join('\n');
    const checkedMarks = new Set();
    const outside = [];
    for (const id of ids) {
      for (let n = 1; n <= MAX_STAGE; n++) for (const sleeping of [false, true]) {
        const f = fibbie(id, n);
        const svg = new DOMParser().parseFromString(critterSVG(f, { sleeping }), 'text/html').querySelector('svg');
        const { x, y, width, height } = svg.viewBox.baseVal;
        const pad = 12;
        canvas.width = width + pad * 2;
        canvas.height = height + pad * 2;
        svg.setAttribute('viewBox', [x - pad, y - pad, canvas.width, canvas.height].join(' '));
        if (sleeping) {
          const style = document.createElementNS(svg.namespaceURI, 'style');
          style.textContent = napStyles;
          svg.prepend(style);
        }
        for (const turned of sleeping ? [false, true] : [false]) {
          svg.classList.toggle('nap-right', turned);
          await paint(svg);
          ctx.clearRect(pad, pad, width, height);
          if (pixels().some((v, i) => i % 4 === 3 && v > 50)) {
            outside.push([f.key, sleeping, turned]);
          }
          if (sleeping) {
            const dreams = svg.querySelector('.nap-dreams');
            const key = turned + dreams.outerHTML;
            if (checkedMarks.has(key)) continue;
            checkedMarks.add(key);
            const marks = svg.cloneNode(false);
            marks.append(svg.querySelector('style').cloneNode(true), dreams.cloneNode(true));
            // Some outlines are less than one unit apart at tile resolution.
            canvas.width *= 3;
            canvas.height *= 3;
            await paint(marks);
            if (pieces() !== 2) throw Error(`overlapping Zs on ${f.key}, turned=${turned}`);
            canvas.width = width + pad * 2;
            canvas.height = height + pad * 2;
          }
        }
        if (id === 'zmajcek' && Boolean(svg.querySelector('.dragon-flame')) !== (n === 4 && !sleeping)) {
          throw Error(`wrong flame on ${f.key}, sleeping=${sleeping}`);
        }
        if (id === 'quaddy') {
          const classicBand = svg.querySelector('rect[fill="#ff5d73"]');
          if (Boolean(classicBand) !== (n < 3)) throw Error('wrong headband on ' + f.key);
          if (!sleeping && n >= 3) {
            // Exclude the glow and glints. Each separate sun ray covers about
            // 50 pixels. The teammates, sun disk and wings must touch the figure.
            svg.replaceChildren(svg.querySelector(':scope > g'));
            await paint(svg);
            if (pieces(n === 4 ? 64 : 1) !== 1) throw Error('detached detail on ' + f.key);
          }
        }
        // Check the foreground in the original coordinates, before the nap rotation.
        // Noses, headwear, passengers and the flame must leave the entire eye visible.
        const band = !f.classic && f.genome.acc === 'headband';
        if (!sleeping && (band || (id === 'quaddy' && n >= 3) ||
          ['pljusk', 'zmajcek', 'flurry', 'jurcek', 'rosa', 'hippy', 'goldie', 'brli', 'zelod'].includes(id))) {
          const eyes = [...svg.querySelectorAll('.blink-eye ellipse')].map(e => e.outerHTML).join('');
          const front = band ? svg.querySelector('rect[fill="#ff5d73"]').parentElement.outerHTML
            : id === 'flurry' ? svg.querySelector('.carrot').outerHTML
            : f.genome.crystal ? growth(f.genome.crystal, n).front : ornament(id, n).front;
          svg.innerHTML = `<clipPath id="eyes">${eyes}</clipPath><g clip-path="url(#eyes)">${front}</g>`;
          await paint(svg);
          if (pixels().some((v, i) => i % 4 === 3 && v > 128)) throw Error('covered eye ' + f.key);
        }
        if (id === 'skarja' && n === 2) {
          // The two pincers should be the only pieces. Exclude the antennae
          // and shell, which can hide a gap between the kelp and the claw.
          svg.innerHTML = ornament(id, n, sleeping).front;
          await paint(svg);
          if (pieces() !== 2) throw Error(`detached kelp on ${f.key}, sleeping=${sleeping}`);
        }
      }
    }
    return outside;
  }, species);
  assert.deepEqual(cropped, []);
  assert.equal(await profile(), before);
  assert.deepEqual(errors, []);
  console.log(browser.browserType().name(), 'passed', played, 'forms, drag, idle flips, cancellation and keyboard');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
