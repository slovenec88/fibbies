import { calmReveal, calmMode } from './calm-motion.js';

// Prepare the player behind the zoom. Only start coaching when the instructor is visible.
export const LAUNCH_MS = 1500;
let close, ready, accent;
export function afterCamera(callback) {
  if (!close) {
    // The instructor is already visible. A small accent can run over the
    // first frame, without taking over the screen or delaying the cue.
    if (calmMode()) accent = calmReveal(document.querySelector('#pl-stage'));
    return false;
  }
  ready = callback;
  return true;
}
export function closeCamera() {
  accent?.cancel();
  accent = null;
  close?.(true);
}

// Only measure the two endpoints. The compositor interpolates the layers while
// the player is laid out underneath.
export function openCamera() {
  closeCamera();
  const before = document.querySelector('#view-detail.active');
  const source = before?.querySelector('.micro');
  const world = source?.querySelector('.world');
  const host = source?.querySelector('.host');
  if (!world || !host || document.hidden) return;
  const rect = source.getBoundingClientRect();
  const y = rect.bottom < 40 || rect.top > innerHeight ? innerHeight * 0.45 : rect.y;
  const layers = [...world.querySelectorAll('.plane')];
  const first = layers.map((el) => el.getBoundingClientRect());
  const buddy = host.getBoundingClientRect();
  const frame = document.createElement('div');
  frame.id = 'zoom';
  frame.setAttribute('aria-hidden', 'true');
  const animations = [];
  const play = (el, frames, length, delay = 0, easing = 'cubic-bezier(.39,.04,.16,1)') => {
    const animation = el.animate(frames, {
      duration: length * LAUNCH_MS,
      delay: delay * LAUNCH_MS,
      easing,
      fill: 'backwards',
    });
    animation.oncancel = cleanup;
    animations.push(animation);
    return animation;
  };
  let raf;
  const restore = () => {
    before.inert = false;
  };
  const cleanup = (interrupted = false) => {
    if (close !== cleanup) return;
    close = null;
    clearTimeout(watchdog);
    cancelAnimationFrame(raf);
    for (const animation of animations) animation.cancel();
    frame.remove();
    restore();
    const callback = ready;
    ready = null;
    callback?.(interrupted === true);
  };
  // A browser may drop animation events or stop producing frames.
  const watchdog = setTimeout(cleanup, LAUNCH_MS + 200);
  close = cleanup;
  try {
    const scroll = window.scrollY;
    frame.append(world, host);
    document.body.append(frame);
    before.inert = true;
    before.scrollTop = scroll;
    play(before, [{ opacity: 1 }, { opacity: 0 }], 0.34).onfinish = restore;
    raf = requestAnimationFrame(() => {
      try {
        const stage = document.querySelector('#pl-stage');
        const end = stage.getBoundingClientRect();
        if (!end.width || !end.height || document.hidden) return cleanup();
        const radius = getComputedStyle(stage).borderTopLeftRadius;
        const left = Math.min(end.left, rect.left),
          top = Math.min(end.top, y);
        const right = Math.max(end.right, rect.right),
          bottom = Math.max(y + rect.height, end.bottom);
        const place = (el, x, y, w, h) =>
          Object.assign(el.style, {
            left: x - left + 'px',
            top: y - top + 'px',
            width: w + 'px',
            height: h + 'px',
          });
        place(frame, left, top, right - left, bottom - top);
        frame.style.left = left + 'px';
        frame.style.top = top + 'px';
        place(world, end.left, end.top, end.width, end.height);
        world.classList.add('wide');
        place(host, buddy.left, buddy.top + y - rect.top, buddy.width, buddy.height);
        const last = layers.map((el) => el.getBoundingClientRect());
        const sizes = layers.map((el) => [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop]);
        layers.forEach((el, i) => {
          const [w, h, dx, dy] = sizes[i];
          if (!w || !h) return;
          const transform = (box, shift) =>
            `translate3d(${box.left - end.left - dx}px,${box.top + shift - end.top - dy}px,0) scale(${box.width / w},${box.height / h})`;
          const from = transform(first[i], y - rect.top);
          const to = transform(last[i], 0);
          el.style.transformOrigin = '0 0';
          el.style.transform = to;
          play(el, [{ transform: from }, { transform: to }], el.classList.contains('closeup') ? 0.81 : 0.76);
        });
        const clip = (x, y, w, h, r) =>
          `inset(${y - top}px ${right - x - w}px ${bottom - y - h}px ${x - left}px round ${r})`;
        const clipPath = clip(end.left, end.top, end.width, end.height, radius);
        frame.style.clipPath = clipPath;
        play(frame, [{ clipPath: clip(rect.left, y, rect.width, rect.height, '26px') }, { clipPath }], 0.76);
        play(
          host,
          [
            { opacity: 1, transform: 'none' },
            { opacity: 0.95, transform: 'translate(-13%,-10%) scale(.78) rotate(-5deg)', offset: 0.36 },
            { opacity: 0, transform: 'translate(-74%,16%) scale(.22) rotate(5deg)' },
          ],
          0.52,
          0,
          'ease-in-out',
        );
        play(frame, [{ opacity: 1 }, { opacity: 0 }], 0.19, 0.67, 'linear').onfinish = () => frame.remove();
        play(
          stage.querySelector('.stage-fig'),
          [
            { opacity: 0, transform: 'translateY(7px) scale(.96)' },
            { opacity: 1, transform: 'none' },
          ],
          0.32,
          0.64,
        ).onfinish = cleanup;
        play(stage, [{ opacity: 0 }, { opacity: 1 }], 0.24, 0.39);
        for (const el of document.querySelectorAll('#pl-badge,#pl-stage ~ *,#pl-segments,#player > header'))
          play(
            el,
            [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'none' },
            ],
            0.43,
            0.2,
          );
      } catch {
        cleanup();
      }
    });
  } catch {
    cleanup();
  }
}
