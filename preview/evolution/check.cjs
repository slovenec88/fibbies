// Run from app/ after build.cjs. BROWSER=firefox uses the Playwright Firefox cache.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, firefox } = require('playwright-core');
const { fibbie } = require('../../js/fibbies.js');

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1110, height: 858 } });
  page.setDefaultTimeout(9500);
  const errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) external.push(r.url()); });
  await page.goto(pathToFileURL(path.resolve('../Fibbies-Resting-Evolutions.html')).href);
  const frame = page.frameLocator('iframe');
  const inside = s => frame.locator(s);
  const stored = () => inside('html').evaluate(() => JSON.parse(localStorage.getItem('limber.profile')));
  const checkBubble = async () => {
    const bubble = await inside('.fs-wake-hint').boundingBox();
    const scene = await inside('.fs-stage').boundingBox();
    const friend = await inside('.fs-critter.asleep').boundingBox();
    const mouth = await inside('.fs-critter .nap-mouth').boundingBox();
    const bottom = bubble.y + bubble.height;
    const center = friend.x + friend.width / 2;
    assert.ok(bubble.x >= scene.x && bubble.x + bubble.width <= scene.x + scene.width);
    assert.ok(bubble.x < center && center < bubble.x + bubble.width, 'bubble is over this sleeper');
    assert.ok(bubble.y >= scene.y + 16 && bottom < mouth.y - 18, 'clear of the handle and face');
    assert.ok(Math.abs(bottom - friend.y) < friend.height * .25, 'bubble stays close to the head');
  };
  const merge = async (sp, stage, mode) => {
    await inside('#fs-merge').click();
    const pair = inside('.pair-pull');
    const box = await pair.boundingBox();
    const x = box.x + box.width * .37, y = box.y + box.height * .5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - box.width * .23, y, {steps: 6});
    await page.mouse.up();
    await inside('.can-close .e-next').waitFor();
    assert.equal(await page.getAttribute('#' + sp, 'data-pose'), (stage - 1) + 'Pair ready');
    assert.equal(await inside('.mx .rw-canvas').count() > 0, mode === 'normal');
    if (mode === 'calm' && await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      assert.equal(await inside('.mx canvas').count(), 0);
    }
    await inside('.e-next').click();
    await inside('.fs-critter.asleep .sleeping').waitFor();
    const description = fibbie(sp, stage).blurb;
    assert.equal(await inside('.fs-blurb').innerText(), description);
    assert.equal(await inside('.fs-wake-hint').textContent(), '');
    assert.equal(await inside('#fs-merge').count(), 0);
    const save = await stored();
    const group = save.fibs.filter(f => f.k === sp + '@' + stage);
    assert.equal(group.filter(f => f.sleeping).length, 1);
    assert.equal(group.length, stage === 4 ? 1 : 2);
    if (stage === 4) {
      await inside('.fs-max').waitFor();
      assert.equal(await inside('.fs-fx svg').count(), 4);
    }
    await inside('.fs-critter').click();
    await inside('.fs-critter .nap-right').waitFor();
    const cloud = inside('.fs-wake-hint:not(:empty)');
    await cloud.waitFor();
    assert.equal(await cloud.getAttribute('data-from'), stage === 4 ? 'center' : 'right');
    assert.match(await cloud.innerText(), /You work out, I snooze…/);
    assert.equal(await inside('.fs-blurb').innerText(), description);
    await checkBubble();
    assert.deepEqual(await stored(), save);
  };
  const practice = async (id, final) => {
    const before = (await stored()).pendingChests?.length || 0;
    const description = await inside('.fs-blurb').innerText();
    await page.click('#' + id);
    await inside('.fs-critter:not(.asleep)').waitFor();
    assert.equal(await inside('.fs-blurb').innerText(), description);
    assert.equal(await inside('.fs-wake-hint').textContent(), '');
    const save = await stored();
    assert.equal(save.fibs.some(f => f.sleeping), false);
    assert.equal(save.pendingChests?.length || 0, before + (id === 'mindfulness' ? 1 : 0));
    assert.equal(await inside('#fs-merge').count(), final ? 0 : 1);
    assert.equal(await page.isDisabled('#workout'), true);
  };
  for (const mode of ['normal', 'calm']) {
    await page.waitForSelector('#hippy');
    await page.click('#' + mode);
    await inside(mode === 'normal' ? 'html:not(.calm)' : 'html.calm').waitFor();
    // Closing a pull does not spend the pair.
    const before = await stored();
    await inside('#fs-merge').click();
    await page.click(mode === 'normal' ? '#calm' : '#normal');
    await inside(mode === 'normal' ? 'html.calm .pair-pull' : 'html:not(.calm) .pair-pull').waitFor();
    await inside('.e-close').click();
    await page.click('#' + mode);
    await inside('#fs-merge:enabled').waitFor();
    assert.deepEqual(await stored(), before);
    await merge('hippy', 2, mode);
    if (mode === 'normal' && process.env.SNAPSHOT) {
      await page.waitForTimeout(1000);
      await page.screenshot({path:process.env.SNAPSHOT});
    }
    await page.click(mode === 'normal' ? '#calm' : '#normal');
    await inside('.fs-critter.asleep').waitFor();
    await page.click('#' + mode);
    for (const sp of ['zenny','quaddy']) {
      await page.click('#' + sp);
      await merge(sp, 2, mode);
    }
    assert.equal((await stored()).fibs.filter(f => f.sleeping).length, 3);
    await page.click('#hippy');
    await practice('mindfulness', false);
    await merge('hippy', 3, mode);
    await practice('workout', false);
    await merge('hippy', 4, mode);
    await practice('mindfulness', true);
    assert.equal(await inside('.fs-unknown').count(), 0);
    await page.click('#restart');
    await inside('#fs-merge').waitFor();
    assert.equal((await stored()).fibs.length, 12);
    assert.equal(await page.getAttribute('#' + mode, 'aria-pressed'), 'true');
    await page.setViewportSize({width:360,height:740});
  }
  await page.setViewportSize({width:320,height:568});
  assert.equal(await inside('#sheet-fib').evaluate(s => s.clientHeight >= s.scrollHeight), true);
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await merge('hippy', 2, 'calm');
  const sleeper = inside('.fs-critter');
  const cloud = inside('.fs-wake-hint');
  const first = await cloud.innerText();
  const lines = new Set([first]);
  const save = await stored();
  for (let i = 1; i <= 6; i++) {
    await sleeper.click();
    const text = await cloud.innerText();
    if (i === 6) assert.equal(text, first);
    lines.add(text);
    await checkBubble();
    assert.equal(await inside('.fs-blurb').innerText(), fibbie('hippy', 2).blurb);
    assert.ok(await cloud.evaluate(c => c.scrollWidth <= c.clientWidth && c.offsetHeight <= 64));
  }
  assert.equal(lines.size, 6);
  assert.deepEqual(await stored(), save);
  assert.equal(await inside('.fs-stage').evaluate(s => s.getAnimations({subtree:true}).length), 0);
  await practice('workout', false);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(browser.browserType().name(), 'passed Normal, Calm, reduced motion, pulls, taps, three families, both practice types and reset.');
}

(async () => {
  const browser = process.env.BROWSER === 'firefox' ? await firefox.launch() :
    await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--disable-gpu']});
  try { await run(browser); } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
