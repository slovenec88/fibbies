import { bindPull, center, quiet } from './pull.js';
import { createFx, raysCanvas, coreCanvas } from './fx-canvas.js';
import { critterSVG, esc } from './critter.js';
import { fx, haptics, voiceGuide } from './audio.js';
import { t } from './i18n.js';
import { calmBurst } from './calm-burst.js';
import { calmMode } from './calm-motion.js';
import { withProfileLock } from './storage.js';

// Glow colour per stage reached: 2 = coral, 3 = violet, 4 = gold.
const HUE = { 2: 12, 3: 285, 4: 75 };

export function playMerge(dlg, from, to, commit, bonus = 0) {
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
  const rank = to.stage - 2;
  dlg.style.setProperty('--mh', HUE[to.stage] ?? 12);
  const colors = [
    ['#ff97a8', '#ffb073'],
    ['#dcabff', '#ff6bd4'],
    ['#ffe470', '#ff7eac'],
  ][rank];
  dlg.style.setProperty('--shine', colors[0]);
  dlg.innerHTML = `
    <div class="mx elastic" data-stage="${to.stage}">
      <div class="mx-glow"></div>
      <div class="mx-rings"><i></i><i></i><i></i></div>
      <div class="e-top"><button class="e-close" aria-label="${esc(t('close'))}"><span class="ms">close</span></button></div>
      <div class="e-source">${esc(from.name)} <b>× 2</b></div>
      <svg class="e-band" aria-hidden="true" viewBox="-200 -60 400 120"><path/><path/><path/></svg>
      <div class="e-arrows" aria-hidden="true"><span class="ms">keyboard_double_arrow_left</span><span class="ms">keyboard_double_arrow_right</span></div>
      <button class="pair-pull"></button>
      <div class="e-help"><strong aria-live="polite"></strong><p>${t('pullPair')}</p></div>
      <div class="mx-orbit">
        <div class="mx-twin a">${critterSVG(from)}</div>
        <div class="mx-twin b">${critterSVG(from)}</div>
      </div>
      <div class="mx-born">${critterSVG(to)}</div>
      <div class="mx-text">
        <div class="mx-kicker">${esc(t('evolvedKicker'))}</div>
        <div class="mx-name" id="merge-result">${esc(to.name)}</div>
        <div class="mx-stars" aria-hidden="true">${Array.from({ length: 4 }, (_, i) => `<i class="${i < to.stage ? 'on' : ''}"><span aria-hidden="true" class="ms filled">star</span></i>`).join('')}</div>
        <button class="e-next" aria-describedby="merge-result">${esc(t('done'))}</button>
      </div>
    </div>`;
  const root = dlg.querySelector('.mx');
  // Lighting and particles are optional. A WebView can refuse a 2D context.
  let v;
  if (!calm && !quiet()) {
    try {
      const rays = raysCanvas(rank === 2 ? [...colors, '#cc98ff'] : colors, 16 + rank * 3, { size: 512 });
      const core = coreCanvas(colors[0]);
      rays.className = 'mx-rays';
      core.className = 'mx-core';
      for (const canvas of [rays, core]) canvas.setAttribute('aria-hidden', 'true');
      root.prepend(rays);
      root.querySelector('.mx-orbit').after(core);
      v = createFx(root, { colors: [...colors, 'warm'], maxDpr: 1 });
    } catch {
      root.querySelectorAll('canvas').forEach(canvas => canvas.remove());
    }
  }

  return new Promise((resolve) => {
    let cancelBurst;
    let canClose = false,
      merged = false;
    const trigger = root.querySelector('.pair-pull');
    const next = root.querySelector('.e-next');
    const finish = () => {
      if (!alive) return;
      alive = false;
      cancelBurst?.();
      for (const id of timers) clearTimeout(id);
      dlg.removeEventListener('click', onTap);
      dlg.removeEventListener('cancel', onCancel);
      dlg.removeEventListener('close', finish);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('calm-change', finish);
      if (merged && !calm) {
        voiceGuide.stop();
        haptics.stop();
      }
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
    const onVisibility = () => {
      if (document.hidden && (merged || trigger.disabled)) finish();
    };
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('calm-change', finish);
    dlg.addEventListener('click', onTap);
    dlg.addEventListener('cancel', onCancel);
    dlg.addEventListener('close', finish, { once: true }); // Android back closes it too
    dlg.showModal();
    root.querySelector('.e-close').onclick = finish;

    const reveal = (x, y) => {
      fx.evolve();
      haptics.buzz([80, 40, 200]);
      if (v && !quiet()) {
        const wave = () => {
          v.ring(x, y, { color: colors[0], speed: 740 + rank * 210, width: 10, life: 0.66 });
          v.burst(
            x,
            y,
            [40, 70, 105][rank],
            ['band', 'fiber', 'star', 'spark', rank ? 'gem' : 'heart'],
            1.12 + rank * 0.24,
          );
          v.twinkles(9 + rank * 8);
        };
        // Let the silhouettes fuse before the first ring and the shower of bands.
        later(70, wave);
        later(155, () => v.fountain(x, y, [12, 24, 36][rank], rank > 0));
        // A second and third family in this visit send up extra showers of hearts.
        for (let i = 0; i < bonus; i++) {
          later(420 + i * 390, () => {
            for (const side of [-1, 1]) {
              v.burst(x + side * x * .58, y * (.87 - i * .24), 20, ['heart', 'star', 'heart'], .72 + .16 * i);
            }
          });
        }
        if (rank > 0) {
          later(410, () => {
            fx.pop();
            wave();
          });
          later(220, () => v.rockets(rank === 1 ? 3 : 7));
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
        if (!root.contains(document.activeElement)) next.focus({ preventScroll: true });
      });
    };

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
          el.style.transform = `translateX(calc(var(--w) * ${side * d})) rotate(${tilt}deg) scale(${-side}, 1)`;
        });
        root
          .querySelectorAll('.e-band path')
          .forEach((path) => path.setAttribute('d', `M${-400 * d} 0 Q0 ${66 * (1 - q)} ${400 * d} 0`));
      },
      requestMerge,
      { silent: !!calm },
    );
    trigger.setAttribute('aria-label', t('merge') + ' · ' + from.name);
    function requestMerge() {
      trigger.disabled = true;
      withProfileLock(release).catch(finish);
    }
    function release() {
      if (!alive || !dlg.open) return;
      merged = commit();
      if (!merged) return finish();
      // The trigger is hidden by .snap. Measure the meeting point while it still has a box.
      const impact = calm || quiet() ? 0 : 230 + rank * 35;
      const [x, y] = center(trigger);
      root.style.setProperty('--impact', impact + 'ms');
      root.classList.add('snap', 'born');
      if (calm) {
        // Show the saved result immediately. Let Done accept the next tap
        // so the release that committed the pair cannot dismiss it.
        root.classList.add('can-close');
        for (const star of root.querySelectorAll('.mx-stars i.on')) star.classList.add('lit');
        next.onclick = finish;
        next.focus({ preventScroll: true });
        try {
          cancelBurst = calmBurst(root.querySelector('.mx-born .critter'), colors, to.stage - 1);
        } catch {
          // The saved result and Done are already usable without a burst.
        }
        return;
      }
      fx.pop();
      // The two silhouettes, band, light and next form share one CSS timeline.
      // This timer only cues secondary effects, never cuts off the travelling pair.
      later(impact, () => reveal(x, y));
      if (impact) v?.implode(x, y, 16 + rank * 12, impact);
    }
  });
}
