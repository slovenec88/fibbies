import { calmMs } from './calm-motion.js';
import { raysCanvas, coreCanvas } from './fx-canvas.js';
import { sprites, starOf } from './fx-engine.js';

// A single pop behind the new friend. No sound, screen shake or repeating
// timeline. The reward is already committed and Done is usable throughout.
export function calmBurst(figure, colors, rank) {
  if (!figure || document.hidden || !calmMs()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'calm-burst';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(2, 0, 0, 2, 360, 360);

  const rays = raysCanvas(colors, 11 + rank * 2, { seed: rank + 1, size: 384 });
  const glow = coreCanvas(colors[0]);
  const s = sprites();
  const gold = starOf('#ffbc21');
  const shapes = [gold, s.bands[2], s.hearts[0], s.fibers[1], starOf(colors[0]), s.bands[3], gold, s.gems[0]];
  // Fan out above and to both sides, leaving the face and name clear.
  const count = 10 + rank * 4;
  const bits = Array.from({ length: count }, (_, i) => {
    const outer = i % 2 === 0;
    const angle = -.37 + 3.88 * i / (count - 1);
    const reach = (outer ? 148 : 112) + 10 * Math.sin(i * 5);
    return {
      icon: shapes[i % shapes.length], size: outer ? 24 : 15,
      x: Math.cos(angle) * reach, y: -Math.sin(angle) * reach,
      spin: (i % 3 - 1) * 1.6, life: 670 + i * 113 % 290
    };
  });

  function stamp(image, x, y, size, rotation, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let raf, pop;
  function stop() {
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', stop);
    reduced.removeEventListener('change', stop);
    pop?.cancel();
    canvas.remove();
  }
  function draw(now) {
    const ms = Math.max(0, now - start);
    if (ms >= 960 || !canvas.isConnected) return stop();
    ctx.clearRect(-180, -180, 360, 360);
    const pulse = Math.min(1, ms / 110) * (1 - ms / 960) ** 1.6;
    const spread = 1 - (1 - Math.min(1, ms / 460)) ** 3;
    stamp(glow, 0, -8, 310, 0, .85 * pulse);
    stamp(rays, 0, -8, 140 + spread * 265, spread * .32, pulse);
    if (ms < 460) {
      ctx.beginPath();
      ctx.arc(0, -8, 30 + 106 * spread, 0, 2 * Math.PI);
      ctx.strokeStyle = colors[0];
      ctx.globalAlpha = .68 * (1 - ms / 460);
      ctx.lineWidth = 1 + 6 * (1 - spread);
      ctx.stroke();
    }
    for (const bit of bits) {
      const t = ms / bit.life;
      if (t >= 1) continue;
      const travel = 1 - (1 - t) ** 4;
      const fade = Math.min(1, (1 - t) * 2.1);
      stamp(bit.icon, bit.x * travel, bit.y * travel + 52 * t * t - 10,
        bit.size * fade, bit.spin * t, fade);
    }
    for (let i = 0; i < 7; i++) {
      const t = (ms - 80 - i * 65) / 490;
      if (t <= 0 || t >= 1) continue;
      const a = i * 2.4;
      stamp(s.twinkle, Math.cos(a) * 88, Math.sin(a) * 76 - 20, 45 * Math.sin(Math.PI * t), t * .6, 1);
    }
    raf = requestAnimationFrame(draw);
  }

  figure.before(canvas);
  document.addEventListener('visibilitychange', stop);
  reduced.addEventListener('change', stop);
  const start = performance.now();
  pop = figure.animate?.([
    { transform: 'scale(.56,.45)', easing: 'cubic-bezier(.15,.55,.24,1)' },
    { offset: .32, transform: 'translateY(-7%) scale(1.09,1.12)', easing: 'ease-in' },
    { offset: .69, transform: 'scale(1.04,.96)', easing: 'ease-out' },
    { transform: 'none' }
  ], 540);
  draw(start);
  return stop;
}
