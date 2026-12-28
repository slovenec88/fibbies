import { palBody } from './pal.js';
import { sprites, starOf } from './fx-engine.js';
import { fx, unlockAudio } from './audio.js';
import { bindPull, quiet } from './pull.js';
import { openCamera, LAUNCH_MS } from './camera.js';
import { sprout } from './sprout.js';
import { t } from './i18n.js';

const launchPal = () => `<svg viewBox="0 14 120 102">
        <g fill="#3fa65a"><ellipse cx="43" cy="104" rx="11" ry="6"/><ellipse cx="77" cy="104" rx="11" ry="6"/></g>
        ${palBody(72)}
        <g class="launch-glints" transform="translate(0 -8)" fill="#ffb332">
          <path d="M-1 48Q0 58 8 59Q0 60-1 70Q-2 60-10 59Q-2 58-1 48 M121 52Q122 60 128 61Q122 62 121 70Q120 62 114 61Q120 60 121 52"/>
          <circle cx="7" cy="73" r="3" fill="#ff7592"/><circle cx="113" cy="46" r="3" fill="#ff7592"/>
        </g>
      </svg>`;

export function launchControl(button, start, habitat) {
  const time = button.querySelector('#dt-time');
  button.innerHTML = `
    <span class="launch-buddy" aria-hidden="true">
      ${launchPal()}
    </span>
    <svg viewBox="0 0 340 112" preserveAspectRatio="none" class="launch-elastic" aria-hidden="true">
    </svg>
    <span class="launch-caption">
      <span class="zen-label"><span class="launch-hint" aria-live="polite"></span>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M5 12l7 7 7-7"/></svg>
      </span>
      <span class="zen-total"></span>
    </span>`;
  button.querySelector('.zen-total').append(time);
  const buddy = button.querySelector('.launch-buddy');
  const label = button.querySelector('.launch-hint');
  const art = button.querySelector('.launch-elastic');
  let board = sprout(art, habitat);
  let frame, lastDrawn, amount = 0;
  function paint(q) {
    if (q === lastDrawn) return;
    lastDrawn = q;
    board.bend(q);
    const lean = board.tilt ? q : 0;
    buddy.style.transform = `translate(${3.08 * lean}%,${31.5 * q}%) rotate(${5 * lean}deg) scale(${1 + .14 * q},${1 - .16 * q})`;
  }

  // Draw only the last position reported for each display frame. Always use
  // the exact release position when handing the pal to the flight animation.
  function draw(q) {
    cancelAnimationFrame(frame);
    amount = q;
    if (q) frame = requestAnimationFrame(() => paint(amount));
    else paint(0);
  }
  function launch() {
    cancelAnimationFrame(frame);
    try {
      if (!quiet() && !document.hidden) {
        paint(amount);
        const bar = button.parentNode;
        const box = bar.getBoundingClientRect();
        const from = buddy.getBoundingClientRect();
        Object.assign(bar.style, {
          position: 'fixed', margin: '0', bottom: 'auto',
          left: box.x + 'px', top: box.y + 'px', width: box.width + 'px',
        });
        button.classList.add('taking-off');
        board.bounce(amount);
        fly(from);
        openCamera();
      }
    } catch {
      // Canvas, SVG and Web Animations are optional. Start immediately even
      // if the browser cannot draw the effect.
      cancelFlight();
    }
    start();
  }

  const stop = bindPull(button, 'down', label, t('start'), draw, launch, {
    travel: 38, threshold: 5 / 38, focus: false, tapTarget: button.querySelector('.launch-caption'),
    onStart() {
      clearTimeout(timer);
      draw(0);
      unlockAudio();
    }
  });
  button.setAttribute('aria-label', t('start') + ' · ' + t('launchPal'));

  // Hint once. Don't schedule repeating path redraws on an idle screen.
  const timer = setTimeout(() => {
    if (!buddy.isConnected || quiet() || document.hidden || document.querySelector('dialog[open]')) return;
    const begin = performance.now();
    function dip(now) {
      if (!buddy.isConnected) return;
      if (quiet() || document.hidden) return paint(0);
      const p = Math.min(1, (now - begin) / 930);
      const k = p < .62 ? .5 - .5 * Math.cos(Math.PI * p / .62) : .5 + .5 * Math.cos(Math.PI * (p - .62) / .38);
      paint(k * .19);
      if (p < 1) frame = requestAnimationFrame(dip);
    }
    frame = requestAnimationFrame(dip);
  }, 850);
  const cleanup = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    stop();
  };
  // The day can change while a pointer is captured on the button.
  cleanup.setHabitat = id => {
    if (art.dataset.place === id) return;
    board = sprout(art, id);
    lastDrawn = undefined;
    paint(amount);
  };
  return cleanup;
}

let flightLayer;
export function cancelFlight() {
  flightLayer?.remove();
  flightLayer = null;
}

// Recent and favourite workouts launch directly from their play buttons.
export function launchQuick(button) {
  if (quiet() || document.hidden) return;
  const b = button.getBoundingClientRect();
  const width = Math.min(94, innerWidth * .25);
  const left = Math.max(6, Math.min(innerWidth - width - 6, b.left + (b.width - width) / 2));
  fly({ left, top: b.top + b.height / 2 - width * .42, width }, true);
}

// The workout starts on release. The pal and its trail share a single, short
// flight over the transition and leave the middle of the pose clear.
function fly(b, quick = false) {
  cancelFlight();
  const layer = flightLayer = document.createElement('div');
  try {
    animateFlight(layer, b, quick);
  } catch {
    // Missing canvas or animation support must never prevent starting a workout.
    cancelFlight();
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
  const duration = quick ? 720 : LAUNCH_MS * .78;
  const flight = pal.animate([
    { transform: `scaleY(${quick ? .75 : b.height / (b.width * .85)})`, transformOrigin: '50% 0%' },
    { transform: position(.17) + ' rotate(9deg) scale(.73,1.15)', offset: .17 },
    { transform: position(.46) + ' rotate(-12deg) scale(.85)', offset: .46 },
    { transform: position(.76) + ' rotate(10deg) scale(.94)', opacity: 1, offset: .76 },
    { transform: position(1) + ' rotate(18deg) scale(.28)', opacity: 0 },
  ], { duration, fill: 'both' });

  const s = sprites();
  const trail = [s.fibers[0], s.bands[3], starOf('#ffc44a'), s.fibers[1], s.bands[0], s.twinkle, s.hearts[0]];
  for (let i = 0; i < 10; i++) {
    const bit = document.createElement('canvas');
    bit.width = bit.height = 64;
    bit.getContext('2d').drawImage(trail[i % trail.length], 0, 0, 64, 64);
    layer.append(bit);
    const p = i / 13;
    const spread = (i % 2 ? 1 : -1) * (22 + i % 4 * 11);
    bit.animate([
      { transform: position(p) + ' scale(.15)', opacity: 0 },
      { transform: position(p) + ` translate(${spread * .6}px, 0) rotate(${spread}deg)`, opacity: .94, offset: .4 },
      { transform: position(p) + ` translate(${spread}px, 24px) rotate(${spread * 2}deg) scale(.35)`, opacity: 0 },
    ], { duration: duration * .41, delay: duration * .76 * p, fill: 'both' });
  }
  flight.onfinish = flight.oncancel = () => { if (layer === flightLayer) cancelFlight(); };
}
