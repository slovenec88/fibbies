import { bindPull, center, quiet } from './pull.js';
import { createFx } from './fx-canvas.js';
import { critterSVG, esc } from './critter.js';
import { fx, haptics, voiceGuide } from './audio.js';
import { t } from './i18n.js';
import { calmBurst } from './calm-burst.js';
import { calmMode } from './calm-motion.js';

// Glow colour per stage reached: 2 = coral, 3 = violet, 4 = gold.
const HUE = { 2: 12, 3: 285, 4: 75 };

export function playMerge(dlg, from, to, commit) {
  const calm = calmMode();
  const timers = new Set();
  let alive = true;
  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      if (alive) fn();
    }, ms);
    timers.add(id);
  };
  const hue = HUE[to.stage] ?? 12;
  dlg.style.setProperty('--mh', hue);
  const colors = [
    ['#ff97a8', '#ffb073'],
    ['#dcabff', '#ff6bd4'],
    ['#ffe470', '#ff7eac'],
  ][to.stage - 2];
  dlg.style.setProperty('--shine', colors[0]);
  dlg.innerHTML = `
    <div class="mx elastic" data-stage="${to.stage}">
      <div class="mx-glow"></div>
      <div class="mx-rays"></div>
      <div class="mx-rings"><i></i><i></i><i></i></div>
      <div class="e-top"><button class="e-close" aria-label="${esc(t('close'))}"><span class="ms">close</span></button></div>
      <div class="e-source">${esc(from.name)} <b>× 2</b></div>
      <svg class="e-band" viewBox="-200 -60 400 120"><path/><path/><path/></svg>
      <div class="e-arrows"><span class="ms">keyboard_double_arrow_left</span><span class="ms">keyboard_double_arrow_right</span></div>
      <button class="pair-pull"></button>
      <div class="e-help"><strong aria-live="polite"></strong><p>${t('pullPair')}</p></div>
      <div class="mx-orbit">
        <div class="mx-twin a"><div class="mx-spin">${critterSVG(from)}</div></div>
        <div class="mx-twin b"><div class="mx-spin">${critterSVG(from)}</div></div>
      </div>
      <div class="mx-core"></div>
      <div class="mx-wave"></div>
      <div class="mx-born">${critterSVG(to)}</div>
      <div class="mx-fx"></div>
      <div class="mx-flash"></div>
      <div class="mx-text">
        <div class="mx-kicker">${esc(t('evolvedKicker'))}</div>
        <div class="mx-name">${esc(to.name)}</div>
        <div class="mx-stars" aria-hidden="true">${Array.from({ length: 4 }, (_, i) => `<i class="${i < to.stage ? 'on' : ''}"><span aria-hidden="true" class="ms filled">star</span></i>`).join('')}</div>
        <button class="e-next">${esc(t('done'))}</button>
      </div>
    </div>`;
  const root = dlg.querySelector('.mx');
  const fxLayer = dlg.querySelector('.mx-fx');

  // Sparks thrown off the spinning pair, and the big burst when they fuse.
  function sparks(n, { dist = 160, spread = 1, size = 1, life = 1100 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      const ang = Math.random() * Math.PI * 2;
      const d = dist * (0.5 + Math.random() * spread);
      p.style.setProperty('--tx', `${Math.cos(ang) * d}px`);
      p.style.setProperty('--ty', `${Math.sin(ang) * d}px`);
      p.style.setProperty('--s', String(size * (0.5 + Math.random())));
      p.style.background = `oklch(0.88 0.17 ${hue + (Math.random() * 120 - 60)})`;
      p.style.animationDuration = `${life * (0.7 + Math.random() * 0.6)}ms`;
      if (Math.random() < 0.3) p.className = 'star';
      fxLayer.appendChild(p);
      setTimeout(() => p.remove(), life * 1.4);
    }
  }

  return new Promise((resolve) => {
    let cancelBurst;
    let canClose = false,
      merged = false;
    const v = calm ? null : createFx(root, { colors: [...colors, 'warm'] });
    const finish = () => {
      if (!alive) return;
      alive = false;
      cancelBurst?.();
      for (const id of timers) clearTimeout(id);
      dlg.removeEventListener('click', onTap);
      dlg.removeEventListener('cancel', onCancel);
      if (dlg.open) dlg.close();
      dlg.innerHTML = '';
      unbind();
      v?.stop();
      resolve(merged);
    };
    const onTap = () => {
      if (canClose) finish();
    };
    const onCancel = finish;
    dlg.addEventListener('click', onTap);
    dlg.addEventListener('cancel', onCancel);
    dlg.addEventListener('close', finish, { once: true }); // Android back closes it too
    dlg.showModal();
    root.querySelector('.e-close').onclick = finish;

    const reveal = () => {
      root.classList.add('born');
      fx.evolve();
      haptics.buzz([80, 40, 200]);
      if (!quiet()) {
        const rank = to.stage - 2;
        const [x, y] = center(root.querySelector('.mx-orbit'));
        const wave = () => {
          v.ring(x, y, { color: colors[0], speed: 740 + rank * 210, width: 17, life: 0.66 });
          v.burst(
            x,
            y,
            [48, 98, 160][rank],
            ['band', 'fiber', 'star', 'spark', rank ? 'gem' : 'heart'],
            1.12 + rank * 0.24,
          );
          v.twinkles(9 + rank * 8);
        };
        wave();
        v.fountain(x, y, [15, 35, 60][rank], rank > 0);
        if (rank > 0) {
          later(340, () => {
            fx.pop();
            wave();
          });
          v.rockets(rank === 1 ? 3 : 7);
          later(510, () => v.rain(rank === 1 ? 22 : 52));
        }
        if (rank === 2) {
          later(670, () => v.magnet(x, y, 38));
          later(1270, () => {
            wave();
            fx.boom();
            v.rockets(5);
          });
        }
      }
      sparks(46, { dist: 190, spread: 1.2, size: 1.3, life: 1300 });
      later(350, () => sparks(24, { dist: 260, spread: 0.6, life: 1500 }));
      // Stars light up one by one.
      const st = dlg.querySelectorAll('.mx-stars i.on');
      st.forEach((s, i) =>
        later(650 + i * 230, () => {
          s.classList.add('lit');
          fx.star(i + 1);
          haptics.buzz(25);
        }),
      );
      later(700, () => voiceGuide.say(t('evolved', to), { alt: t('say.evolvedAny', to) }));
      later(900 + st.length * 230, () => {
        canClose = true;
        root.classList.add('can-close');
      });
    };

    const trigger = root.querySelector('.pair-pull');
    const twins = root.querySelectorAll('.mx-twin');
    const unbind = bindPull(
      trigger,
      'out',
      root.querySelector('.e-help strong'),
      t('tension'),
      (q) => {
        root.style.setProperty('--q', q);
        root.classList.toggle('primed', q === 1);
        const d = 0.131 + 0.208 * q;
        twins.forEach((el, i) => {
          const side = i ? 1 : -1;
          const tilt = calm ? 0 : side * 17 * q;
          el.style.transform = `translateX(${side * d * trigger.clientWidth}px) rotate(${tilt}deg) scaleX(${-side})`;
        });
        root
          .querySelectorAll('.e-band path')
          .forEach((path) => path.setAttribute('d', `M${-400 * d} 0 Q0 ${66 * (1 - q)} ${400 * d} 0`));
      },
      () => {
        merged = commit();
        if (!merged) return finish();
        trigger.disabled = true;
        root.classList.add('snap');
        if (calm) {
          // Show the saved result immediately. Let Done accept the next tap
          // so the release that committed the pair cannot dismiss it.
          root.querySelector('.mx-orbit').hidden = true;
          root.classList.add('born', 'can-close');
          for (const star of root.querySelectorAll('.mx-stars i.on')) star.classList.add('lit');
          const next = root.querySelector('.e-next');
          next.onclick = finish;
          next.focus({ preventScroll: true });
          cancelBurst = calmBurst(root.querySelector('.mx-born .critter'), colors, to.stage - 1);
          return;
        }
        fx.pop();
        const ms = quiet() ? 0 : 230 + (to.stage - 2) * 35;
        if (ms) {
          v.implode(...center(trigger), 24 + (to.stage - 2) * 26, ms);
          twins.forEach((el, i) =>
            el.animate(
              [
                { transform: el.style.transform },
                { transform: `scale(${i ? -1.35 : 1.35},.73)`, filter: 'brightness(2)' },
              ],
              { duration: ms, easing: 'ease-in', fill: 'forwards' },
            ),
          );
          root
            .querySelector('.e-band')
            .animate([{ scale: '1 1' }, { scale: '0 1' }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
        }
        later(ms, () => {
          root.classList.add('flash');
          reveal();
        });
      },
      { silent: !!calm },
    );
  });
}
