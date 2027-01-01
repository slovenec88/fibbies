// Run with Playwright Core and CHROMIUM_PATH. No real user data or network requests.
const assert = require('node:assert/strict');
const path = require('node:path');
const finishWorkout = require('./finish-workout.cjs');
const { chromium } = require('playwright-core');

// A correctly labelled habitat can still be blank if an SVG image failed to load.
async function landscape(page, selector, habitat, wide) {
  const scene = page.locator(selector + ' .world');
  assert.equal(await scene.getAttribute('data-region'), habitat);
  assert.equal(await scene.evaluate(el => el.classList.contains('wide')), wide);
  assert.ok(await scene.locator('.vista img').isVisible(), selector);
  await scene.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
}

// Check elapsed time and a mid-hold pause without depending on network or wall time.
async function interruptions(page) {
  const result = await page.evaluate(async () => {
    const frame = window.requestAnimationFrame;
    let next, time = 0;
    window.requestAnimationFrame = fn => fn.name === 'tick' ? (next = fn, 0) : frame(fn);
    performance.now = () => time;
    const advance = ms => next(time = ms);
    const tap = selector => document.querySelector(selector).click();
    try {
      tap('[data-breath=box]');
      tap('.br-go');
      for (const ms of [500, 4000, 8000, 12000, 13000]) advance(ms);
      const hold = document.querySelector('.br-steps [aria-current]').textContent;
      tap('.br-go');
      tap('.br-skip');
      const elapsed = document.querySelector('#br-count').textContent;
      tap('.br-skip');
      tap('.br-go');
      advance(17000);
      tap('.br-go');
      tap('.br-go');
      const resumed = document.querySelector('.br-steps [aria-current]').textContent;
      advance(81000);
      const total = document.querySelector('#br-count').textContent;
      tap('.br-x');
      return { hold, elapsed, resumed, total };
    } finally {
      window.requestAnimationFrame = frame;
      delete performance.now;
    }
  });
  assert.notEqual(result.hold, result.resumed);
  assert.equal(result.elapsed, '0:13');
  // Resuming on a fresh inhale can repeat a partial cycle. The finish clock
  // and history both cap practice credit at the selected duration.
  assert.equal(result.total, '1:04');
  await page.waitForFunction(() => localStorage.getItem('limber.history'));
  assert.equal(await page.evaluate(() => JSON.parse(localStorage['limber.history']).at(-1).secs), 64);
  await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
}

async function goalLaunches(page) {
  for (let i = 0; i < 4; i++) {
    await page.emulateMedia({ reducedMotion: i === 1 ? 'reduce' : 'no-preference' });
    await page.evaluate(broken => {
      window.flights = 0;
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        if (this.parentElement?.classList.contains('launch-flight') && this.localName === 'svg') {
          window.flights++;
          const icon = document.querySelector('.launch-buddy').getBoundingClientRect();
          window.launchOffset = Math.abs(parseFloat(this.parentElement.style.top) - icon.y);
          window.iconHeight = icon.height;
          if (broken) throw Error('animation unavailable');
        }
        return animate.apply(this, args);
      };
    }, i === 2);
    const goal = ['before', 'strength', 'after', 'evening'][i];
    await page.click('[data-goal="' + goal + '"]');
    const card = page.locator('.widePick');
    const id = await card.getAttribute('data-open');
    const minutes = parseInt(await card.locator('.rc-dur').innerText(), 10);
    await card.click();
    await page.waitForSelector('#dt-start');
    assert.ok(page.url().endsWith('#/r/' + id));
    const [min, sec] = (await page.innerText('#dt-time')).split(':').map(Number);
    assert.equal(Math.round(min + sec / 60), minutes);
    const title = id.startsWith('top5-')
      ? ['Ogrevanje pred vadbo', 'Vaje za moč', 'Raztezanje po vadbi', 'Večerna sprostitev'][i]
      : await page.innerText('.detail-hero h1');
    if (i === 0) {
      const button = page.locator('#dt-start');
      const start = await button.boundingBox();
      const box = await page.locator('.launch-caption').boundingBox();
      await button.tap({ position: { x: box.x + box.width / 2 - start.x, y: box.y + box.height / 2 - start.y } });
    } else await page.press('#dt-start', 'Enter');
    await page.waitForSelector('#pl-next');
    assert.ok(page.url().endsWith('#/play/' + id));
    assert.equal(await page.innerText('#pl-routine'), title);
    assert.equal(await page.evaluate(() => window.flights), i === 1 ? 0 : 1);
    if (i !== 1) assert.ok(await page.evaluate(() => window.launchOffset < 40 && window.iconHeight > 0));
    await page.waitForSelector('.launch-flight, #zoom, #view-detail[inert]', { state: 'detached' });
    await page.goto('http://localhost/?test=' + i);
    await page.waitForSelector('.places');
  }
}


async function run(browser) {
  const habitats = new Set();
  const cases = [
    ['sl', 'top5-evening', 'evening'],
    ['fr', 'top5-after', 'after'],
    ['it', 'top5-after', 'after'],
    ['de', 'top5-before', 'before'],
    ['it', 'two-minute', 'quick'],
    ['pt', 'top5-strength', 'strength'],
    ['es', 'hiit-starter', 'hiit'],
    ['en', 'hiit-tabata', 'hiit'],
  ];
  for (const [index, [locale, id, zone]] of cases.entries()) {
    const page = await browser.newPage({
      locale,
      hasTouch: true,
      viewport: { width: locale === 'sl' ? 390 : 320, height: locale === 'sl' ? 844 : 640 },
      colorScheme: ['de', 'fr', 'pt'].includes(locale) ? 'dark' : 'light',
      reducedMotion: locale === 'en' ? 'reduce' : 'no-preference',
      serviceWorkers: 'block',
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e));
    await page.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== 'http://localhost' || u.pathname.startsWith('/voice/')) return route.abort();
      return route.fulfill({ path: path.join(__dirname, '..', u.pathname === '/' ? 'index.html' : u.pathname) });
    });
    await page.addInitScript(() => {
      localStorage.setItem('fibbies.safety-seen', '1');
      localStorage.setItem('limber.settings', '{"voice":false}');
    });
    const shot = async (label) => {
      if (process.env.SHOTS)
        await page.screenshot({ path: path.join(process.env.SHOTS, 'zen-' + locale + '-' + label + '.png') });
    };
    const click = (sel) => page.locator(sel).click();
    const progress = () =>
      page.evaluate(() => ['limber.history', 'limber.profile'].map((k) => localStorage.getItem(k)));
    // One date for each of the eight habitats.
    await page.addInitScript(day => {
      // Only offset the calendar. The breathing tests control performance.now independently.
      let offset = new Date(2026, 11, day, 12).getTime() - Date.now();
      window.nextWorkoutDay = () => { offset += 86400000; };
      window.Date = class extends Date {
        constructor(...args) { super(...(args.length ? args : [Date.now()])); }
        static now() { return super.now() + offset; }
      };
    }, 1 + index);
    await page.goto('http://localhost/');
    const habitat = await page.getAttribute('.meadow', 'data-place');
    await landscape(page, '.meadow', habitat, false);
    const scene = await page.locator('.meadow').boundingBox();
    assert.deepEqual([scene.x, scene.y, scene.width], [0, 0, page.viewportSize().width], habitat);
    assert.ok(scene.height > scene.width / 2, habitat + ' needs room for the close-up');
    if (habitat === 'jungle' || habitat === 'glade') {
      const water = page.locator('.meadow .life :is(.rings, .splash)');
      assert.ok(await water.count() > 0);
      const toggle = () => page.locator('#set-calm').evaluate(input => input.click());
      await toggle();
      assert.ok(await water.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '0')));
      await toggle();
      if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)) {
        // Sample the ripples at their peaks and after the last fade in Normal.
        assert.ok(await water.evaluateAll(nodes => nodes.every(node => {
          const [a] = node.getAnimations();
          if (!a) return false;
          const peak = a.effect.getKeyframes().find(frame => Number(frame.opacity) > .7);
          if (!peak) return false;
          a.pause();
          // A negative delay can skip the first peak. Sample the final cycle.
          const { endTime, duration } = a.effect.getComputedTiming();
          a.currentTime = endTime - duration * (1 - peak.computedOffset);
          const visible = Number(getComputedStyle(node).opacity) > .7;
          a.finish();
          return visible && getComputedStyle(node).opacity === '0';
        })));
      }
    }
    await click('#prize');
    assert.equal(await page.getAttribute('.trail-note', 'data-place'), habitat);
    await click('#sheet-home .sheet-done');
    assert.ok(await page.isVisible('#mine'));
    const titles = { sl: 'Umirjanje', de: 'Achtsamkeit', en: 'Mindfulness', es: 'Atención plena',
      fr: 'Pleine conscience', it: 'Mindfulness', pt: 'Atenção plena' };
    assert.equal(await page.innerText('[data-goal=breath] b'), titles[locale]);
    await click('[data-goal=breath]');
    assert.ok(await page.locator('[data-breath=slow]').first().evaluate(b => b.scrollWidth <= b.clientWidth + 1));
    if (locale === 'sl') {
      await click('[data-panel=today]');
      await goalLaunches(page);
      await click('[data-goal=breath]');
      await interruptions(page);
      // Reusing the dialog before its queued close event used to leave a blank modal.
      await page.evaluate(() => {
        const hub = document.querySelector('[data-breath=slow]');
        hub.click();
        document.querySelector('.br-x').click();
        hub.click();
      });
      await page.waitForFunction(() => {
        const dialog = document.querySelector('#breathe');
        return !dialog.open && !dialog.onclose;
      });
    }
    // The interruption check completes a qualifying box session before the short exits.
    const before = await progress();
    const practices = locale === 'sl' ? 1 : 0;
    assert.equal((JSON.parse(before[0]) ?? []).length, practices);
    assert.equal(JSON.parse(before[1])?.pendingChests?.length ?? 0, practices);
    assert.equal(await page.locator('#hits [data-breath]:not(.widePick)').count(), 6);
    const dark = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    const blue = dark ? 'oklch(0.37 0.085 262)' : 'oklch(0.9 0.07 262)';
    for (const [mode, time, seconds] of [['hum', '5:00', [5, 7]], ['slow', '5:00', [3, 3]], ['long', '5:00', [4, 6]], ['box', '1:04', [4, 4, 4, 4]]]) {
      const card = page.locator('#hits .routine-card:not(.widePick)[data-breath="' + mode + '"]');
      const colors = await card.locator('.rc-thumb, .rc-dur').evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backgroundColor));
      if (await card.evaluate(b => b.classList.contains('widePick'))) {
        assert.equal(await card.locator('.mount').evaluate(el => getComputedStyle(el).backgroundColor), blue);
      } else assert.deepEqual(colors, [blue, blue]);
      const badge = card.locator('.rc-dur');
      assert.equal(await badge.innerText(), (mode === 'box' ? '1' : '5') + '\nmin');
      const name = await card.locator('.rc-title, .intro b').innerText();
      await card.click();
      assert.equal(await page.getAttribute('.br-card', 'data-zen'), habitat);
      if (mode === 'slow') await landscape(page, '.br-scene', habitat, true);
      assert.equal(await page.innerText('#br-heading'), name);
      assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), time);
      assert.equal(await page.locator('[data-pace]:visible').count(), 2);
      assert.deepEqual(await page.locator('.br-steps b').evaluateAll(nodes => nodes.map(n => parseInt(n.textContent))), seconds);
      await shot(mode);
      await click('.br-go');
      await click('.br-go');
      assert.equal(await page.locator('.br-steps [aria-current]').count(), 0);
      await click('.br-go');
      assert.equal(await page.locator('.br-steps [aria-current]').count(), 1);
      await click('.br-skip');
      await click('.br-skip'); // replay
      assert.equal(await page.innerText('.lengths [aria-pressed=true] b'), time);
      await click('.br-x');
      await page.waitForFunction(() => !document.querySelector('#breathe').onclose);
    }
    assert.deepEqual(await progress(), before);
    await page.evaluate((id) => {
      location.hash = '#/r/' + id;
    }, id);
    await page.waitForSelector('.detail-hero[data-zen="' + habitat + '"]');
    await landscape(page, '.detail-hero', habitat, false);
    assert.equal(await page.getAttribute('html', 'lang'), locale);
    const eligible = ['after', 'evening'].includes(zone);
    assert.equal(await page.locator('#zen-check').count(), eligible ? 1 : 0);
    if (eligible) await page.check('#zen-check');
    await click('.mr-thumb >> nth=0');
    await page.waitForSelector('#move-preview-fig[data-zen="' + habitat + '"] .zen-bg');
    await click('#move-preview-close');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.launch-buddy').click({ trial: true });
    // Squats, bridges and other dynamic moves show the pose without a hip-height marker.
    assert.equal(await page.locator('.move-list .motion-guide').count(), 0);
    await shot('detail');
    const box = await page.locator('.launch-buddy').boundingBox(),
      x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    habitats.add(habitat);
    const disc = await page.locator('.play-disc').boundingBox();
    assert.ok(Math.abs(disc.x + disc.width / 2 - x) < 2);
    assert.equal(await page.innerText('.launch-hint'), await page.evaluate(async () => (await import('/js/i18n.js')).t('start')));
    await page.mouse.click(box.x + box.width + 32, y); // Empty space next to the mascot.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 70);
    await page.mouse.up();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForSelector('#dt-start[data-step]');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.mouse.up();
    assert.equal(await page.locator('#dt-start.dragging, #dt-start[data-step], .launch-flight, #zoom').count(), 0);
    assert.ok(page.url().endsWith('#/r/' + id));
    await page.evaluate(() => {
      window.flights = 0;
      window.zooms = [];
      new MutationObserver(changes => {
        for (const change of changes) for (const node of change.addedNodes) {
          if (node.classList?.contains('launch-flight')) window.flights++;
          if (node.id === 'zoom') window.zooms.push(node.querySelector('.world')?.dataset.region);
        }
      }).observe(document.body, { childList: true });
    });
    if (locale === 'en') await page.press('#dt-start', 'Enter');
    else if (locale === 'es') {
      await page.focus('#dt-start');
      await page.keyboard.down('Space');
      await page.waitForSelector('#dt-start[data-step]');
      await page.keyboard.up('Space');
    } else {
      await page.mouse.down();
      if (locale === 'sl') {
        await page.waitForSelector('#dt-start[data-step="4"]');
        assert.ok(await page.isVisible('.dragging .launch-caption'));
        await shot('ready');
      }
      await page.mouse.up();
    }
    await page.waitForSelector('#player[data-zen="' + habitat + '"]');
    assert.equal(await page.evaluate(() => window.flights), locale === 'en' ? 0 : 1);
    assert.deepEqual(await page.evaluate(() => window.zooms), locale === 'en' ? [] : [habitat]);
    if (locale !== 'en') await page.waitForSelector('#zoom .world.wide .plane');
    await click('#pl-next');
    await page.waitForSelector('.launch-flight, #zoom, #view-detail[inert]', { state: 'detached' });
    await page.waitForTimeout(380);
    await shot('player');
    await landscape(page, '#pl-stage', habitat, true);
    assert.equal(await page.locator('#breathe[open]').count(), 0);
    if (eligible) {
      if (locale === 'sl') {
        // A failed save must finish retrying before the ending can start.
        await page.evaluate(() => {
          // A new daily habitat becomes active before the workout finishes.
          window.nextWorkoutDay();
          const save = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (key === 'limber.history') {
              Storage.prototype.setItem = save;
              throw new DOMException('Full', 'QuotaExceededError');
            }
            save.call(this, key, value);
          };
        });
      }
      await finishWorkout(page);
      if (locale === 'sl') {
        await page.waitForSelector('#dlg-save[open]');
        assert.deepEqual(await progress(), before);
        await click('#dlg-save [value=retry]');
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { value: true, configurable: true });
          document.dispatchEvent(new Event('visibilitychange'));
        });
      }
      await page.waitForSelector('#breathe[open][data-end]');
      assert.equal(await page.getAttribute('.br-card', 'data-zen'), habitat);
      const saved = await progress();
      assert.equal(JSON.parse(saved[0]).length, practices + 1);
      assert.equal(JSON.parse(saved[1]).pendingChests.length, practices + 1);
      assert.equal(JSON.parse(saved[1]).pendingChests.at(-1).habitat, habitat);
      if (locale === 'sl') {
        assert.equal(await page.innerText('.br-go'), 'Nadaljuj');
        assert.equal(await page.innerText('#br-count'), '0:24');
        await page.evaluate(() => {
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        });
        await click('.br-go');
        await page.waitForFunction(() => document.querySelector('#br-count').textContent === '0:23');
      }
      assert.equal(await page.locator('.br-title').evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
      await shot('ending');
      if (locale === 'sl') await click('.br-skip');
      else if (locale === 'fr') {
        await page.keyboard.press('Escape');
        await page.waitForSelector('#view-detail.active');
        assert.equal(await page.locator('#view-done.active').count(), 0);
        assert.deepEqual(await progress(), saved);
        assert.deepEqual(errors, []);
        await page.close();
        continue;
      }
      await page.waitForSelector('#breathe[data-state=done]', { timeout: 30000 });
      assert.equal(await page.locator('#view-done.active').count(), 0);
      await click('.br-skip');
      await page.waitForSelector('.rw-chest');
      assert.deepEqual(await progress(), saved);
      // Neither retrying nor backing out of a failed claim may lose the chest.
      await page.evaluate(() => {
        const save = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (key === 'limber.profile') {
            Storage.prototype.setItem = save;
            throw new DOMException('Full', 'QuotaExceededError');
          }
          save.call(this, key, value);
        };
      });
      await click('#rw-skip');
      await page.waitForSelector('#dlg-save[open]');
      assert.deepEqual(await progress(), saved);
      if (locale === 'sl') {
        await click('#dlg-save [value=retry]');
        await click('#rw-skip');
        await click('#rw-again');
        const claimed = JSON.parse((await progress())[1]);
        assert.equal(claimed.xp, JSON.parse(saved[1]).xp);
        assert.deepEqual(claimed.pendingChests, JSON.parse(before[1]).pendingChests);
        await page.waitForSelector('#pl-next');
        await finishWorkout(page);
        await page.waitForSelector('#breathe[open][data-end]');
        const replayHabitat = await page.getAttribute('#player', 'data-zen');
        assert.notEqual(replayHabitat, habitat);
        await landscape(page, '#pl-stage', replayHabitat, true);
        assert.equal(await page.getAttribute('.br-card', 'data-zen'), replayHabitat);
        const replayed = await progress();
        assert.equal(JSON.parse(replayed[0]).length, practices + 2);
        assert.equal(JSON.parse(replayed[1]).chests, practices + 2);
        await click('.br-skip');
        await click('.br-skip');
        await page.waitForSelector('#view-done.active');
        assert.deepEqual(await progress(), replayed);
        // A recent workout opens its preview without inheriting the last ending.
        await click('#rw-skip');
        await click('#rw-home');
        await page.waitForSelector('#view-home.active .meadow');
        assert.equal(await page.getAttribute('.meadow', 'data-place'), replayHabitat);
        await click('#mine [data-open="' + id + '"]');
        assert.ok(!(await page.isChecked('#zen-check')));
        await click('#dt-start');
        await page.waitForSelector('#player:not([inert]) #pl-next');
        assert.ok(page.url().endsWith('#/play/' + id));
        assert.equal(await page.evaluate(() => window.flights), 2);
        assert.equal(await page.innerText('#pl-routine'), 'Večerna sprostitev');
        await finishWorkout(page);
        await page.waitForSelector('#breathe[open][data-state=done]');
        assert.equal(await page.innerText('#br-heading'), 'Večerna sprostitev');
        await click('.br-go');
        await page.waitForSelector('#view-detail.active');
        await page.waitForTimeout(900);
        assert.equal(await page.locator('#snackbar.show, #view-done.active').count(), 0);
        assert.equal(JSON.parse((await progress())[0]).length, practices + 3);
        assert.equal(JSON.parse((await progress())[1]).chests, practices + 3);
        assert.equal(JSON.parse((await progress())[1]).pendingChests.length, practices + 1);
      } else {
        await page.goBack();
        await page.waitForSelector('#view-home.active #prize');
        await page.waitForSelector('#dlg-save', { state: 'hidden' });
        assert.deepEqual(await progress(), saved);
      }
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(locale, zone, habitat, 'passed');
  }
  assert.equal(habitats.size, 8);

}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})();
