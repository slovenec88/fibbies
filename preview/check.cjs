// Run from app after building the standalone file. Never use a real profile.
const assert = require('node:assert/strict');
const { chromium, firefox } = require('playwright-core');
const { pathToFileURL } = require('node:url');

(async () => {
  const b = process.env.BROWSER === "firefox" ? await firefox.launch() : await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 880 }, colorScheme: 'light' });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e); });
    // Record actual Web Audio starts and vibration requests in each demo
    // frame. The sample should exercise these paths exclusively in Normal.
    await p.addInitScript(() => {
      window.feedback = { starts:0, vibrations:0 };
      for (const type of [AudioBufferSourceNode, OscillatorNode]) {
        const start = type.prototype.start;
        type.prototype.start = function(...args) {
          window.feedback.starts++;
          return start.apply(this,args);
        };
      }
      navigator.vibrate = pattern => {
        if (pattern) window.feedback.vibrations++;
        return true;
      };
    });
    const frame = p.frameLocator('iframe');
    const app = selector => frame.locator(selector).first();
    const click = selector => app(selector).click();
    const shell = id => p.locator('#' + id).click();
    const ready = () => app('#view-home.active #catalog[data-home=yes] #prize').waitFor();
    const profile = () => app('body').evaluate(() => JSON.parse(localStorage.getItem('limber.profile')));
    const badge = async n => {
      if (n) assert.equal(await app('#prize .bank-count').innerText(), String(n));
      else assert.equal(await app('#prize .bank-count').count(), 0);
    };
    const mode = async on => {
      await app(on ? 'html.calm' : 'html:not(.calm)').waitFor();
      assert.equal(await app('#set-calm').isChecked(), on);
      assert.equal(await p.locator('#calm').getAttribute('aria-pressed'), String(on));
    };
    const reload = async () => { await p.reload(); await ready(); };
    await p.goto(pathToFileURL('../Fibbies-Soft-Landing.html').href);
    await ready();
    await mode(true);
    const initial = await profile();
    assert.equal(initial.pendingChests.length, 1);
    await badge(1);
    assert.equal(await p.evaluate(() => localStorage.getItem('limber.profile')), null);

    for (const calm of [false, true]) {
      await shell(calm ? 'calm' : 'normal');
      await mode(calm);
      const tiles = await frame.locator('#finder .place').evaluateAll(nodes =>
        nodes.map(el => {
          const label = el.querySelector('b').getBoundingClientRect();
          return { height:el.clientHeight, horizontal:el.querySelector('svg').getBoundingClientRect().right <= label.left };
        }));
      assert.equal(tiles.length,6);
      assert.ok(tiles.every(t => t.height >= 44 && t.height <= 76 && t.horizontal));
      await shell('workout');
      await app('#view-detail.active').waitFor();
      assert.deepEqual(await frame.locator('#view-detail .lengths button').evaluateAll(nodes => nodes.map(b => b.dataset.v)), ['1','1.25','flex']);
      assert.equal(await app('#view-detail .lengths [aria-pressed=true]').getAttribute('data-v'), '1');
      await shell('album');
      await app('#album:not([hidden])').waitFor();
      await shell('settings');
      await app('#sheet-settings:not([hidden]) #set-calm').waitFor();
      assert.equal(await frame.locator('#set-scale, #sec-hold').count(), 0);
      await mode(calm);
      await shell('home');
      await ready();
      assert.deepEqual(await profile(), initial);
    }
    // A previous tab can have pending history entries when the shortcut fires.
    await shell('album');
    await app('#album:not([hidden])').waitFor();
    await shell('workout');
    await app('#view-detail.active #dt-settings').waitFor();
    await click('#dt-start');
    await app('#view-player.active').waitFor();
    assert.equal(await frame.locator('#zoom,.launch-flight').count(),0);
    await shell('settings');
    await click('#set-calm');
    await mode(false);
    await reload();
    await mode(false);
    await shell('calm');
    await mode(true);
    await shell('normal');
    await mode(false);
    await shell('settings');
    await click('#set-calm');
    await mode(true);
    await shell('home');
    await ready();
    await p.setViewportSize({ width: 375, height: 815 });
    console.log('Compact sections, Album, workout, Settings and persistent two-way Calm switch passed');

    const burst = '#bank-player .calm-burst';
    const feedback = () => app('body').evaluate(() => window.feedback);
    const beforeSample = await feedback();
    await shell('burst');
    await app(burst).waitFor();
    assert.equal(await frame.locator(burst).count(), 1);
    await app(burst).waitFor({state:'detached', timeout:1600});
    assert.equal(await app('#bank-player').evaluate(el => el.getAnimations({subtree:true}).length),0);
    assert.deepEqual(await feedback(), beforeSample);
    await p.setViewportSize({ width: 740, height: 360 });
    await p.waitForFunction(() => document.querySelector('iframe').clientHeight <= 360);
    assert.ok(await app('#bank-player #rw-home').evaluate(el =>
      innerWidth > innerHeight && el.getBoundingClientRect().bottom <= innerHeight), 'Done fits on a landscape phone');
    await p.setViewportSize({ width: 375, height: 815 });
    await shell('burst');
    await app(burst).waitFor();
    await shell('normal');
    await app('#bank-player .reward.opened:not(.calm-reward)').waitFor();
    assert.ok((await feedback()).starts > beforeSample.starts);
    await shell('calm');
    await app(burst).waitFor();
    assert.deepEqual(await feedback(), {starts:0, vibrations:0});
    await click('#bank-player #rw-home');
    await app(burst).waitFor({state:'detached'});
    await ready();
    assert.deepEqual(await profile(),initial);
    console.log('Silent burst, instant replay, full Normal opening and immediate dismissal passed');

    const done = '#breathe[open][data-state=done]';
    const bank = '#bank-player[open]';
    function saved(before, after) {
      assert.equal(after.chests, before.chests + 1);
      assert.ok(after.xp > before.xp);
      assert.equal(after.xp - before.xp, after.fibers - before.fibers);
      assert.deepEqual(after.fibs, before.fibs);
      assert.deepEqual(after.pendingChests.slice(0, -1), before.pendingChests);
      const item = after.pendingChests.at(-1);
      assert.equal(item.bonuses.flex, false);
      assert.equal(item.earnedNumber, after.chests);
      assert.deepEqual(after.chestTrail, before.chestTrail.length === 3 ? [] : [...before.chestTrail, item.tier]);
      return item;
    }
    async function practice() {
      const before = await profile();
      await shell('practice');
      await app('#breathe[open][data-state=play]').waitFor();
      await app(done + ' .open-saved').waitFor({ timeout: 12000 });
      assert.equal(await app(bank).count(), 0);
      const after = await profile();
      return { after, item: saved(before, after) };
    }
    async function vault(i) {
      await click('#prize');
      await click('#sheet-home .vault-item[data-saved="' + i + '"]');
      await app(bank + ' #rw-later').waitFor();
    }
    async function claimed(before, item) {
      await app(bank + ' .reward.done #rw-home').waitFor();
      const after = await profile();
      for (const key of ['xp', 'fibers', 'chests', 'chestTrail']) assert.deepEqual(after[key], before[key]);
      assert.deepEqual(after.pendingChests, before.pendingChests.filter(c => c.id !== item.id));
      assert.equal(after.fibs.length, before.fibs.length + (item.ranAway ? 0 : 1));
      if (item.ranAway) assert.equal(after.escaped, item.sp);
      else assert.equal(after.fibs.at(-1).k, item.sp + '@1');
      await click(bank + ' #rw-home');
      await app('#bank-player .reward').waitFor({ state: 'detached' });
      await ready();
      await badge(after.pendingChests.length);
      assert.deepEqual(await profile(), after);
      return after;
    }

    // Leaving the player is enough. Reloading and trying only part of the lid gesture
    // must keep both the seed chest and the one earned here.
    const first = await practice();
    await click(done + ' .br-go');
    await ready();
    await badge(2);
    await reload();
    await mode(true);
    await badge(2);
    assert.deepEqual(await profile(), first.after);
    await vault(1);
    await click(bank + ' .rw-chest');
    assert.ok(await p.locator('#normal').isDisabled());
    await click(bank + ' #rw-later');
    await app('#bank-player .reward').waitFor({ state: 'detached' });
    assert.ok(await p.locator('#normal').isEnabled());
    assert.deepEqual(await profile(), first.after);
    await click('#sheet-home .vault-item[data-saved="1"]');
    await app(bank + ' #rw-later').evaluate(() => history.back());
    await app('#bank-player .reward').waitFor({ state: 'detached' });
    await app('#sheet-home[open]').waitFor();
    assert.deepEqual(await profile(), first.after);
    await reload();
    await vault(1);
    for (let n = 0; n < (first.item.tier === 3 ? 4 : 3); n++) await click(bank + ' .rw-chest');
    const once = await claimed(first.after, first.item);
    await reload();
    assert.deepEqual(await profile(), once);
    console.log('Saved on Done, reload, partial opening, Back, cancellation and lid taps passed');

    await p.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    const second = await practice();
    await click(done + ' .open-saved');
    await app(bank + ' #rw-later').waitFor();
    assert.deepEqual(await profile(), second.after);
    // Two activations in one turn should deliver the catch just once.
    await app(bank + ' #rw-skip').evaluate(button => { button.click(); button.click(); });
    assert.equal(await frame.locator(burst).count(), 0);
    const currentXp = await app(bank + ' .rw-xp').innerText();
    const oneLeft = await claimed(second.after, second.item);
    await shell('normal');
    await mode(false);
    await vault(0);
    await app(bank + ' .reward:not(.calm-reward)').waitFor();
    assert.ok(await p.locator('#calm').isDisabled());
    await click(bank + ' #rw-skip');
    // The seed chest crossed level 2 before the practices above. Its reveal
    // must keep the latest meter and never replay that level-up.
    await app(bank + ' .reward.done').waitFor();
    assert.equal(await app(bank + ' .rw-xp').innerText(), currentXp);
    assert.equal(await app(bank + ' .rw-level.levelup').count(), 0);
    const empty = await claimed(oneLeft, initial.pendingChests[0]);
    await reload();
    await badge(0);
    assert.deepEqual(await profile(), empty);
    console.log('Immediate opening, duplicate activation, standard reveal and empty queue after reload passed');

    for (const id of ['slow', 'long', 'box', 'hum', 'focus', 'shake']) {
      if (id === 'long') await shell('calm');
      await mode(id !== 'slow');
      const before = await profile();
      await click('[data-goal=breath]');
      await click('[data-breath="' + id + '"]');
      if (id === 'shake') {
        assert.equal(await frame.locator('#breathe :is(.lengths, .br-length-title, [data-length])').count(), 0);
        assert.match(await app('#breathe .br-go').innerText(), /6:20$/);
      } else {
        const times = id === 'box' ? ['1:04','2:08','3:12'] : ['5:00','10:00','15:00'];
        assert.deepEqual(await frame.locator('#breathe .lengths b').allTextContents(), times);
        assert.equal(await app('#breathe .lengths [aria-pressed=true] b').innerText(), times[0]);
      }
      await click('#breathe .br-go');
      const end = id === 'shake' ? '.shake-end' : '.br-skip';
      await click(end);
      await app(done).waitFor();
      assert.equal(await app(done + ' .open-saved').count(), 0);
      assert.deepEqual(await profile(), before);
      await click(end);
      // Advance the player clock on the next frame, without accelerating the
      // rest of the app or waiting several minutes for each complete session.
      if (id !== 'shake') await click('#breathe[data-state=setup] [data-length="2"]');
      await app('#breathe[data-state=setup] .br-go').evaluate(button => {
        const raf = window.requestAnimationFrame;
        window.requestAnimationFrame = fn => raf.call(window, now => fn(now + 2e6));
        try { button.click(); } finally { window.requestAnimationFrame = raf; }
      });
      await app(done + ' .open-saved').waitFor();
      const after = await profile();
      saved(before, after);
      await click(done + ' .br-go');
      await ready();
      await badge(after.pendingChests.length);
      console.log(id, 'short exit and accelerated completion passed');
    }
    assert.equal(await p.evaluate(() => localStorage.getItem('limber.profile')), null);
    await click('#prize');
    assert.equal(await frame.locator('.vault-item').count(),4);
    assert.equal(await app('#sheet-home').evaluate(el => [...el.querySelectorAll('.vault-item')].some(b=>b.textContent.includes('× 2'))),true);
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
})();
