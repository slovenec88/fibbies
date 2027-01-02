// Run with Playwright Core and CHROMIUM_PATH or BROWSER=firefox.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, firefox } = require('playwright-core');

async function run(browser, locale) {
  const page = await browser.newPage({
    locale,
    viewport: { width: locale === 'en' ? 390 : 320, height: locale === 'en' ? 844 : 640 },
    hasTouch: true,
    serviceWorkers: 'block',
    reducedMotion: locale === 'en' ? 'no-preference' : 'reduce',
    colorScheme: ['fr', 'sl', 'pt'].includes(locale) ? 'dark' : 'light',
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.setDefaultTimeout(6000);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    return route.fulfill({
      path: path.join(__dirname, '..', url.pathname === '/' ? 'index.html' : url.pathname),
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem('fibbies.safety-seen', '1');
    localStorage.setItem('limber.settings', '{"voice":false}');
  });
  const click = (s) => page.locator(s).click();
  const button = '[data-panel=today]';
  const back = '[data-act=back]';
  const ids = () =>
    page.locator('#hits .routine-card').evaluateAll((bs) => bs.map((b) => b.dataset.open || b.dataset.breath));
  const shot = async (label) => {
    await page.waitForTimeout(230);
    if (process.env.SHOTS)
      await page.screenshot({ path: path.join(process.env.SHOTS, locale + '-' + label + '.png') });
  };
  const fits = async (label) => {
    const bad = await page
      .locator('#finder :is(h2,h3,button,.rc-title,.intro,.place b)')
      .evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent));
    assert.deepEqual(bad, [], locale + ' ' + label + ' overflow ' + bad);
  };
  await page.goto('http://localhost/');
  await page.waitForSelector('.place .fig');
  assert.equal(await page.locator('.finderTop [data-goal=all]').count(), 1);
  assert.equal(await page.locator('#install-app, .mission, .places .critter').count(), 0);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.places .fig').count(), 6);
  assert.equal(await page.locator('.areas button').count(), 8);
  const checkTiles = async (columns) => {
    assert.equal(
      await page.locator('.places').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length),
      columns,
    );
    assert.ok(await page.locator('.place').evaluateAll(tiles => tiles.every(tile => {
      const box = tile.getBoundingClientRect();
      const title = tile.querySelector('b').getBoundingClientRect();
      const pose = tile.querySelector('.fig').getBoundingClientRect();
      return box.height >= 44 && box.height <= 72 && pose.height > 0 &&
        pose.left >= box.left && pose.right < title.left && title.right <= box.right &&
        title.top >= box.top && title.bottom <= box.bottom &&
        Math.abs((title.top + title.bottom) - (pose.top + pose.bottom)) < 2;
    })), locale + ' goal labels must fit beside their instructors');
  };
  await checkTiles(2);
  await fits('home');
  await shot('home');
  const checkAccent = async () => {
    await page.locator('[data-act=search]').evaluate(async el => {
      await Promise.all(el.getAnimations().map(a => a.finished));
    });
    assert.ok(await page.locator('#finder').evaluate(root => {
      const style = selector => getComputedStyle(root.querySelector(selector));
      const accent = style('.widePick .rc-dur').color;
      return style('[data-act=search]').backgroundColor === style('.widePick .mount').backgroundColor &&
        style('[data-act=next]').color === accent && (!root.querySelector('select') || style('select').color === accent);
    }));
  };
  const size = page.viewportSize();
  await page.setViewportSize({ width: 720, height: 940 });
  await shot('wide');
  await checkTiles(3);
  await fits('wide');
  const poses = () => page.locator('.place .fig').evaluateAll(nodes => nodes.map(n => n.innerHTML));
  const idle = await poses();
  await page.waitForTimeout(260);
  const later = await poses();
  assert.equal(idle.filter((pose, i) => pose !== later[i]).length, locale === 'en' ? 1 : 0);
  if (locale === 'en') {
    const toggleCalm = () => page.locator('#set-calm').evaluate(input => input.click());
    await toggleCalm();
    const resting = await poses();
    await page.waitForTimeout(260);
    assert.deepEqual(await poses(), resting, 'Calm keeps all instructors still');
    await toggleCalm();
    await page.waitForTimeout(260);
    assert.notDeepEqual(await poses(), resting, 'Normal resumes the instructor sequence');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(260);
    assert.deepEqual(await poses(), resting, 'Reduced motion uses the same resting poses');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  assert.ok(await page.locator('.place .fig').evaluateAll(nodes =>
    nodes.every(node => Math.abs(node.getScreenCTM().a - node.getScreenCTM().d) < .001)));
  await click('[data-goal=after]');
  await shot('after');
  assert.ok(await page.isVisible('#btn-safety'));
  const align = async () => {
    const edges = await page
      .locator('#hits :is(.pickTitle strong,h3,.intro b,.rc-title)')
      .evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft)),
      );
    assert.ok(Math.max(...edges) - Math.min(...edges) < 1, edges.join(','));
  };
  await align();
  const after = await ids();
  assert.ok(after.slice(1).includes(after[0]));
  await click('[data-act=next]');
  assert.deepEqual((await ids()).slice(1), after.slice(1));
  await click(back);
  await page.setViewportSize(size);
  await click('[data-goal=quick]');
  await shot('quick');
  await checkAccent();
  await click(back);
  await click('[data-goal=hips]');
  const hips = await ids();
  assert.deepEqual(hips.slice(1), ['tight-hips', 'bedtime-hips', 'glutes-hips', 'glute-builder']);
  assert.equal(await page.locator('.widePick .critter').count(), 0);
  assert.equal(await page.locator('#hits h3').count(), 2);
  assert.equal(await page.locator('.widePick .intro > *').count(), 2);
  await fits('hips');
  await shot('hips');
  await align();
  if (locale === 'en') {
    const pose = page.locator('.widePick .fig');
    const frame = await pose.innerHTML();
    await page.waitForTimeout(330);
    assert.notEqual(await pose.innerHTML(), frame);
    for (let i = 1; i <= 4; i++) {
      await click('[data-act=next]');
      await checkAccent();
      const picks = await ids();
      assert.equal(picks[0], hips[1 + (i % 4)]);
      assert.deepEqual(picks.slice(1), hips.slice(1));
    }
    await page.selectOption('#finder select', '5');
    assert.deepEqual(await ids(), ['tight-hips']);
    await click('[data-act=search]');
    await page.fill('#finder input', 'core');
    assert.ok((await ids()).includes('core-basics'));
    await page.fill('#finder input', 'no such workout');
    assert.equal((await ids()).length, 0);
    await page.keyboard.press('Escape');
    assert.deepEqual(await ids(), ['tight-hips']);
    await page.selectOption('#finder select', '0');
    await click('[data-act=next]');
    await click('.widePick');
    await click('#dt-back');
    await page.waitForSelector('.widePick[data-open=bedtime-hips]');
    await click('#btn-album');
    await click(button);
    assert.equal((await ids())[0], 'bedtime-hips');
  }
  await click(back);
  await click('[data-goal=all]');
  const checkList = async count => {
    const rows = await ids();
    assert.equal(rows.length, count);
    assert.equal(new Set(rows).size, count);
    assert.equal(await page.locator('#hits .widePick, .pickTitle, [data-act=next]').count(), 0);
    assert.ok(await page.isVisible('#hits > h3:first-child'));
  };
  await checkList(55);
  await fits('all');
  await shot('all');
  if (locale === 'en') {
    const last = page.locator('#hits [data-open] .rc-thumb').last();
    assert.equal(await last.locator('.fig').count(), 0, 'distant poses wait until scrolling');
    const slot = await last.boundingBox();
    await last.scrollIntoViewIfNeeded();
    await last.locator('.fig').waitFor();
    assert.equal((await last.boundingBox()).height, slot.height);
    await page.locator('#home-scroll').evaluate(el => el.scrollTop = 0);
    await page.setViewportSize({ width: 820, height: 1180 });
    const firstFrame = selector => page.evaluate(async selector => {
      document.querySelector(selector).click();
      await new Promise(requestAnimationFrame);
      const scroller = document.querySelector('#home-scroll');
      const { top, bottom } = scroller.getBoundingClientRect();
      const visible = [...document.querySelectorAll('#hits [data-open] .rc-thumb')]
        .filter(el => el.getBoundingClientRect().top < bottom && el.getBoundingClientRect().bottom > top);
      return { scroll: scroller.scrollTop, slots: visible.length, poses: visible.filter(el => el.querySelector('.fig')).length };
    }, selector);
    const tablet = await firstFrame('[data-sub=power]');
    assert.ok(tablet.slots > 6);
    assert.equal(tablet.poses, tablet.slots, 'the first frame fills a tall tablet too');
    await page.setViewportSize(size);
    await page.evaluate(() => {
      document.querySelector('#home-scroll').scrollTop = 1200;
      document.querySelector('#finder [data-act=search]').click();
    });
    const restored = await firstFrame('#finder [data-act=back]');
    assert.ok(restored.scroll > 1000 && restored.slots > 0, JSON.stringify(restored));
    assert.equal(restored.poses, restored.slots, 'Back fills the restored rows before paint');
    await page.locator('#home-scroll').evaluate(el => el.scrollTop = 0);
  }
  await click('[data-sub=stretch]');
  await checkList(26);
  await click('[data-sub=power]');
  await checkList(23);
  await page.selectOption('#finder select', '5');
  await click('[data-sub=breath]');
  assert.equal(await page.inputValue('#finder select'), '5');
  await checkList(5);
  assert.ok(!(await ids()).includes('shake'));
  await page.selectOption('#finder select', '0');
  await checkList(6);
  await click('[data-sub=all]');
  await checkList(55);
  await click(back);
  await click('[data-goal=strength]');
  await fits('strength');
  await shot('strength');
  await click('[data-sub=hiit]');
  await page.selectOption('#finder select', '5');
  await click('[data-act=clear]');
  assert.equal((await ids()).length, 4);
  for (const id of ['hiit-starter', 'hiit-classic', 'hiit-tabata']) {
    await click(`#hits [data-open="${id}"]:not(.widePick)`);
    await page.waitForSelector('#view-detail.active .mr-rounds');
    for (const scale of [1, 1.25, 'flex']) {
      await click('.lengths [data-v="' + scale + '"]');
      const rests = await page.evaluate(async ([id, scale]) => {
        const { ROUTINES, buildTimeline } = await import('/js/data.js');
        const routine = ROUTINES.find(r => r.id === id);
        return buildTimeline(routine, scale).steps.filter(step => step.breather).map(step => step.secs);
      }, [id, scale]);
      const shown = await page.locator('.mr-rounds').evaluateAll(groups => groups.flatMap(group => {
        const rounds = parseInt(group.lastChild.textContent);
        const rows = [];
        for (let row = group.nextElementSibling; row?.matches('.move-row'); row = row.nextElementSibling) {
          const labels = [...row.querySelectorAll('.mr-time small')];
          if (!labels[0].textContent.startsWith('+')) break; // Cool-down.
          rows.push(labels.map(label => parseInt(label.textContent.split('+').at(-1))));
        }
        return Array.from({ length: rounds }, (_, i) => rows.map(rest => i === rounds - 1 ? rest.at(-1) : rest[0])).flat();
      }));
      assert.deepEqual(shown, rests, id + ' ' + scale + ' block and round rests');
    }
    await click('#dt-back');
    await page.waitForSelector('#view-home.active #hits');
  }
  await click(button);
  await click('[data-goal=neck]');
  await fits('neck');
  await click('[data-act=search]');
  if (locale === 'en') {
    for (const [term, id] of [['slower', 'long'], ['equal phases', 'box'], ['humming', 'hum'], ['shaking', 'shake']]) {
      await page.fill('#finder input', term);
      assert.ok((await ids()).includes(id));
    }
  }
  const word = await page.evaluate(async () => (await import('/js/i18n.js')).t('workouts').hips);
  await page.fill('#finder input', word);
  assert.ok((await ids()).includes('tight-hips'));
  if (locale === 'en') {
    await page.setViewportSize({ width: 350, height: 680 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await click('#hits [data-open=tight-hips]');
    await page.tap('#dt-start');
    await page.waitForSelector('#pl-play');
    await page.waitForTimeout(500);
    assert.equal(await page.innerText('#pl-play .ms'), 'pause');
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, 'passed');
}
(async () => {
  const browser =
    process.env.BROWSER === 'firefox'
      ? await firefox.launch()
      : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const locale of ['en', 'sl', 'de', 'es', 'fr', 'it', 'pt']) await run(browser, locale);
  } finally {
    await browser.close();
  }
})();
