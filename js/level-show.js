import { milestone } from './rewards.js';
import { ART } from './pal.js';
import { t } from './i18n.js';
import { fx, haptics } from './audio.js';
import { createFx } from './fx-canvas.js';
import { bindPull, center, quiet } from './pull.js';

const mascot = ART.slice(ART.indexOf('<g class="pal-body">'), -8);
const wing = `<path d="M92 121 Q49 121 8 87 Q0 138 43 146 Q20 145 22 141 Q28 176 61 171 Q49 179 41 178 Q55 206 103 181Z" fill="#ffbe30" stroke="#9e471e" stroke-width="4" stroke-linejoin="round"/>
<path d="M90 123 Q47 121 10 92 Q25 141 87 141 M88 147 Q46 149 29 145 Q45 168 88 159 M89 167 L48 180 Q72 190 94 174" fill="#fff3a6"/>`,
  badge = (level) => `<svg viewBox="0 -40 320 340" aria-hidden="true">
<defs>
<linearGradient id="lg-rim" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#fffab6"/><stop offset=".38" stop-color="#ffdc46"/><stop offset=".72" stop-color="#ff9b24"/><stop offset="1" stop-color="#ffed75"/></linearGradient>
<linearGradient id="lg-center" x2=".45" y2="1"><stop stop-color="#a43d73"/><stop offset=".5" stop-color="#762469"/><stop offset="1" stop-color="#451650"/></linearGradient>
</defs>
<g class="lg-tail" fill="#ff5974" stroke="#9e234e" stroke-width="5" stroke-linejoin="round">
<path d="M103 182 L67 277 109 261 130 289 161 201Z"/><path d="M217 182 L253 277 211 261 190 289 159 201Z"/></g>
<g class="lg-wings">${wing}<g transform="translate(320 0) scale(-1 1)">${wing}</g></g>
<g transform="translate(91 -45) scale(1.15)" class="lg-friend"><g class="lg-buddy">${mascot}</g></g>
<circle cx="160" cy="158" r="95" fill="#bd582a" stroke="#793542" stroke-width="5"/>
<circle cx="160" cy="151" r="94" fill="url(#lg-rim)" stroke="#ffed96" stroke-width="3"/>
<circle cx="160" cy="151" r="78" fill="url(#lg-center)" stroke="#e77823" stroke-width="6"/>
<circle cx="160" cy="151" r="70" fill="none" stroke="#ffbd7d" stroke-width="2" stroke-dasharray="4 6" stroke-linecap="round"/>
<text x="160" y="185" text-anchor="middle" fill="#fff6ca" font-weight="900" font-size="${level < 10 ? 101 : level < 100 ? 82 : 59}" stroke="#3b103f" stroke-width="7" paint-order="stroke">${level}</text>
<path d="M87 71 Q89 97 111 99 Q89 101 87 126 Q85 101 63 99 Q85 97 87 71Z" fill="#fff" class="lg-spark"/>
</svg>`;

export function levelShow(before, after) {
  const special = milestone(before, after);
  const dlg = document.createElement('dialog');
  dlg.className = 'level-show';
  dlg.setAttribute('aria-label', t('levelUp'));
  dlg.innerHTML = `<div class="lg-stage" data-special="${special}">
     <svg class="launch-line" viewBox="0 0 400 30"><path/><path/><circle cx="12" cy="10" r="10"/><circle cx="388" cy="10" r="10"/></svg>
     <button class="launch-pal" ><svg viewBox="0 0 120 125"><g>${mascot.replace('height="110"', 'height="78"')}</g></svg></button>
     <div class="launch-copy"><strong aria-live="polite"></strong><small></small></div>
     <span class="ms launch-arrow">keyboard_double_arrow_down</span>
     <div class="lg-rays"></div><div class="lg-aura"></div>
     <button class="lg-close" aria-label="${t('close')}"><span class="ms">close</span></button>
     <div class="lg-heading">${t('levelUp')}</div>
     <div class="lg-emblem">${badge(after)}
       ${special ? '<div class="lg-stars">' + Array.from({ length: 5 }, (x, I) => '<span class="ms filled" style="--j:' + I + '">star</span>').join('') + '</div>' : ''}
       ${special === 2 ? '<svg class="lg-crown" viewBox="0 0 100 62"><path d="M12 51 3 10 31 30 50 3 69 30 97 10 88 51Z" fill="#ffda54" stroke="#9e471e" stroke-width="4" stroke-linejoin="round"/><rect x="10" y="46" width="80" height="13" rx="6" fill="#ffad2e" stroke="#9e471e" stroke-width="3"/><path d="M50 19 60 32 50 43 40 32Z" fill="#fa4d79"/><circle cx="6" cy="9" r="5" fill="#fff1a0"/><circle cx="94" cy="9" r="5" fill="#fff1a0"/></svg>' : ''}</div>
     <div class="lg-progress"><div class="lg-n"><span>${t('lv', { n: before })}</span><b>${t('lv', { n: after })}</b></div>
     <div class="lg-track"><div></div></div><div class="lg-xp">100 % XP</div></div>

     <div class="lg-next"><span>${before}</span><span class="ms">arrow_forward</span><strong>${after}</strong></div>
     <div class="lg-actions"><button class="lg-go">${t('done')} <span class="ms">arrow_forward</span></button></div>
   </div>`;
  document.body.append(dlg);
  dlg.showModal();
  const $ = (sel) => dlg.querySelector(sel);
  const root = $('.lg-stage'),
    grip = $('.launch-pal'),
    rope = $('.launch-line');
  const v = createFx(root, { colors: ['#ffda56', '#ff7899', 'warm'] });
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  let resolve;
  const finished = new Promise((r) => {
    resolve = r;
  });
  const close = () => {
    stop();
    timers.forEach(clearTimeout);
    v.stop();
    dlg.onclose = null;
    dlg.close();
    dlg.remove();
    resolve();
  };
  dlg.onclose = $('.lg-close').onclick = $('.lg-go').onclick = close;
  const stop = bindPull(
    grip,
    'down',
    $('.launch-copy strong'),
    t('launchPal'),
    (q) => {
      const dy = q * Math.min(innerHeight * 0.16, 130);
      root.style.setProperty('--charge', q);
      root.classList.toggle('lg-loaded', q === 1);
      grip.style.transform = `translateY(${dy}px) rotate(${-6 * q}deg) scale(${1 - 0.1 * q},${1 + 0.12 * q})`;
      const y = (dy * 400) / rope.clientWidth;
      for (const p of rope.querySelectorAll('path'))
        p.setAttribute('d', `M12 10 Q135 ${24 + y * 0.74} 200 ${24 + y} Q265 ${24 + y * 0.74} 388 10`);
    },
    () => {
      root.classList.add('lg-launch');
      if (quiet()) return reveal();
      fx.boing();
      grip.animate(
        [
          { transform: grip.style.transform },
          { transform: 'translateY(-16vh) scale(.8,1.4)' },
          { transform: 'scale(.16) rotate(25deg)' },
        ],
        { duration: 550, fill: 'forwards' },
      );
      rope.animate([{ scale: '1 1' }, { scale: '1 -.18' }, { scale: '1 0', opacity: 0 }], {
        duration: 460,
        fill: 'forwards',
      });
      v.burst(...center(grip), 45, ['band', 'fiber', 'spark'], 1.1);
      v.implode(...center($('.lg-emblem')), 64 + special * 25, 480);
      later(550, reveal);
    },
  );
  function reveal() {
    root.classList.add('lg-win');
    const pal = $('.lg-friend');
    pal.classList.add('pal-smile');
    fx.levelUp();
    haptics.buzz([75, 35, 150]);
    const actions = () => {
      root.classList.add('lg-ready');
      $('.lg-go').focus();
    };
    if (quiet()) return actions();
    const [x, y] = center($('.lg-emblem'));
    fx.boom();
    v.ring(x, y, { color: '#fff7dd', speed: 1050, width: 20, life: 0.63 });
    v.ring(x, y, { color: '#ffad52', speed: 660, width: 11, life: 0.85 });
    v.burst(x, y, 130, ['band', 'spark', 'star', 'fiber', 'gem'], 1.55);
    v.fountain(x, y, 42, true);
    v.rockets(6);
    later(390, () => {
      pal.classList.add('pal-stretch');
      fx.boing();
      v.twinkles(25);
      v.burst(x, y - 65, 32, ['heart', 'star', 'spark'], 0.78);
    });
    later(840, () => {
      fx.star(4);
      v.rain(36);
      v.ring(x, y, { color: '#ffd666', speed: 510, width: 7, life: 0.65 });
    });
    if (special) {
      root.querySelectorAll('.lg-stars span').forEach((el, i) =>
        later(840 + i * 125, () => {
          el.classList.add('lit');
          fx.star(i + 1);
          haptics.buzz(18);
          v.burst(...center(el), 14, ['star', 'spark'], 0.56);
        }),
      );
      later(1470, () => {
        fx.pop();
        v.rockets(4);
        v.ring(x, y, { color: '#ff87cf', speed: 650, width: 13, life: 0.8 });
        v.twinkles(35);
      });
    }
    if (special === 2) {
      later(1140, () => v.magnet(x, y, 30));
      later(1830, () => {
        root.classList.add('crowned');
        fx.fanfare();
        haptics.buzz([60, 25, 120]);
        v.burst(x, y, 130, ['band', 'heart', 'spark', 'star', 'gem'], 1.75);
        v.rockets(7);
        v.ring(x, y, { color: '#ffdf70', speed: 950, width: 18, life: 0.9 });
      });
      later(2250, () => {
        fx.pop();
        v.twinkles(42);
        v.rain(36);
      });
    }
    later([1510, 2030, 2870][special], () => {
      pal.classList.remove('pal-stretch');
      actions();
    });
  }
  return { close, finished };
}
