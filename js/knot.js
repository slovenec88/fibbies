import { bindPull, center, quiet } from './pull.js';
import { levelShow } from './level-show.js';
import { createFx } from './fx-canvas.js';
import { fx, haptics } from './audio.js';
import { t, numLocale } from './i18n.js';
import { esc } from './critter.js';

const KNOT_INK = '#2b2233';
const KNOT_SVG = `<svg viewBox="-80 -80 160 160" aria-hidden="true">
  <defs>
    <radialGradient id="kn-g"><stop offset="0" stop-color="#ffb3c1" stop-opacity=".5"/><stop offset="1" stop-color="#ff5d73" stop-opacity="0"/></radialGradient>
    <radialGradient id="kn-body" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffc2cc"/><stop offset=".55" stop-color="#ff8798"/><stop offset="1" stop-color="#e2475f"/></radialGradient>
  </defs>
  <circle class="kn-glow" r="78" fill="url(#kn-g)"/>
  <g class="kn" style="--a:0deg;--d:14deg"><ellipse cx="-3" cy="2" rx="62" ry="16" stroke="#ff5d73"/><ellipse class="kn-hi" cx="-3" cy="2" rx="62" ry="16" stroke="#ffb3c1"/></g>
  <g class="kn" style="--a:27deg;--d:-16deg"><ellipse cx="4" cy="-2" rx="57" ry="21" stroke="#ff7b54"/><ellipse class="kn-hi" cx="4" cy="-2" rx="57" ry="21" stroke="#ffd3a8"/></g>
  <g class="kn" style="--a:64deg;--d:12deg"><ellipse cx="-2" cy="-4" rx="60" ry="14" stroke="#ff5d73"/><ellipse class="kn-hi" cx="-2" cy="-4" rx="60" ry="14" stroke="#ffb3c1"/></g>
  <g class="kn" style="--a:98deg;--d:-14deg"><ellipse cx="3" cy="3" rx="55" ry="22" stroke="#ff7b54"/><ellipse class="kn-hi" cx="3" cy="3" rx="55" ry="22" stroke="#ffd3a8"/></g>
  <g class="kn" style="--a:131deg;--d:16deg"><ellipse cx="-4" cy="1" rx="61" ry="17" stroke="#ff5d73"/><ellipse class="kn-hi" cx="-4" cy="1" rx="61" ry="17" stroke="#ffb3c1"/></g>
  <g class="kn" style="--a:158deg;--d:-12deg"><ellipse cx="2" cy="-3" rx="56" ry="19" stroke="#ff7b54"/><ellipse class="kn-hi" cx="2" cy="-3" rx="56" ry="19" stroke="#ffd3a8"/></g>
  <g class="kn-body">
    <circle r="40" fill="url(#kn-body)" stroke="#c93a52" stroke-width="2.5"/>
    <path d="M-26 -30 C-6 -14 -30 10 -8 38 M-4 -40 C16 -20 -10 8 14 37 M18 -35 C36 -14 12 10 30 26 M-38 -8 C-24 4 -40 18 -26 30" stroke="#fff" stroke-opacity=".28" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <g stroke="${KNOT_INK}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path class="kf s0" d="M-20 -10 l7 4 l-7 4 M20 -10 l-7 4 l7 4"/>
      <path class="kf s0" d="M-9 14 q3 -4 6 0 q3 4 6 0 q3 -4 6 0"/>
      <path class="kf s1" d="M-6 13 q6 3 12 0"/>
      <path class="kf s2" d="M-8 10 q8 9 16 0"/>
      <path class="kf s3" d="M-17 -4 q5 -7 10 0 M7 -4 q5 -7 10 0"/>
    </g>
    <g class="kf s1 s2" fill="${KNOT_INK}"><circle cx="-12" cy="-5" r="5"/><circle cx="12" cy="-5" r="5"/><circle cx="-10.4" cy="-6.8" r="1.8" fill="#fff"/><circle cx="13.6" cy="-6.8" r="1.8" fill="#fff"/></g>
    <g class="kf s3"><path d="M-10 8 q10 15 20 0 z" fill="${KNOT_INK}"/><ellipse cx="0" cy="13.2" rx="4.4" ry="2.4" fill="#ff8fab"/></g>
    <path class="kf s0" d="M27 -24 q4 7 0 10 q-4 -3 0 -10z" fill="#bfe8ff" stroke="#6bb8e6" stroke-width="1.2"/>
    <g class="kf s2 s3" fill="#ff5d73" opacity=".7"><ellipse cx="-24" cy="6" rx="6.5" ry="3.8"/><ellipse cx="24" cy="6" rx="6.5" ry="3.8"/></g>
  </g>
  <g transform="translate(-30 -50) scale(1.1)"><path class="kn-heart" style="--hd:0s" d="M0 4 C-9 -3 -6 -11 0 -6 C6 -11 9 -3 0 4Z" fill="#ff5d73"/></g><g transform="translate(28 -56) scale(1.4)"><path class="kn-heart" style="--hd:0.15s" d="M0 4 C-9 -3 -6 -11 0 -6 C6 -11 9 -3 0 4Z" fill="#ff5d73"/></g><g transform="translate(2 -66) scale(0.9)"><path class="kn-heart" style="--hd:0.3s" d="M0 4 C-9 -3 -6 -11 0 -6 C6 -11 9 -3 0 4Z" fill="#ff5d73"/></g>
</svg>`;
export function playKnot(view, reward, { onHome, onAgain, note }) {
  view.innerHTML = `<div class="reward kp">
    <div class="kp-rays"></div>
    <button class="kp-close" aria-label="${esc(t('close'))}"><span class="ms">close</span></button>
    <div class="kp-score">${esc(t('fibersLabel'))}<strong class="kp-num">+0</strong></div>
    <button class="kp-pad rw-earned">
      <svg class="kp-ties" viewBox="-200 -60 400 120"><path/><path/><path/><path/></svg>
      <span class="rw-knot">${KNOT_SVG}</span>
      <span class="e-arrows kp-arrows" aria-hidden="true"><span class="ms">keyboard_double_arrow_left</span><span class="ms">keyboard_double_arrow_right</span></span>
    </button>
    <div class="kp-info">
      <div class="kp-pips"><i></i><i></i><i></i></div>
      <div class="kp-title" aria-live="polite">${t('tapKnot')}</div>
      <div class="kp-guide"></div>
      <div class="kp-actions"><button class="rw-btn primary" id="rw-home">${t('collect')}</button>
      <button class="rw-btn" id="rw-again">${t('again')}</button></div>
    </div></div>`;
  const $ = (sel) => view.querySelector(sel);
  const root = $('.kp'),
    pad = $('.kp-pad'),
    ball = $('.rw-knot'),
    num = $('.kp-num');
  $('.kp-close').onclick = $('#rw-home').onclick = onHome;
  $('#rw-again').onclick = onAgain;
  const colors = ['#ff8999', '#ffab68', '#ffdb56'];
  const v = createFx(root, { colors: ['#ff5d83', '#ffd963'] });
  const fibers = [],
    timers = [];
  let hits = 0,
    unbind,
    show,
    alive = true;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function prepare() {
    root.classList.remove('recover');
    root.style.setProperty('--power', colors[hits]);
    root.dataset.step = hits + 1;
    $('.kp-title').textContent = t('tapKnot');
    unbind = bindPull(
      pad,
      'out',
      $('.kp-guide'),
      t('stretchKnot'),
      (q) => {
        root.style.setProperty('--force', q);
        root.classList.toggle('taut', q === 1);
        const d = 111 + q * 74,
          h = 34 - q * 21;
        pad.querySelectorAll('.kp-ties path').forEach((p, i) => {
          const b = (i < 2 ? 1 : -1) * (1 - q) * 10;
          p.setAttribute(
            'd',
            `M0 3 C${d * 0.47} ${-h + b} ${d} ${-h * 1.35 + b} ${d} ${b} C${d} ${h * 1.3 + b} ${d * 0.58} ${h + b} 0 -7`,
          );
        });
      },
      release,
    );
  }
  function release() {
    root.classList.remove('taut');
    root.classList.add('recover');
    root.style.setProperty('--force', 0);
    view.querySelectorAll('.kp-pips i')[hits].style.background = colors[hits];
    root.dataset.hits = ++hits;
    pad.querySelectorAll('.kn').forEach((loop, i) => {
      if (i < hits * 2) loop.style.opacity = 0;
    });
    $('.kp-guide').textContent = '';
    fx.pop();
    fx.star(hits);
    haptics.buzz(25 * hits);
    if (!quiet()) {
      ball.animate(
        [{ transform: 'scale(1.25,.78)' }, { transform: 'scale(.8,1.22) rotate(-7deg)' }, { transform: 'none' }],
        { duration: 420 },
      );
      v.burst(...center(ball), [16, 42, 96][hits - 1], ['spark', 'star', 'heart'], 0.75 + hits * 0.23);
      v.ring(...center(ball), { color: colors[hits - 1], speed: 500 + hits * 160, width: 5 + hits * 3, life: 0.56 });
      if (hits >= 2) later(155, () => v.ring(...center(ball), { color: '#fff', speed: 650, width: 9, life: 0.6 }));
      scatter([8, 14, 26][hits - 1]);
    }
    if (hits < 3) return later(quiet() ? 100 : 520, prepare);
    root.classList.add('finale');
    pad.classList.add('open');
    $('.kp-title').textContent = t('wellDone');
    fx.boom();
    if (quiet()) return finish();
    v.rockets(5);
    v.twinkles(36);
    later(760, gather);
  }
  function scatter(count) {
    for (let i = 0; i < count; i++) {
      const e = document.createElement('i'),
        a = (i / count) * Math.PI * 2 + hits * 1.38;
      const r = pad.clientWidth * (0.29 + Math.random() * 0.16);
      e.className = 'kp-fiber';
      e.style.color = [colors[hits - 1], '#ff7498', '#ffb055', '#fff4ac'][i % 4];
      e.style.transform = `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * 0.8}px) rotate(${i * 51}deg)`;
      pad.append(e);
      fibers.push(e);
      e.animate([{ transform: 'scale(.25)' }, { transform: e.style.transform }], {
        duration: 490,
        easing: 'cubic-bezier(.15,1.48,.5,1)',
      });
    }
  }
  function gather() {
    const [x, y] = center(num);
    const fmt = new Intl.NumberFormat(numLocale());
    let landed = 0;
    fibers.forEach((e, i) => {
      const [a, b] = center(e);
      e.animate(
        [
          { translate: '0 0' },
          { translate: `${(a < x ? -1 : 1) * 18}px 23px`, offset: 0.3 },
          { translate: `${x - a}px ${y - b}px`, scale: 0.15 },
        ],
        { duration: 620 - i * 4, delay: 15 * i, easing: 'ease-in', fill: 'both' },
      ).onfinish = () => {
        if (!alive) return;
        e.remove();
        landed++;
        num.textContent = '+' + fmt.format(Math.round((reward.total * landed) / fibers.length));
        if (landed % 3 === 0) {
          fx.count(landed / fibers.length);
          v.burst(x, y, 5, ['spark', 'star'], 0.45);
        }
        if (landed === fibers.length) finish();
      };
    });
  }
  function finish() {
    num.textContent = '+' + reward.total.toLocaleString(numLocale());
    if (!quiet()) {
      v.rockets(4);
      v.burst(...center(num), 56, ['star', 'spark', 'heart'], 1.2);
    }
    fx.coins();
    fx.fanfare();
    root.classList.add('paid');
    $('.kp-guide').textContent = note;
    $('#rw-home').focus({ preventScroll: true });
    if (reward.levelAfter > reward.levelBefore) {
      later(850, () => {
        show = levelShow(reward.levelBefore, reward.levelAfter);
      });
    }
  }
  prepare();
  return {
    stop() {
      alive = false;
      unbind();
      timers.forEach(clearTimeout);
      show?.close();
      v.stop();
    },
  };
}
