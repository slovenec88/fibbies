import { fx, haptics } from './audio.js';
import { t } from './i18n.js';

export const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const center = (el) => {
  const b = el.getBoundingClientRect();
  return [b.x + b.width / 2, b.y + b.height / 2];
};

// A captured pointer can travel beyond the target. An interrupted gesture never
// commits. Space works on the focused control, Enter is the single-key alternative.
export function bindPull(el, direction, hint, label, draw, commit, { travel, threshold = 1, focus = true, onStart, tapTarget, silent = false } = {}) {
  const ctrl = new AbortController();
  const on = (event, fn) => el.addEventListener(event, fn, { signal: ctrl.signal });
  let pointer = null, tapOrigin = null,
    start,
    distance,
    sign,
    held = false,
    frame,
    amount = 0,
    note = 0;
  const horizontal = direction === 'out';
  function move(value) {
    amount = Math.max(0, Math.min(1, value));
    const step = Math.floor(amount * 4);
    if (!silent && step > note) {
      fx.knotTap(step);
      haptics.buzz(step === 4 ? 25 : 8);
    }
    note = step;
    el.classList.toggle('primed', amount >= threshold);
    const msg = threshold === 1 && amount === 1 ? t('letGo') : label;
    if (hint.textContent !== msg) hint.textContent = msg;
    draw(amount);
  }
  function releasePointer() {
    const id = pointer;
    pointer = null;
    if (id !== null && el.hasPointerCapture(id)) el.releasePointerCapture(id);
  }
  function stop() {
    releasePointer();
    ctrl.abort();
    cancelAnimationFrame(frame);
    el.classList.remove('primed', 'dragging');
  }
  function release(cancel = false) {
    if (pointer === null && !held) return;
    releasePointer();
    const tapped = !!tapOrigin || (held && !!tapTarget);
    held = false;
    cancelAnimationFrame(frame);
    el.classList.remove('dragging');
    tapOrigin = null;
    if (!cancel && (amount >= threshold || tapped)) {
      stop();
      commit();
    } else move(0);
  }
  const position = (e) => (horizontal ? e.clientX : e.clientY);
  on('pointerdown', (e) => {
    if (pointer !== null || held || e.button !== 0) return;
    e.preventDefault();
    const box = tapTarget?.getBoundingClientRect();
    if (box && e.clientX >= box.left && e.clientX <= box.right &&
        e.clientY >= box.top - 5 && e.clientY <= box.bottom + 5)
      tapOrigin = [e.clientX, e.clientY];
    onStart?.();
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    start = position(e);
    sign = horizontal ? (start < center(el)[0] ? -1 : 1) : direction === 'up' ? -1 : 1;
    distance = travel ?? (horizontal ? el.clientWidth * 0.16 : Math.min(innerHeight * 0.125, direction === 'up' ? 71 : 106));
    el.classList.add('dragging');
  });
  const drag = (e) => {
    if (tapOrigin && Math.hypot(e.clientX - tapOrigin[0], e.clientY - tapOrigin[1]) > 8) tapOrigin = null;
    move(((position(e) - start) * sign) / distance);
  };
  on('pointermove', (e) => {
    if (pointer === e.pointerId) drag(e);
  });
  on('pointerup', (e) => {
    if (pointer === e.pointerId) {
      drag(e);
      release();
    }
  });
  for (const event of ['pointercancel', 'lostpointercapture'])
    on(event, (e) => {
      if (pointer === e.pointerId) release(true);
    });
  window.addEventListener('blur', () => release(true), { signal: ctrl.signal });
  on('blur', () => release(true));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release(true);
  }, { signal: ctrl.signal });
  on('keydown', (e) => {
    if (e.code !== 'Space' || pointer !== null) return;
    e.preventDefault();
    if (held || e.repeat) return;
    onStart?.();
    held = true;
    el.classList.add('dragging');
    const begin = performance.now();
    const tick = (time) => {
      move((time - begin) / 560);
      if (amount < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
  on('keyup', (e) => {
    if (held && e.code === 'Space') {
      e.preventDefault();
      release();
    }
  });
  on('click', (e) => {
    if (e.detail === 0 && !held && pointer === null) {
      onStart?.();
      stop();
      commit();
    }
  });
  el.setAttribute('aria-label', label);
  if (focus) el.focus({ preventScroll: true });
  move(0);
  return stop;
}
