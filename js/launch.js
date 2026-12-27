import { palBody } from './pal.js';
import { sprites, starOf } from './fx-engine.js';
import { fx, unlockAudio } from './audio.js';
import { bindPull, quiet } from './pull.js';
import { t } from './i18n.js';

const launchPal = () => `<svg viewBox="0 14 120 102">
        <g fill="#3fa65a"><ellipse cx="43" cy="104" rx="11" ry="6"/><ellipse cx="77" cy="104" rx="11" ry="6"/></g>
        ${palBody(72)}
        <g class="launch-glints" transform="translate(0 -8)" fill="#ffb332">
          <path d="M-1 48Q0 58 8 59Q0 60-1 70Q-2 60-10 59Q-2 58-1 48 M121 52Q122 60 128 61Q122 62 121 70Q120 62 114 61Q120 60 121 52"/>
          <circle cx="7" cy="73" r="3" fill="#ff7592"/><circle cx="113" cy="46" r="3" fill="#ff7592"/>
        </g>
      </svg>`;

export function launchControl(button, start) {
  const time = button.querySelector('#dt-time');
  button.innerHTML = `
    <span class="launch-buddy" aria-hidden="true">
      ${launchPal()}
    </span>
    <svg viewBox="0 0 340 112" preserveAspectRatio="none" class="launch-elastic" aria-hidden="true">
      <g fill="none" stroke-linecap="round">
        <path class="rubber" stroke="#ba3e61" stroke-width="11"/>
        <path class="rubber" stroke="#ff6d86" stroke-width="9" transform="translate(0 -2)"/>
        <path class="rubber" stroke="#ffbbc4" stroke-width="2.5" transform="translate(0 -4)"/>
        ${[1, -1].map(side => `<g transform="translate(170 0) scale(${side} 1) translate(-170 0)">
          <ellipse cx="37" cy="37" rx="14" ry="9" transform="rotate(22 37 37)" stroke="#ff6383" stroke-width="7"/>
          <path d="M25 31q5-7 18 0" stroke="#ffccd7" stroke-width="2"/>
          <path d="M54 38l-3 10" stroke="#aa3559" stroke-width="7"/>
        </g>`).join('')}
      </g>
    </svg>
    <span class="launch-caption">
      <span class="zen-label"><span class="launch-hint" aria-live="polite"></span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5l6 6 6-6M6 13l6 6 6-6"/></svg>
      </span>
      <span class="zen-total"></span>
    </span>`;
  button.querySelector('.zen-total').append(time);
  const buddy = button.querySelector('.launch-buddy');
  const rubber = button.querySelectorAll('.rubber');
  const label = button.querySelector('.launch-hint');
  function draw(k) {
    const y = 65 + 36 * k;
    const curve = `M52 43 Q111 ${49 + 21 * k} 141 ${y - 4} Q170 ${y + 4} 199 ${y - 4} Q229 ${49 + 21 * k} 288 43`;
    for (const strand of rubber) strand.setAttribute('d', curve);
    buddy.style.transform = `translateY(${k * 33}%) scale(${1 + k * .16},${1 - k * .19})`;
  }
  const stop = bindPull(button, 'down', label, t('launchPal'), draw, () => {
    if (!quiet()) fly(buddy.getBoundingClientRect());
    start();
  }, { travel: 38, focus: false, onStart: unlockAudio });
  button.setAttribute('aria-label', t('start') + ' · ' + t('launchPal'));
  return stop;
}

// Quick starts keep their single tap. Launch from the play icon before the view changes.
export function launchQuick(button) {
  if (quiet()) return;
  const icon = button.querySelector('.quick-play') || button;
  const b = icon.getBoundingClientRect();
  const width = Math.min(94, innerWidth * .25);
  const left = Math.max(6, Math.min(innerWidth - width - 6, b.left + (b.width - width) / 2));
  fly({ left, top: b.top + b.height / 2 - width * .42, width }, true);
}

// The workout starts on release. The pal and its trail share a single, short
// flight over the transition and leave the middle of the pose clear.
function fly(b, quick = false) {
  const layer = document.createElement('div');
  try {
    animateFlight(layer, b, quick);
  } catch {
    // Missing canvas or animation support must never prevent starting a workout.
    layer.remove();
  }
}

function animateFlight(layer, b, quick) {
  layer.className = 'launch-flight';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px`;
  layer.innerHTML = launchPal();
  const pal = layer.firstElementChild;
  document.body.append(layer);
  fx.boing();

  const dx = quick ? (b.left + b.width / 2 < innerWidth / 2 ? 1 : -1) * b.width * .55
    : Math.min(innerWidth * .30, 144);
  const dy = Math.max(0, b.top - Math.max(76, innerHeight * (quick ? .13 : .24)));
  const position = p => `translate(${dx * Math.sin(p * 2.2)}px, ${-dy * (2 * p - p * p)}px)`;
  const flight = pal.animate([
    { transform: 'scale(1,.75)' },
    { transform: position(.17) + ' rotate(9deg) scale(.73,1.15)', offset: .17 },
    { transform: position(.46) + ' rotate(-12deg) scale(.85)', offset: .46 },
    { transform: position(.76) + ' rotate(10deg) scale(.94)', opacity: 1, offset: .76 },
    { transform: position(1) + ' rotate(18deg) scale(.28)', opacity: 0 },
  ], { duration: 720, fill: 'both' });

  const s = sprites();
  const trail = [s.fibers[0], s.bands[3], starOf('#ffc44a'), s.fibers[1], s.bands[0], s.twinkle, s.hearts[0]];
  for (let i = 0; i < 14; i++) {
    const bit = document.createElement('canvas');
    bit.width = bit.height = 64;
    bit.getContext('2d').drawImage(trail[i % trail.length], 0, 0, 64, 64);
    layer.append(bit);
    const p = i / 19;
    const spread = (i % 2 ? 1 : -1) * (22 + i % 4 * 11);
    bit.animate([
      { transform: position(p) + ' scale(.15)', opacity: 0 },
      { transform: position(p) + ` translate(${spread * .6}px, 0) rotate(${spread}deg)`, opacity: .94, offset: .4 },
      { transform: position(p) + ` translate(${spread}px, 24px) rotate(${spread * 2}deg) scale(.35)`, opacity: 0 },
    ], { duration: 320, delay: 560 * p, fill: 'both' });
  }
  flight.onfinish = flight.oncancel = () => layer.remove();
}
