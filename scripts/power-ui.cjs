const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function run(browser, mode) {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: mode === 'chest' ? { width: 375, height: 812 } : { width: 320, height: 620 },
    locale: mode === 'merge' ? 'de' : 'sl',
    colorScheme: mode === 'chest' ? 'dark' : 'light',
    reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
    serviceWorkers: 'block',
  });
  page.setDefaultTimeout(16000);
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e);
    console.error(e);
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    if (url.pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<meta charset="utf-8"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/calm.css"><main></main><dialog class="merge-fx"></dialog>',
      });
    return route.fulfill({ path: path.join(__dirname, '..', url.pathname) });
  });
  await page.goto('http://localhost');
  const pull = async (selector, dx, dy) => {
    const b = await page.locator(selector).boundingBox();
    const x = b.x + b.width * (dx ? 0.64 : 0.5),
      y = b.y + b.height * 0.4;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 7 });
    await page.mouse.up();
  };
  const snap = async (name) => {
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') });
  };
  await page.evaluate(async (mode) => {
    const view = document.querySelector('main');
    const { fibbie } = await import('/js/fibbies.js');
    const { localizeContent } = await import('/js/localize.js');
    localizeContent();
    const { levelStart } = await import('/js/rewards.js');
    const levelAfter = mode === 'knot' ? 5 : 10;
    const xpBefore = levelStart(levelAfter) - 120000;
    const rw = { levelBefore: levelAfter - 1, levelAfter, total: 160440, xpBefore, xpAfter: xpBefore + 160440 };
    if (mode === 'merge') {
      const { playMerge } = await import('/js/merge-fx.js');
      // Exercise the standalone canvas fallback and observe the actual ring origin.
      window.Worker = undefined;
      const arc = CanvasRenderingContext2D.prototype.arc;
      CanvasRenderingContext2D.prototype.arc = function (x, y, ...rest) {
        if (this.canvas.classList.contains('rw-canvas')) window.ringOrigin ??= [x, y];
        return arc.call(this, x, y, ...rest);
      };
      window.commits = 0;
      playMerge(document.querySelector('dialog'), fibbie('hippy', 2), fibbie('hippy', 3), () => {
        window.commits++;
        return true;
      });
    }
    if (mode === 'knot') {
      const { playKnot } = await import('/js/knot.js');
      playKnot(view, rw, { note: 'Test', onHome() {}, onAgain() {} });
    }
    if (mode === 'level') {
      const { levelMeter } = await import('/js/level-meter.js');
      const { voiceGuide, fx } = await import('/js/audio.js');
      const { levelOf } = await import('/js/rewards.js');
      window.chimes = 0;
      window.announcements = 0;
      voiceGuide.say = () => window.announcements++;
      fx.star = () => window.chimes++;
      view.className = 'reward';
      view.innerHTML = '<div class="rw-inner"><div class="rw-level"></div></div>';
      window.setMeter = (before, after) => {
        const host = view.querySelector('.rw-level');
        host.className = 'rw-level';
        const start = levelStart(before);
        const end = levelStart(after);
        const update = levelMeter(host, {
          xpBefore: start, xpAfter: end, levelBefore: levelOf(start), levelAfter: levelOf(end),
        });
        update(end - start - 1);
        const premature = host.classList.contains('levelup');
        const [part, target] = host.querySelector('.rw-xp').textContent.split(' / ');
        if (part + ' XP' === target) throw new Error('Rounded to a full level too soon');
        update(end - start);
        update(end - start);
        return { premature, chimes, announcements, fill: host.querySelector('i').style.transform };
      };
    }
    if (['chest', 'skip', 'reduced', 'calm'].includes(mode)) {
      document.documentElement.classList.toggle('calm', mode === 'calm');
      const { playReward } = await import('/js/reward-screen.js');
      playReward(
        view,
        {
          ...rw,
          tier: mode === 'calm' ? 3 : 2,
          base: 80220,
          mults: [{ x: 2, label: 'Bonus', hot: true, icon: 'star' }],
          steps: [80220, rw.total],
          fibbie: fibbie(mode === 'skip' ? 'postko' : 'hippy'),
          copies: 1,
          isNew: true,
        },
        { stats: [], onHome() {}, onAgain() {} },
      );
    }
  }, mode);
  if (['chest', 'calm', 'reduced'].includes(mode)) {
    await page.waitForSelector(mode === 'chest' ? '.lifting' : '.reward.ready');
    const chest = page.locator('.rw-chest');
    await chest.tap();
    assert.equal(await page.getAttribute('.reward', 'data-hits'), null, 'A finger tap counted as a pull');
    await chest.click();
    assert.equal(await page.getAttribute('.reward', 'data-hits'), null, 'A mouse click counted as a pull');
    await pull('.rw-chest', 0, -4);
    await pull('.rw-chest', 0, -36);
    await pull('.rw-chest', 0, 100);
    assert.equal(await page.getAttribute('.reward', 'data-hits'), null,
      'Taps, partial pulls and downward drags must leave the lid sealed');
  }
  if (mode === 'calm') {
    for (let i = 1; i <= 4; i++) {
      await pull('.rw-chest', 0, -110);
      assert.equal(await page.getAttribute('.reward', 'data-hits'), String(i));
      if (i < 4) assert.equal(await page.locator('.reward.opened').count(), 0);
    }
    await page.waitForSelector('.reward.done #rw-home:focus');
  }
  if (mode === 'reduced') {
    assert.equal(await page.locator('.rw-flash, .rw-bright, .reward canvas').count(), 0);
    for (let i = 0; i < 3; i++) await page.press('.rw-chest', 'Enter');
    await page.waitForSelector('.reward.done #rw-home:focus');
    assert.equal(await page.locator('.reward canvas, .rw-level.celebrate').count(), 0);
    assert.match((await page.innerText('.rw-loot > strong')).replace(/\D/g, ''), /160440/);
    assert.equal(await page.locator('.rw-actions').evaluate(el => el.inert), false);
    await snap('reduced');
  }
  if (mode === 'skip') {
    await page.click('#rw-skip');
    await page.waitForSelector('.reward.done');
    assert.equal(await page.locator('.rw-level.celebrate').count(), 0);
    // Short phones must still reveal the first-catch story in Normal mode.
    const story = page.locator('.rw-card-text small');
    assert.ok(await story.isVisible());
    assert.equal(await story.textContent(), await page.evaluate(async () =>
      (await import('/js/fibbies.js')).fibbie('postko').blurb));
    await snap('skipped');
  }
  if (mode === 'chest') {
    for (let i = 0; i < 3; i++) {
      await pull('.rw-chest', 0, -110);
      assert.equal(await page.getAttribute('.reward', 'data-hits'), String(i + 1));
      await page.waitForTimeout(360);
    }
    await page.waitForSelector('.reward.show-count .rw-level.celebrate');
    assert.equal(await page.locator('.reward-guest.arrived').count(), 0);
    await page.waitForTimeout(200);
    await snap('level');
    await page.waitForSelector('.reward-guest.arrived');
    await page.waitForTimeout(430);
    await snap('reward');
    await page.waitForSelector('.reward.done');
    await snap('payout');
  }
  if (mode === 'knot') {
    for (let i = 0; i < 3; i++) {
      await pull('.kp-pad', 80, 0);
      await page.waitForTimeout(640);
    }
    await page.waitForSelector('.paid');
    await page.waitForTimeout(950);
    await snap('knot');
    for (const [width, height] of [[568, 320], [640, 360], [760, 530]]) {
      await page.setViewportSize({ width, height });
      const meter = await page.locator('.rw-level').boundingBox();
      const face = await page.locator('.kn-body').boundingBox();
      assert.ok(meter.y + meter.height <= face.y, 'Level meter covers the knot');
    }
  }
  if (['knot', 'chest', 'skip', 'reduced'].includes(mode)) {
    assert.equal(await page.locator('dialog[open],.launch-pal').count(), 0);
    assert.ok(await page.isVisible('.rw-level.levelup'));
    assert.equal(await page.innerText('.rw-progress strong'), 'NOVA STOPNJA!');
    assert.ok(await page.isVisible(mode === 'knot' ? '.rw-lv .ms' : '.rw-lv svg'));
    assert.ok(await page.isEnabled('#rw-home'));
    assert.ok(await page.isEnabled('#rw-again'));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  }
  if (mode === 'merge') {
    await snap('pair');
    await pull('.pair-pull', 14, 0);
    assert.equal(await page.evaluate(() => window.commits), 0);
    const box = await page.locator('.pair-pull').boundingBox();
    await pull('.pair-pull', 76, 0);
    await page.waitForSelector('.can-close');
    await snap('merged');
    assert.equal(await page.evaluate(() => window.commits), 1);
    const [x, y] = await page.evaluate(() => window.ringOrigin);
    assert.ok(Math.abs(x - box.x - box.width / 2) < 1 && Math.abs(y - box.y - box.height / 2) < 1);
    // Sample the handoff on the animation timeline, independent of host frame rate.
    const overlap = await page.evaluate(() => {
      const actors = [...document.querySelectorAll('.mx-twin, .mx-born')];
      const animations = actors.map(el => el.getAnimations()[0]);
      const contact = animations[2].effect.getTiming().delay;
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = contact + 36;
      }
      return actors.map(el => {
        const bounds = el.getBoundingClientRect();
        return { center: bounds.x + bounds.width / 2, opacity: Number(getComputedStyle(el).opacity) };
      });
    });
    assert.ok(overlap.every(a => a.opacity > 0 && a.opacity < 1), 'both forms overlap at contact');
    assert.ok(overlap[0].center < x && overlap[1].center > x);
    assert.ok(Math.abs(overlap[2].center - x) < 1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.ok(await page.locator('.mx .rw-canvas').isHidden());
    assert.ok(await page.isVisible('.mx-born .critter'));
  }
  if (mode === 'level') {
    assert.deepEqual(await page.evaluate(() => setMeter(1, 11)),
      { premature: false, chimes: 1, announcements: 1, fill: 'scaleX(0)' });
    assert.ok(await page.isVisible('.rw-lv svg'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.deepEqual(await page.evaluate(() => setMeter(1, 2)),
      { premature: false, chimes: 2, announcements: 2, fill: 'scaleX(0)' });
    assert.equal(await page.locator('.rw-level.celebrate, .rw-lv svg, .rw-lv .ms').count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(mode, 'passed');
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    await Promise.all(['merge', 'knot', 'level', 'chest', 'skip', 'reduced', 'calm'].map((mode) => run(browser, mode)));
  } finally {
    await browser.close();
  }
})();
