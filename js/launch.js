import { palBody } from './pal.js';
import { sprites, starOf } from './fx-engine.js';
import { fx, unlockAudio } from './audio.js';
import { quiet } from './pull.js';
import { openCamera, LAUNCH_MS } from './camera.js';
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
  // pointerup can replace the view before the browser dispatches its synthetic click.
  // Keep the tap that started the workout from also pressing Pause underneath it.
  button.addEventListener('touchend', e => e.preventDefault(), { passive: false });
  const time = button.querySelector('#dt-time');
  button.innerHTML = `
    <span class="launch-buddy" aria-hidden="true"></span>
    <span class="launch-caption">
      <span class="play-disc" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 5.7Q6 2.4 8.9 4.1L20 10.5Q22.5 12 20 13.5L8.9 19.9Q6 21.6 6 18.3Z"/></svg></span>
      <span class="launch-hint"></span>
      <span class="zen-total"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>
    </span>`;
  button.querySelector('.zen-total').append(time);
  const buddy = button.querySelector('.launch-buddy');
  const mascot = document.querySelector('.tabs .nav-pal')?.cloneNode(true);
  if (mascot) buddy.append(mascot);
  else buddy.innerHTML = launchPal();
  const caption = button.querySelector('.launch-caption');
  const disc = button.querySelector('.play-disc');
  function align() {
    const d = disc.getBoundingClientRect();
    button.style.setProperty('--origin', d.left + d.width / 2 - button.getBoundingClientRect().left + 'px');
  }
  const observer = new ResizeObserver(align);
  [button, time, button.querySelector('.launch-hint')].forEach((el) => observer.observe(el));
  button.querySelector('.launch-hint').textContent = t('start');
  button.setAttribute('aria-label', t('start'));
  const controller = new AbortController();
  const on = (el, event, handler) => el.addEventListener(event, handler, { signal: controller.signal });
  let active = null,
    step = 0,
    timer,
    done = false;
  // A tap lets the same wind-up finish hands-free. Once the first tone has
  // played, a held pointer or key controls the release as before.
  let automatic = false;
  function begin(id) {
    if (active !== null || automatic || done) return;
    active = id;
    unlockAudio();
    button.classList.add('dragging');
    function advance() {
      if (document.hidden) return cancel();
      button.dataset.step = ++step;
      try {
        fx.knotTap(step);
      } catch {}
      if (step < 4) timer = setTimeout(advance, 183);
      else if (automatic) timer = setTimeout(launch, 150);
    }
    timer = setTimeout(advance, 350);
  }
  function release() {
    active = null;
    if (step) launch();
    else automatic = true;
  }
  function cancel() {
    automatic = false;
    clearTimeout(timer);
    const id = active;
    active = null;
    if (typeof id === 'number' && button.hasPointerCapture(id)) button.releasePointerCapture(id);
    button.classList.remove('dragging');
    delete button.dataset.step;
    step = 0;
  }
  function launch() {
    if (done || document.hidden || !button.isConnected || document.querySelector('dialog[open], #app[inert]')) return cancel();
    automatic = false;
    done = true;
    clearTimeout(timer);
    try {
      fx.boing();
    } catch {}

    try {
      if (!quiet() && !document.hidden) {
        const bar = button.parentNode,
          box = bar.getBoundingClientRect();
        const b = buddy.getBoundingClientRect();
        const edge = caption.getBoundingClientRect().top;
        Object.assign(bar.style, {
          position: 'fixed',
          margin: '0',
          bottom: 'auto',
          left: box.x + 'px',
          top: box.y + 'px',
          width: box.width + 'px',
        });
        button.classList.add('taking-off');
        jump(b, edge, buddy.firstElementChild, step / 4);
        openCamera();
      }
    } catch {
      cancelFlight();
    }
    start();
  }
  const inside = (e) => {
    return [button, buddy].some((el) => {
      const b = el.getBoundingClientRect();
      return e.clientX >= b.left - 4 && e.clientX <= b.right + 4 && e.clientY >= b.top - 5 && e.clientY <= b.bottom + 4;
    });
  };
  on(button, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || active !== null || automatic || done) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    begin(e.pointerId);
  });
  on(button, 'pointermove', (e) => {
    if (active === e.pointerId && !inside(e)) cancel();
  });
  on(button, 'pointerup', (e) => {
    if (active === e.pointerId) inside(e) ? release() : cancel();
  });
  for (const name of ['pointercancel', 'lostpointercapture'])
    on(button, name, (e) => {
      if (active === e.pointerId) cancel();
    });
  on(button, 'keydown', (e) => {
    if (automatic || done) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) begin(e.code);
    }
  });
  on(button, 'keyup', (e) => {
    if (active === e.code) {
      e.preventDefault();
      release();
    }
  });
  on(button, 'click', (e) => {
    if (e.detail === 0 && active === null && !automatic && !done) {
      begin('assist');
      release();
    }
  });
  on(document, 'keydown', (e) => {
    if (e.key === 'Escape') cancel();
  });
  on(document, 'pointerdown', (e) => {
    if (automatic && !button.contains(e.target)) cancel();
  });
  on(window, 'blur', cancel);
  on(button, 'blur', cancel);
  on(document, 'visibilitychange', () => {
    if (document.hidden) cancel();
  });
  const cleanup = () => {
    observer.disconnect();
    controller.abort();
    cancel();
  };
  return cleanup;
}

function jump(b, edge, svg, power) {
  cancelFlight();
  const layer = (flightLayer = document.createElement('div'));
  layer.className = 'launch-flight vault';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;clip-path:inset(-150vh -110vw ${b.bottom - edge}px)`;
  // Carry the actual lean and arm angles into the first frame of the flight.
  const pose = getComputedStyle(svg).transform;
  const arms = [...svg.querySelectorAll('.pal-arm')].map((el) => [el, getComputedStyle(el).rotate]);
  layer.append(svg);
  document.body.append(layer);
  for (const [arm, angle] of arms)
    if (angle !== 'none') arm.animate([{ rotate: angle }, { rotate: '0deg' }], { duration: 150, easing: 'ease-out' });
  const duration = 650 + power * 280;
  layer.style.setProperty('--flight', duration + 'ms');
  const dx = innerWidth * (0.69 + 0.1 * power) - b.left - b.width / 2;
  const dy = Math.max(112, b.top + b.height / 2 - innerHeight * 0.44);
  const frames = [];
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const u = Math.max(0, (t - 0.09) / 0.91);
    const dip = Math.min(1, t / 0.09);
    const crouch = Math.sin((dip * Math.PI) / 2) * (1 - Math.min(1, u * 7));
    const stretch = Math.sin(Math.min(1, u * 3) * Math.PI);
    const x = dx * (0.35 * u + 0.65 * smooth(u));
    const y = (b.top + b.height * 0.84 - edge) * crouch - dy * u * (2.67 - 1.67 * u + 0.58 * power * (1 - u));
    const k =
      1 +
      (1.02 + 0.32 * power) * Math.sin(Math.PI * Math.min(1, u * 1.14)) -
      0.83 * smooth(Math.max(0, (u - 0.57) / 0.43));
    const angle = -6 * crouch + (17 + power * 10) * Math.sin(u * Math.PI * 1.47);
    frames.push({
      transform: `translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${k * (1 + 0.12 * crouch - 0.14 * stretch)},${k * (1 - 0.12 * crouch + 0.15 * stretch)})`,
      opacity: 1 - smooth(Math.max(0, (u - 0.81) / 0.19)),
    });
  }
  if (pose !== 'none') {
    frames[0] = { transform: pose, opacity: 1, offset: 0 };
    frames.splice(1, 4);
    frames[1].offset = 5 / 60;
  }
  const flight = svg.animate(frames, { duration, fill: 'both' });
  flight.onfinish = flight.oncancel = () => {
    if (layer === flightLayer) cancelFlight();
  };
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
  const width = Math.min(94, innerWidth * 0.25);
  const left = Math.max(6, Math.min(innerWidth - width - 6, b.left + (b.width - width) / 2));
  fly({ left, top: b.top + b.height / 2 - width * 0.42, width }, true);
}

// The workout starts on release. The pal and its trail share a single, short
// flight over the transition and leave the middle of the pose clear.
function fly(b, quick = false) {
  cancelFlight();
  const layer = (flightLayer = document.createElement('div'));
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

  const dx = quick
    ? (b.left + b.width / 2 < innerWidth / 2 ? 1 : -1) * b.width * 0.55
    : Math.min(innerWidth * 0.3, 144);
  const dy = Math.max(0, b.top - Math.max(76, innerHeight * (quick ? 0.13 : 0.24)));
  const position = (p) => `translate(${dx * Math.sin(p * 2.2)}px, ${-dy * (2 * p - p * p)}px)`;
  const duration = quick ? 720 : LAUNCH_MS * 0.78;
  const flight = pal.animate(
    [
      { transform: `scaleY(${quick ? 0.75 : b.height / (b.width * 0.85)})`, transformOrigin: '50% 0%' },
      { transform: position(0.17) + ' rotate(9deg) scale(.73,1.15)', offset: 0.17 },
      { transform: position(0.46) + ' rotate(-12deg) scale(.85)', offset: 0.46 },
      { transform: position(0.76) + ' rotate(10deg) scale(.94)', opacity: 1, offset: 0.76 },
      { transform: position(1) + ' rotate(18deg) scale(.28)', opacity: 0 },
    ],
    { duration, fill: 'both' },
  );

  const s = sprites();
  const trail = [s.fibers[0], s.bands[3], starOf('#ffc44a'), s.fibers[1], s.bands[0], s.twinkle, s.hearts[0]];
  for (let i = 0; i < 10; i++) {
    const bit = document.createElement('canvas');
    bit.width = bit.height = 64;
    bit.getContext('2d').drawImage(trail[i % trail.length], 0, 0, 64, 64);
    layer.append(bit);
    const p = i / 13;
    const spread = (i % 2 ? 1 : -1) * (22 + (i % 4) * 11);
    bit.animate(
      [
        { transform: position(p) + ' scale(.15)', opacity: 0 },
        {
          transform: position(p) + ` translate(${spread * 0.6}px, 0) rotate(${spread}deg)`,
          opacity: 0.94,
          offset: 0.4,
        },
        { transform: position(p) + ` translate(${spread}px, 24px) rotate(${spread * 2}deg) scale(.35)`, opacity: 0 },
      ],
      { duration: duration * 0.41, delay: duration * 0.76 * p, fill: 'both' },
    );
  }
  flight.onfinish = flight.oncancel = () => {
    if (layer === flightLayer) cancelFlight();
  };
}
