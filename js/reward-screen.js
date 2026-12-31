import { calmBurst } from './calm-burst.js';
import { bindPull, quiet } from './pull.js';
import { calmMode, calmReveal } from './calm-motion.js';
import { levelMeter } from './level-meter.js';
// The end-of-session payoff: chest drop, open, count-up, multipliers, loot, XP.
import { TIERS } from './rewards.js';
import { withProfileLock } from './storage.js';
import { critterSVG, chestSVG, esc, stars } from './critter.js';
import { fx, voiceGuide, haptics } from './audio.js';
import { t, getLang, numLocale } from './i18n.js';
import { createFx, raysCanvas, pillarCanvas, coreCanvas, flareCanvas } from './fx-canvas.js';

let numFmt = null; // one formatter per show (creating one every frame is slow)
const fmt = (n) => (numFmt || (numFmt = new Intl.NumberFormat(numLocale(), { maximumFractionDigits: 0 }))).format(Math.round(n));
const fmtX = (x) => new Intl.NumberFormat(numLocale(), { maximumFractionDigits: 2 }).format(x); // ×1,25 in most languages

// Pulls to break the chest open: legendary holds out for one more.
const pullsFor = (tier) => (tier === 3 ? 4 : 3);

// Chest colours (the same as --tc / --tc2 in styles.css) and how big the show gets:
// each tier a clear step up: a gentle wooden show, then rare, epic, and legendary at full force.
export const TIER_COLORS = [['#f2c14e', '#ff9f1c'], ['#5aa9e6', '#4cc9f0'], ['#b388ff', '#ff5fa2'], ['#ffd60a', '#ff5fa2']];
const POWER = [0.7, 1.7, 2.4, 3]; // wooden subtle ... legendary the full show
export const RAINBOW = ['#ff5fa2', '#ffd60a', '#4cc9f0', '#5ee38f', '#b388ff'];

export function playReward(root, rw, options, fallback = false) {
  const { stats = [], onHome, onAgain, onOpen, onLater } = options;
  const calm = calmMode();
  const simple = calm || quiet() || fallback;
  numFmt = null;
  let fast = false;
  let alive = true;
  const timers = new Set();
  const waits = new Map(); // pending sleeps: Skip ends them at once
  // Once stopped, sleep never resolves, so the sequence halts at the next await.
  const sleep = (ms) => new Promise((res) => {
    if (!alive) return;
    const id = setTimeout(() => { timers.delete(id); waits.delete(id); res(); }, fast ? Math.min(ms, 30) : ms);
    timers.add(id);
    waits.set(id, res);
  });

  const PULLS = pullsFor(rw.tier);
  root.innerHTML = `
    <div class="reward${simple ? ' calm-reward' : ''}" data-tier="${rw.tier}">
      ${onOpen ? `<button id="rw-later" aria-label="${t('back')}"><span aria-hidden="true" class="ms">arrow_back</span></button>` : ''}
      ${simple ? '' : `<div class="rw-bright" aria-hidden="true"></div>
      <div class="rw-light" aria-hidden="true"><div class="rw-beams"></div></div>
      <div class="rw-flash" aria-hidden="true"></div>
      <div class="rw-banner" aria-hidden="true"></div>`}
      <button class="rw-skip ripple" id="rw-skip"><span>${t(onOpen ? 'openChest' : 'skip')}</span><span aria-hidden="true" class="ms">fast_forward</span></button>
      <div class="rw-inner">
        <div class="rw-tier">${TIERS[rw.tier].label}</div>
        <button class="rw-chest" aria-label="${t('openChest')}"><span class="rw-pillar" aria-hidden="true"></span>${chestSVG(rw.tier)}<span class="lid-up ms" aria-hidden="true">keyboard_double_arrow_up</span></button>
        <div class="rw-tap"><span aria-live="polite" class="rw-tap-txt"></span><span class="rw-dots" aria-hidden="true">${'<i></i>'.repeat(PULLS)}</span></div>
        ${simple ? '' : `<div class="rw-count">
          <div class="rw-label">${t('fibersLabel')}</div>
          <div class="rw-big-wrap"><div class="rw-big">0</div></div>
          <div class="rw-level"></div>
          <div class="rw-mults"></div>
        </div>`}
        <div class="rw-loot"></div>
        <div class="rw-stats">${stats.map(([v, l]) => `<span><b>${esc(v)}</b>${esc(l)}</span>`).join('')}</div>
        <div class="rw-actions" inert>
          <button class="rw-btn primary ripple" id="rw-home"><span aria-hidden="true" class="ms filled">check</span>${t(onOpen ? 'done' : 'collect')}</button>
          ${onAgain ? `<button class="rw-btn ripple" id="rw-again"><span aria-hidden="true" class="ms">replay</span>${t('again')}</button>` : ''}
        </div>
      </div>
    </div>`;

  const wrap = root.querySelector('.reward');
  const $ = (s) => wrap.querySelector(s);
  let releasePull = null;
  let stopShow = null;
  function stop() {
    if (!alive) return;
    alive = false;
    releasePull?.();
    stopShow?.();
    for (const id of timers) clearTimeout(id);
    for (const button of wrap.querySelectorAll('button')) button.onclick = null;
  }
  // A stored chest stays in the queue until the lid opens or the user skips.
  // A failed save or an already claimed chest must never show a second payout.
  let claiming;
  async function claim() {
    if (!alive || !onOpen) return alive;
    // The animation and Skip can reach the same lid while a merge is saving.
    claiming ??= withProfileLock(() => alive && onOpen()).then(fresh => {
      if (!alive) return;
      if (!fresh) { stop(); onLater?.(); return; }
      rw = fresh;
      $('#rw-later').remove();
      $('#rw-skip span').textContent = t('skip');
    });
    await claiming;
    return alive;
  }
  if (onOpen) $('#rw-later').onclick = () => { stop(); onLater?.(); };
  $('#rw-home').onclick = () => { stop(); onHome(); };
  if (onAgain) $('#rw-again').onclick = () => { stop(); onAgain(); };

  function announceCatch() {
    const line = rw.ranAway ? 'say.ranAway' : rw.isNew ? 'say.newFriend' : 'say.copy';
    voiceGuide.say(t(line, rw.fibbie), { interrupt: false, alt: t(line + 'Any', rw.fibbie) });
  }
  // Reduce Motion skips the flashes, shake and particle show. Only Calm
  // silences the reveal. Both routes use the same claim and earned total.
  if (simple) {
    const chest = $('.rw-chest');
    const lid = $('.chest-lid');
    let hits = 0;
    async function reveal(skipped = false) {
      if (!(await claim()) || wrap.classList.contains('opened')) return;
      releasePull?.();
      releasePull = null;
      $('#rw-skip').hidden = true;
      $('#rw-skip').onclick = null;
      const f = rw.fibbie;
      const caption = rw.ranAway ? t('returnTip', f) : rw.returning ? t('reunited') :
        rw.isNew ? t(f.feminine ? 'newFriendFemale' : 'newFriend') : t('dupe', { n: rw.copies });
      const loot = $('.rw-loot');
      loot.setAttribute('role', 'status');
      loot.innerHTML = `
        <div class="calm-catch">${critterSVG(f)}</div>
        <span class="rw-new">${esc(caption)}</span>
        <b>${esc(f.name)}</b>
        <span>${esc(f.rarityLabel)} ${stars(f.stage)}</span>
        <small>${esc(!rw.ranAway && rw.copies >= 2 ? t('mergeHint') : f.blurb)}</small>
        <strong>${esc(t('fibersStretched', { x: '+' + fmt(rw.total) }))}</strong>
        <div class="rw-level"></div>`;
      levelMeter($('.rw-level'), rw)(rw.total, calm || skipped);
      wrap.classList.add('opened', 'show-loot', 'done');
      $('.rw-actions').inert = false;
      if (!calm) {
        if (!skipped) { fx.open(); haptics.buzz(50); }
        announceCatch();
      } else if (rw.ranAway) {
        const animation = calmReveal(loot);
        stopShow = () => animation?.cancel();
      } else {
        try { stopShow = calmBurst(loot.querySelector('.critter'), TIER_COLORS[rw.tier], rw.tier); }
        catch { /* The catch is visible even if the device has no canvas. */ }
      }
      $('#rw-home').focus({ preventScroll: true });
    }
    function prepare() {
      releasePull = bindPull(chest, 'up', $('.rw-tap-txt'), t('liftLid'), (q) => {
        lid.style.transform = `translateY(${-6 * hits - 25 * q}px)`;
      }, () => {
        wrap.dataset.hits = String(++hits);
        if (hits === PULLS) reveal();
        else prepare();
      }, { tapTarget: chest, silent: calm });
    }
    $('#rw-skip').onclick = () => reveal(true);
    wrap.classList.add('ready');
    prepare();
    return { stop };
  }

  let updateLevel;
  const big = $('.rw-big');
  const bigWrap = big.parentElement;
  const inner = $('.rw-inner');
  const P = POWER[rw.tier];
  /** A size for this chest from the [small, medium, big] it has at power 1, 2 and 3 (wooden goes below small). */
  const lv = (a, b, c) => Math.round(P <= 1 ? a * P : P <= 2 ? a + (b - a) * (P - 1) : b + (c - b) * (P - 2));
  const [tc, tc2] = TIER_COLORS[rw.tier];
  const legendary = rw.tier === 3;
  let core, flare, fxAll;
  try {
    // Lighting: god rays (two layers turning opposite ways), a white-hot core behind the chest and a
    // lens-flare streak. All are small pre-drawn canvases that the graphics chip scales, spins and fades.
    const rayCount = Math.max(8, lv(14, 18, 22));
    const raysA = raysCanvas(legendary ? RAINBOW : [tc, tc, tc2], rayCount, { seed: rw.tier + 1 });
    const raysB = raysCanvas(legendary ? [...RAINBOW].reverse() : [tc2, '#ffffff', tc], Math.round(rayCount * 0.6), { soft: 1.6, seed: rw.tier + 7 });
    raysA.className = 'ray-a'; raysB.className = 'ray-b';
    $('.rw-beams').append(raysA, raysB);
    core = coreCanvas(tc); core.className = 'rw-core';
    flare = flareCanvas(legendary ? '#ffe680' : tc2); flare.className = 'rw-flare';
    $('.rw-light').append(core, flare);
    $('.rw-pillar').append(pillarCanvas(tc));
    fxAll = createFx(wrap, { colors: [tc, tc2] });
  } catch {
    // Reuse the simple reveal before binding pulls or claiming a saved chest.
    return playReward(root, rw, options, true);
  }
  // After Skip the show races to the end: effects stay quiet instead of all firing at once.
  const vfx = Object.fromEntries(Object.entries(fxAll).map(([k, f]) => [k, k === 'stop' ? f : (...a) => { if (!fast) f(...a); }]));
  wrap.dataset.power = ['0', '2', '3', '3'][rw.tier]; // light, rays and glow: wooden gentle, rare bright, epic and legendary full
  // Pulls never cut the show short; only this small Skip button does.
  let skipped = false;
  $('#rw-skip').onclick = async () => {
    if (!(await claim()) || skipped) return;
    fast = true;
    skipped = true;
    $('#rw-skip').hidden = true;
    // Jump any one-off animation (shake, punch, glide, flare) to its end, so nothing is left
    // half-way; the endless ones (rays turning, glow breathing) keep going.
    for (const a of wrap.getAnimations({ subtree: true })) {
      if (a.effect?.getComputedTiming().iterations !== Infinity) { try { a.finish(); } catch {} }
    }
    // A wait already running (the burst playing out, say) ends now instead of finishing its time.
    for (const [id, res] of waits) { clearTimeout(id); timers.delete(id); res(); }
    waits.clear();
    releasePull?.();
  };
  // Start with the chest in the middle of the screen; it moves up once it opens.
  const tierEl = $('.rw-tier');
  const centerChest = (animate = true) => {
    if (wrap.classList.contains('collapse')) return;
    const wr = wrap.getBoundingClientRect();
    if (!wr.height) return;
    // Measure with transitions off, so the current margin is the one actually laid out.
    tierEl.style.transition = 'none';
    const cur = parseFloat(tierEl.style.marginTop) || 0;
    const c = $('.rw-chest').getBoundingClientRect();
    const mid = Math.max(0, wr.top) + Math.min(innerHeight, wr.height) / 2;
    tierEl.style.marginTop = `${Math.max(0, cur + mid - (c.top + c.height / 2) - 10)}px`;
    void tierEl.offsetWidth;
    if (animate) tierEl.style.transition = '';
    else requestAnimationFrame(() => { tierEl.style.transition = ''; });
  };
  const onResize = () => { centerChest(); chestAt = null; placeLight(); };
  addEventListener('resize', onResize);

  // Pause the jingle when the app goes to the background; resume if still counting.
  let musicWanted = false;
  const onVis = () => {
    if (document.hidden) fx.musicStop();
    else if (alive && musicWanted) fx.musicStart(rw.tier);
  };
  document.addEventListener('visibilitychange', onVis);

  stopShow = () => {
    musicWanted = false;
    document.removeEventListener('visibilitychange', onVis);
    removeEventListener('resize', onResize);
    fx.musicStop();
    clearInterval(ambient);
    clearTimeout(snaps);
    vfx.stop();
  };

  let ambient = null;
  let snaps = null;
  const PRAISE = t('praise');

  // Flash, shake and bump run as Web Animations on one element each: toggling classes on the
  // screen made the browser re-style everything under it on every hit.
  // Legendary: the whole screen gets brighter and brighter from the first tap through the burst, the way
  // the screen floods with light as a big chest opens in Vampire Survivors, and darkens back once
  // the chest has glided up for the payout. Going dark again always runs, even after Skip.
  let brightNow = 0;
  function brighten(to, ms) {
    if (!legendary || to === brightNow || (fast && to > brightNow)) return;
    $('.rw-bright').animate([{ opacity: brightNow }, { opacity: to }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
    brightNow = to;
  }

  function flash(strong = true) {
    if (fast) return;
    $('.rw-flash').animate([{ opacity: strong ? 0.95 : 0.35 }, { opacity: 0 }], { duration: strong ? 500 + P * 120 : 250, easing: 'ease-out' });
  }
  function shake(power = P) {
    if (fast) return;
    const a = 3 + power * 3;
    inner.animate([
      { transform: 'none' }, { transform: `translate(${-a}px, ${a / 2}px)` }, { transform: `translate(${a}px, ${-a * 0.6}px)` },
      { transform: `translate(${-a * 0.7}px, ${a * 0.6}px)` }, { transform: `translate(${a * 0.5}px, ${-a / 4}px)` }, { transform: 'none' },
    ], { duration: 220 + power * 70, easing: 'linear' });
  }
  /** Zoom punch for the big chests: the whole screen kicks toward you and settles. */
  function punch() {
    if (fast) return;
    inner.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.25 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out', composite: 'add' });
  }
  /** The light reacts to a hit: the core flares up and the rays swell for a moment. */
  function lightPulse(k = 1) {
    if (fast) return;
    core.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + 0.25 * k})`, offset: 0.3 }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
    $('.rw-beams').animate([{ transform: 'scale(1)' }, { transform: `scale(${1 + 0.08 * k})`, offset: 0.3 }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
    if (P >= 1.5) flare.animate([{ opacity: 0.45 }, { opacity: 1, offset: 0.25 }, { opacity: 0.45 }], { duration: 450, easing: 'ease-out' });
  }
  /** Moves the light so it sits right behind the chest (after the chest shrinks). */
  function placeLight() {
    const c = chestPos();
    $('.rw-light').style.top = `${c.y - wrap.getBoundingClientRect().top}px`;
  }
  function bump() {
    if (fast) return;
    bigWrap.animate([{ transform: 'scale(1)' }, { transform: `scale(${1.12 + P * 0.05})`, offset: 0.4 }, { transform: 'scale(1)' }], { duration: 350, easing: 'ease-out' });
  }
  /** After the opening burst the chest glides up and shrinks, making room for the payout below.
   *  The layout changes in one step; a transform animation then slides it from where it was. */
  function moveUp() {
    const chest = $('.rw-chest');
    const light = $('.rw-light');
    const els = [tierEl, chest];
    const before = els.map((e) => e.getBoundingClientRect());
    const lightBefore = parseFloat(light.style.top) || 0;
    wrap.classList.add('collapse');
    tierEl.style.marginTop = '';
    chestAt = null;
    placeLight();
    if (fast) return;
    gliding = true; // the chest is measured with the glide included until it has landed
    const opts = { duration: 700, easing: 'cubic-bezier(.3,0,0,1)' };
    els.forEach((e, i) => {
      const b = before[i], a = e.getBoundingClientRect();
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      e.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${b.width / a.width})` }, { transform: 'none' }], opts);
    });
    const anim = light.animate([{ transform: `translateY(${lightBefore - (parseFloat(light.style.top) || 0)}px)` }, { transform: 'none' }], opts);
    anim.finished.catch(() => {}).finally(() => { gliding = false; chestAt = null; });
  }
  function stamp(text) {
    if (fast) return; // after Skip the praise banner would only cover the payout
    const b = $('.rw-banner');
    b.textContent = text;
    b.classList.remove('go');
    void b.offsetWidth;
    b.classList.add('go');
  }

  /** Centre of an element in viewport pixels (the effects canvas covers the viewport). */
  const centerOf = (el, dy = 0.5) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * dy }; };
  // Measuring forces a layout, so positions are cached while numbers count.
  let chestAt = null;
  let gliding = false;
  const chestPos = () => (gliding ? centerOf($('.rw-chest'), 0.45) : (chestAt ||= centerOf($('.rw-chest'), 0.45)));

  function setBig(v) {
    big.textContent = fmt(v);
    updateLevel(v, fast);
  }
  function countTo(from, to, ms) {
    chestAt = null; // re-measure once per count, not on every particle
    return new Promise((res) => {
      if (fast || ms <= 0) { setBig(to); res(); return; }
      let t0 = null;
      let lastTick = 0, wave=0;
      const step = (now) => {
        if (!alive) return res();
        if (t0 === null) t0 = now;
        const p = Math.max(0, Math.min(1, (now - t0) / ms));
        const e = 1 - Math.pow(1 - p, 3);
        setBig(from + (to - from) * e);
        if (!fast && !quiet() && wave < (from===0?3:1) && p >= [.05,.36,.63][wave]) {
          const b=centerOf(bigWrap);
          vfx.collect(b.x,b.y,Math.round((6+wave*3)*P),rw.tier,520-wave*40);
          wave++;
        }
        if (now - lastTick > 55 && p < 1) {
          lastTick = now; fx.count(p); haptics.buzz(5);
          const c = chestPos();
          vfx.fountain(c.x, c.y, P + 1, P >= 1.5);
          if (P >= 1.5) vfx.twinkles(P - 1, 0.7);
        }
        if (p >= 1 || fast) { setBig(to); res(); } else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  async function run() {
    // The view may still be swapping in (view transition): wait until it has a size, then center.
    while (alive && !wrap.getBoundingClientRect().height) await new Promise((r) => requestAnimationFrame(r));
    if (!alive) return;
    centerChest(false);
    placeLight(); // the light sits behind the chest, also for the glow on each tap
    // 1. drop in
    wrap.classList.add('dropping');
    await sleep(420);
    if (!alive) return;
    fx.chestLand();
    haptics.buzz(40);
    await sleep(300);
    if (!alive) return;
    wrap.classList.remove('dropping'); // otherwise the drop animation replays when the halo stops
    wrap.classList.add('ready');

    // 2. the chest waits for a few pulls: it jolts, cracks and the lid lifts a little each time.
    // A legendary chest can hardly hold itself together: rubber bands keep bursting above it,
    // quicker with every pull, until the last tap breaks it open.
    let hits = 0;
    const snapLoop = () => {
      if (!alive || fast) return;
      if (!document.hidden) {
        const c = $('.rw-chest').getBoundingClientRect();
        const top = Math.max(0, wrap.getBoundingClientRect().top) + 40;
        const bottom = Math.max(top + 40, c.top - 30);
        const w = Math.min(innerWidth, 520);
        const x = innerWidth / 2 + (Math.random() - 0.5) * w * 0.75;
        // The same rubber-band explosions as when a chest bursts open, only smaller.
        vfx.burst(x, top + Math.random() * (bottom - top), 14 + hits * 4, ['band', 'band', 'spark', 'star'], 0.8 + hits * 0.1);
      }
      snaps = setTimeout(snapLoop, Math.max(260, 620 - hits * 110) + Math.random() * 260);
    };
    if (legendary) snapLoop();
    await new Promise((res) => {
      const chest = $('.rw-chest');
      const lid = $('.chest-lid'), glow = $('.chest-glow');
      $('.chest-base').insertAdjacentHTML('beforebegin',`
        <g class="lift-shine">
          <ellipse cx="80" cy="69" rx="56" ry="12" fill="#ffefac"/>
          <ellipse cx="80" cy="69" rx="47" ry="7" fill="#fffdf3"/>
          <g class="lid-tethers" fill="none" stroke-linecap="round">
           <path stroke="#ff8090" stroke-width="4.8"/><path stroke="#ffccc9" stroke-width="1.7" stroke-dasharray="4 5"/>
           <path stroke="#ffac46" stroke-width="4.8"/><path stroke="#fff4ba" stroke-width="1.7" stroke-dasharray="4 5"/>
          </g>
          <g class="lift-star" fill="#fff8b6"><path d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12Z"/></g>
        </g>`);
      const shine = $('.lift-shine');
      let unbind;
      function done(){
        unbind?.();
        wrap.classList.remove('lifting','charged','grabbing');
        lid.style.transform='';glow.style.opacity='';shine.remove();
        chest.style.removeProperty('--lift');releasePull=null;res();
      }
      releasePull=done;
      if(skipped){done();return}
      wrap.classList.add('lifting');
      function draw(q){
        const height=hits*6+(30+hits*3)*q;
        const angle=height*.105;
        wrap.classList.toggle('grabbing',q>0);
        wrap.classList.toggle('charged',q===1);
        lid.style.transform=`translateY(${-height}px) rotate(${-angle}deg)`;
        glow.style.opacity=Math.min(1,height/14);
        shine.style.opacity=Math.min(1,height/13);
        shine.querySelectorAll('.lid-tethers path').forEach((p,i)=>{
          const side=i<2?-1:1, x=80+side*25, y=68-height-angle*(x-20)*.017;
          const bulge=side*(21-q*9);
          p.setAttribute('d',`M${x} 74 C${x+bulge} 63 ${x+bulge*1.6} ${y+10} ${x+side*13} ${y} Q${x-side*12} ${(y+74)/2} ${x} 74`);
        });
        $('.lift-star').setAttribute('transform',`translate(80 ${70-height*.43}) scale(${q*(.76+hits*.17)})`);
        chest.style.setProperty('--lift',q);
      }
      function prepare(){
        unbind=bindPull(chest,'up',$('.rw-tap-txt'),t('liftLid'),draw,()=>{
          hits++;
          wrap.dataset.hits=String(hits);
          const c=centerOf(chest,.43);
          fx.pop();fx.star(hits);haptics.buzz(20+hits*21);
          brighten(hits*.15,300);
          lightPulse(.55+hits*.36);
          if(!quiet()){
            vfx.burst(c.x,c.y,Math.round((6+hits*7)*(.65+.57*P)),['spark','star','band','fiber'],.59+hits*.16);
            vfx.ring(c.x,c.y,{color:tc,speed:360+hits*132,width:3+hits*2,life:.42});
            if(hits>=2)vfx.fountain(c.x,c.y,Math.round((hits-1)*5*P),P>=1.5);
            if(hits>=3)vfx.ring(c.x,c.y,{color:'#fff4c4',speed:450,width:5,life:.56});
            const k=.035*hits;
            chest.querySelector('svg').animate([{transform:'none'},{transform:`scale(${1+k},${1-k})`},{transform:'none'}],{duration:320});
          }
          if(hits===PULLS){done();return}
          const from=lid.style.transform;
          prepare();
          if(!quiet())lid.animate([{transform:from},{transform:lid.style.transform}],{duration:230,easing:'cubic-bezier(.15,1.4,.4,1)'});
        }, { tapTarget: chest });
      }
      prepare();
    });
    clearTimeout(snaps);
    if (!alive) return;

    // 3. charge up... then BOOM
    $('.rw-chest').blur();
    wrap.classList.add('opening');
    fx.charge();
    haptics.buzz([15, 40, 15, 40, 15, 30, 15, 20, 15, 15, 40]);
    // Light swirls in and gets sucked into the chest: longer and denser for better chests.
    const chargeMs = lv(950, 1150, 1400);
    brighten(0.75, chargeMs);
    { const c = centerOf($('.rw-chest')); vfx.implode(c.x, c.y, lv(18, 45, 90), chargeMs); }
    await sleep(chargeMs);
    if (!(await claim())) return;
    updateLevel = levelMeter($('.rw-level'), rw);
    flash();
    brighten(0.9, 400);
    // The chest bursts open where it stands, in the middle of the screen; it moves up afterwards.
    wrap.classList.add('opened', 'party');
    if (!fast && !quiet()) {
$('.chest-lid').animate([{transform:'translateY(-10px) rotate(-6deg)'},{transform:'translate(-8px,-49px) rotate(-21deg)',offset:.52},{transform:'translate(-5px,-39px) rotate(-17deg)'}],{duration:540,easing:'ease-out'});
$('.chest-base').animate([{transform:'scale(1.13,.83)'},{transform:'scale(.95,1.08)'},{transform:'none'}],{duration:410})
    }
    fx.boom();
    fx.open();
    haptics.buzz(160);
    shake();
    if (P >= 2.2) punch();
    if (P >= 1.5) {
      // Lens flare: a streak that shoots out sideways and then glows on, dimmer.
      flare.animate([
        { transform: 'scaleX(0)', opacity: 1 }, { transform: `scaleX(${P >= 2.2 ? 1.5 : 1.15})`, opacity: 1, offset: 0.35 }, { transform: 'scaleX(1)', opacity: 0.45 },
      ], { duration: 700, easing: 'ease-out', fill: 'forwards' });
    }
    {
      const c = chestPos();
      vfx.ring(c.x, c.y, { color: '#fff', speed: 1100, width: 12 + P * 4, life: 0.5 + P * 0.08 });
      if (P >= 1.5) vfx.ring(c.x, c.y, { color: tc, speed: 750, width: 10, life: 0.75 });
      if (P >= 2.2) vfx.ring(c.x, c.y, { color: tc2, speed: 450, width: 8, life: 1 });
      vfx.burst(c.x, c.y, lv(40, 80, 130), P >= 1.5 ? ['band', 'star', 'spark', 'fiber', 'gem'] : ['band', 'star', 'spark', 'fiber'], 0.9 + P * 0.15);
      vfx.fountain(c.x, c.y, lv(16, 28, 45), P >= 1.5);
      if (P >= 2.2) {
        // Epic and legendary: a second blast a moment later.
        const id = setTimeout(() => {
          timers.delete(id);
          if (!alive || fast) return;
          flash(false); shake(2); fx.pop(); lightPulse(1.4);
          vfx.ring(c.x, c.y, { color: '#fff', speed: 1300, width: 10, life: 0.6 });
          vfx.burst(c.x, c.y, 70, ['band', 'fiber', 'gem', 'spark'], 1.3);
        }, 320);
        timers.add(id);
      }
    }
    voiceGuide.say(t('say.chest', { name: getLang() === 'en' ? TIERS[rw.tier].name : TIERS[rw.tier].label }));
    musicWanted = true;
    fx.musicStart(rw.tier);

    // Let the burst play out in the middle, then glide up to make room for the payout.
    // Legendary stays in the middle 3 s longer, with more bursts going off around it.
    const settle = lv(1000, 1200, 1400) + (legendary ? 3000 : 0);
    const id = setTimeout(() => { timers.delete(id); if (alive) brighten(1, settle - 400); }, 400);
    timers.add(id);
    if (legendary) {
      for (const at of [900, 1400, 1900, 2400, 2900, 3400, 3900]) {
        const bid = setTimeout(() => {
          timers.delete(bid);
          if (!alive || fast) return;
          const c = chestPos();
          const x = c.x + (Math.random() - 0.5) * 160, y = c.y - 40 - Math.random() * 120;
          fx.pop(); lightPulse(1.1);
          vfx.ring(x, y, { color: Math.random() < 0.5 ? tc : tc2, speed: 800, width: 8, life: 0.5 });
          vfx.burst(x, y, 50, ['band', 'star', 'spark', 'gem'], 1.1);
        }, at);
        timers.add(bid);
      }
    }
    await sleep(settle);
    if (!alive) return;
    moveUp();
    await sleep(380);
    if (!alive) return;
    brighten(0, 900); // the chest is up: the screen goes back to how it was
    wrap.classList.add('show-count');
    await countTo(0, rw.base, 1500);
    if (!alive) return;

    // 4. multipliers
    const ml = $('.rw-mults');
    for (let i = 0; i < rw.mults.length; i++) {
      if (!alive) return;
      const m = rw.mults[i];
      await sleep(260);
      if (!alive) return;
      const pill = document.createElement('div');
      pill.className = `rw-mult${m.hot ? ' hot' : ''}`;
      pill.innerHTML = `<span aria-hidden="true" class="ms filled">${m.icon}</span>${esc(m.label)}<b>×${fmtX(m.x)}</b>`;
      ml.appendChild(pill);
      if (!fast && !quiet()) {
 const origin=centerOf(pill),b=centerOf($('.rw-big-wrap'));
 const spark=document.createElement('i');spark.className='bonus-flight';
 spark.textContent='×'+fmtX(m.x);
 spark.style.left=origin.x+'px';spark.style.top=origin.y+'px';
 wrap.append(spark);
 spark.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'translateY(-19px) scale(1.14)',offset:.34},{opacity:1,transform:'translate('+(b.x-origin.x)*.6+'px,'+(b.y-origin.y)*.65+'px)',offset:.68},{opacity:0,transform:'translate('+(b.x-origin.x)+'px,'+(b.y-origin.y)+'px) scale(.25)'}],{duration:460,delay:125,fill:'both'}).onfinish=()=>spark.remove();
 $('.chest-face').animate([{transform:'none'},{transform:'translateY(-4px) scale(1.06,.87)'},{transform:'none'}],{duration:410});
      }
      fx.slam(m.hot);
      haptics.buzz(m.hot ? [40, 30, 80] : 60);
      shake(m.hot ? P + 1 : P);
      flash(false);
      bump();
      lightPulse(m.hot ? 1.2 : 0.7);
      {
        const b = centerOf(pill);
        vfx.ring(b.x, b.y, { color: m.hot ? '#ff9f1c' : tc, speed: 420 + P * 120, width: 6, life: 0.4 });
        vfx.burst(b.x, b.y, (m.hot ? 14 : 8) * P, ['spark', 'star', 'band'], 0.6);
        const c = chestPos();
        vfx.fountain(c.x, c.y, (m.hot ? 10 : 5) * P, P >= 1.5);
      }
      await countTo(rw.steps[i], rw.steps[i + 1], 650);
      if (!alive) return;
    }

    // 5. total
    await sleep(200);
    if (!alive) return;
    big.parentElement.classList.add('final');
    musicWanted = false;
    fx.musicStop();
    fx.fanfare();
    fx.coins();
    flash();
    lightPulse(1.5);
    {
      const b = centerOf(bigWrap);
      vfx.ring(b.x, b.y, { color: '#fff', speed: 900, width: 10 + P * 3, life: 0.5 });
      vfx.burst(b.x, b.y, lv(30, 55, 90), ['band', 'spark', 'star', 'fiber'], 1);
      // Loot from all around flies into the total, some pieces landing with a little spark.
      vfx.magnet(b.x, b.y, lv(10, 26, 44));
      if(!quiet()) {
        vfx.collect(b.x,b.y,[8,17,29,44][rw.tier],rw.tier,750);
        if(legendary){
          const id=setTimeout(()=>{timers.delete(id);vfx.collect(b.x,b.y,52,3,540)},670);
          timers.add(id);
        }
      }
      const c = chestPos();
      vfx.fountain(c.x, c.y, lv(20, 26, 30), P >= 1.5);
      if (P >= 1.5) vfx.rain(lv(0, 24, 40));
      vfx.rockets(lv(2, 4, 7));
      vfx.twinkles(P * 6);
      if (P >= 2.2) {
        punch();
        const id = setTimeout(() => { timers.delete(id); if (alive && !fast) { vfx.rockets(5); vfx.twinkles(20); } }, 1300);
        timers.add(id);
      }
    }
    stamp(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    haptics.buzz([30, 30, 60, 30, 120]);
    await sleep(900);
    if (!alive) return;

    // 6. loot
    await sleep(650);
    if (!alive) return;
    const f = rw.fibbie;
    const loot = $('.rw-loot');
    // A shy Fibbie arrives like any other, with its name and everything; only then does it look
    // around and bolt off the screen so fast that rubber bands pop up in its wake.
    const ran = rw.ranAway;
    const copies = rw.copies + (ran ? 1 : 0); // as it would have been, had it stayed
    loot.innerHTML = `
      <div class="rw-card${ran ? ' runaway' : ''}" data-rarity="${f.rarity}">
        <div class="rw-critter">${ran ? `<div class="rw-runner">${critterSVG(f)}</div>` : critterSVG(f)}</div>
        <div class="rw-card-text">
          <span class="rw-new">${rw.returning ? t('reunited') : rw.isNew ? t(f.feminine ? 'newFriendFemale' : 'newFriend') : t('dupe', { n: copies })}</span>
          <b>${esc(f.name)}</b>
          <span class="rw-rarity">${esc(f.rarityLabel)}</span>${stars(f.stage, false)}
          <small${!ran && copies >= 2 ? ' class="rw-merge"' : ''}>${esc(!ran && copies >= 2 ? t('mergeHint') : f.blurb)}</small>
        </div>
      </div>`;
    if(!fast && !quiet()){
 const guest=document.createElement('div');
 guest.className='reward-guest';
 guest.innerHTML='<div class="guest-halo"></div><div class="guest-fib">'+critterSVG(f)+'</div><strong>'+esc(f.name)+'</strong>';
 wrap.append(guest);
 const pet=guest.querySelector('.guest-fib'),origin=centerOf($('.rw-chest')),b=centerOf(pet);
 const size=pet.offsetWidth;
 const from='translate('+(origin.x-b.x)+'px,'+(origin.y-b.y)+'px) scale(.13)';
 fx.boing();vfx.implode(b.x,b.y,lv(12,24,44),470);
 pet.animate([{transform:from,opacity:0},{transform:'translateY(-18px) scale(1.08) rotate(-7deg)',opacity:1,offset:.46},{transform:'scale(1.08,.88)',offset:.68},{transform:'none'}],{duration:640,easing:'ease-out'});
 await sleep(350);
 if(!alive)return;
 if(!fast){
   fx.star(3);haptics.buzz(45);
   vfx.ring(b.x,b.y,{color:tc,speed:600,width:10,life:.62});
   vfx.burst(b.x,b.y,lv(28,48,68),['star','heart','spark'],1.15);
   guest.classList.add('arrived');
   await sleep(800+rw.tier*115);
 }
 if(!alive)return;
 if(!fast){
   const card=loot.querySelector('.rw-critter'),end=centerOf(card);
   const goal='translate('+(end.x-b.x)+'px,'+(end.y-b.y-16)+'px) scale('+card.offsetWidth/size+')';
   guest.classList.add('landing');
   pet.animate([{transform:'none'},{transform:'translate(18px,-32px) rotate(9deg)',offset:.24},{transform:goal}],{duration:390,fill:'forwards',easing:'ease-in-out'});
   await sleep(390);
 }
 guest.remove();
 if(!alive)return;
}
    wrap.classList.add('show-loot');
    if(!fast)fx.pop();
    haptics.buzz(50);
    { const l = centerOf(loot.querySelector('.rw-critter') || loot); vfx.burst(l.x, l.y, 10 + P * 6, ['heart', 'star', 'spark'], 0.6); }
    if (ran) {
      const card = loot.querySelector('.rw-card');
      const runner = loot.querySelector('.rw-runner');
      await sleep(1200);
      if (!alive) return;
      if (!fast) {
        runner.classList.add('look'); // glances left, right, then crouches
        await sleep(1000);
        if (!alive) return;
      }
      if (!fast) { // Skip may have come during the look: then it is simply gone
        const from = centerOf(runner, 0.6);
        runner.classList.add('dash');
        fx.runAway();
        haptics.buzz([20, 30, 20, 30, 60]);
        // Rubber bands spring up along its path as it accelerates away.
        const to = innerWidth + 60;
        for (let i = 0; i <= 9; i++) {
          const id = setTimeout(() => {
            timers.delete(id);
            if (!alive) return;
            const k = i / 9;
            vfx.burst(from.x + (to - from.x) * k * k, from.y + (Math.random() - 0.5) * 18, i < 2 ? 4 : 2, ['band', 'band', 'spark'], 0.35);
          }, 120 + i * 40);
          timers.add(id);
        }
        await sleep(700);
        if (!alive) return;
      }
      card.classList.add('gone');
    }
    announceCatch();

    await sleep(200);
    if (!alive) return;
    wrap.classList.add('done');
    $('.rw-actions').inert = false;
    $('#rw-skip').hidden = true;
    chestAt = null; placeLight(); // in case anything moved while the show raced through
    ambient = setInterval(() => { if (alive && !document.hidden) { vfx.embers(1); if (P >= 2.2) vfx.twinkles(1, 0.6); } }, 450);
    const act = $('.rw-actions');
    if (act.getBoundingClientRect().bottom > innerHeight) act.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  run();
  return { stop };
}
