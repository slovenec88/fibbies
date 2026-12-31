import { calmMode } from './calm-motion.js';

// These reactions only change a pose. The inventory decides who is awake.
const playing = new WeakMap();
function react(svg, draw) {
  playing.get(svg)?.();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!svg?.animate || document.hidden || reduced.matches || calmMode()) return () => {};
  const effects = [];
  function stop() {
    if (playing.get(svg) !== stop) return;
    playing.delete(svg);
    for (const effect of effects) effect.cancel();
    document.removeEventListener('visibilitychange', stop);
    document.removeEventListener('calm-change', stop);
    reduced.removeEventListener('change', stop);
  }
  playing.set(svg, stop);
  try {
    draw((target, frames, duration) => {
      const el = target ? svg.querySelector(target) : svg;
      if (el) effects.push(el.animate(frames, {duration, easing: 'ease-in-out'}));
    });
    document.addEventListener('visibilitychange', stop);
    document.addEventListener('calm-change', stop);
    reduced.addEventListener('change', stop);
    Promise.allSettled(effects.map(a => a.finished)).then(stop);
  } catch {
    // Older WebViews may lack animation support for individual SVG layers.
    stop();
  }
  return stop;
}

export function snuggle(svg) {
  const right = svg.classList.toggle('nap-right');
  return react(svg, play => {
    const poses = [0, -6, 25, 51, 46].map(a => 'rotate(' + (right ? a : 46-a) + 'deg)');
    play('.nap-turn', {transform: poses}, 810);
    play('.nap-hug', {transform:['none', 'translateY(-4px)', 'translateY(-2px)', 'none']}, 860);
    play('.nap-dreams', {opacity:[0, 0, 1]}, 850);
  });
}

export function fallAsleep(svg) {
  return react(svg, play => {
    play('.nap-turn', {transform:['rotate(23deg) translateY(-5px)', 'rotate(27deg) translateY(-8px)', 'rotate(-4deg)', 'none']}, 1150);
    play('.nap-mouth', {transform:['none', 'scale(1.7,2.4)', 'scale(1.25,1.4)', 'none']}, 980);
    play('.nap-hug', {transform:['translateY(4px)', 'translateY(4px)', 'translateY(-3px)', 'none']}, 1120);
    play('.nap-dreams', {opacity:[0, 0, 1]}, 1220);
  });
}

export function wakeUp(svg) {
  return react(svg, play => {
    play(null, {
      transformOrigin: ['50% 85%', '50% 85%'],
      transform: [
        'rotate(-9deg) scale(1.08,.82)', 'rotate(4deg) scale(.93,1.07)',
        'scale(1.06,.9)', 'translateY(-12%) rotate(-5deg)', 'scale(1.08,.92)', 'none',
      ]
    }, 860);
  });
}
