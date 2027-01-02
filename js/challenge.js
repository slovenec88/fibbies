// Dashboard effects reuse the reward screen's palette, lights and resistance bands.
import { sprites, starOf } from './fx-engine.js';
import { TIER_COLORS, RAINBOW } from './reward-screen.js';
import { raysCanvas, coreCanvas, flareCanvas } from './fx-canvas.js';

const lights = [];
function light(j) {
  const [tc, tc2] = TIER_COLORS[j];
  return (lights[j] ??= {
    a: raysCanvas(j === 3 ? RAINBOW : [tc, tc, tc2], 10 + j * 4, { seed: j + 1, size: 384 }),
    b: raysCanvas(j === 3 ? [...RAINBOW].reverse() : [tc2, '#ffffff', tc], 7 + j * 2, {
      soft: 1.6,
      seed: j + 7,
      size: 384,
    }),
    core: coreCanvas(tc),
    flare: flareCanvas(j === 3 ? '#ffe680' : tc2),
  });
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function stamper(c) {
  return function stamp(img, x, y, w, h, ang = 0, alpha = 1) {
    c.save();
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.translate(x, y);
    c.rotate(ang);
    c.drawImage(img, -w / 2, -h / 2, w, h);
    c.restore();
  };
}

// Reuse the opening show's cached lights and sprites, without its burst or screen shake.
let chestLights = [];
function chestLight(art, tier, start) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(2, 2);
  art.prepend(canvas);
  const earned = !!art.closest('.earned');
  return { ctx, stamp: stamper(ctx), tier, earned, start };
}
function clearLights() { if (!this.open) chestLights = []; }
export function lightChests(sheet) {
  const start = performance.now() / 1000;
  chestLights = Array.from(sheet.querySelectorAll('.daily-art'), art => chestLight(art, Number(art.dataset.tier), start)).filter(Boolean);
  sheet.addEventListener('close', clearLights, { once: true });
}

function paintChest({ ctx, stamp, tier, earned, start }, t) {
  const { sin, cos, PI } = Math;
  const L = light(tier), S = sprites();
  const phase = t * (1.3 + .15 * tier) + tier * 1.7;
  const power = (earned ? 1 : .55) * (.8 + .2 * sin(phase));
  const y = earned ? 71 : 77;
  ctx.clearRect(0, 0, 128, 128);
  stamp(L.core, 64, y, 108, 94, 0, power * (.34 + .11 * tier));
  if (tier >= 1) stamp(L.a, 64, y, 150, 150, t * .24, power * (.18 + .12 * tier));
  if (tier >= 2) stamp(L.b, 64, y, 156, 156, -t * .32, power * .35);
  if (tier === 3) stamp(L.flare, 64, y, 128, 12, 0, power * (.5 + .45 * sin(phase)));

  // Keep the centre clear for the face. Let the strands rise from the sides of the lid.
  for (let k = 0; k < 2 + tier * 2; k++) {
    const v = (t * (.29 + .03 * (k % 3)) + k * .618 + tier * .23) % 1;
    const x = 64 + (k % 2 ? 1 : -1) * (40 + 7 * sin(v * PI * 2 + k));
    const h = 98 - v * (68 + 4 * tier);
    const alpha = sin(v * PI) * (earned ? .94 : .62);
    if (k < 2) stamp(S.twinkle, x, h, 22, 22, v, alpha);
    else if (k < 4) stamp(starOf(TIER_COLORS[tier][k % 2]), x, h, 7, 7, v * 3, alpha);
    else {
      const sprite = k < 6 ? S.fibers[k % 2] : S.bands[(k + tier) % S.bands.length];
      stamp(sprite, x, h, 13, 11, k + v * 3 + .3 * cos(phase), alpha);
    }
  }
  if (earned) treasureWave(stamp, tier, t - start);
}

// A small wave travels from wood to legendary. Particles arc out behind
// the lid, leaving the face and the top-right counter unobstructed.
function treasureWave(stamp, tier, age) {
  const { sin, PI } = Math;
  const S = sprites(), L = light(tier);
  // Match the stagger and period of lid-hop in styles.css.
  const t = (age + 4.8 - .36 * tier) % 4.8;
  const pulse = sin(PI * Math.min(1, t / 1.4)) ** 2;
  if (t < 1.4) {
    stamp(L.flare, 64, 69, 86 + 40 * pulse, 11 + tier * 4, 0, pulse * .85);
    stamp(L.core, 64, 66, 94, 72, 0, pulse * .7);
    if (tier === 3) stamp(L.a, 64, 68, 185, 185, t * .8, pulse * .65);
  }
  const count = tier === 3 ? 10 : 2 + 2 * tier;
  for (let k = 0; k < count; k++) {
    const v = (t - .25 - Math.floor(k / 2) * .16) / (1.55 + tier * .18);
    if (v <= 0 || v >= 1) continue;
    const side = k % 2 ? 1 : -1;
    const arch = 4 * v * (1 - v);
    const spread = k < 2 ? 0 : k < 4 ? 12 : k < 6 ? 6 : k < 8 ? 27 : 17;
    const x = 64 + side * (14 + 39 * (1 - (1 - v) ** 3) - spread * arch + 3 * sin(k + v * 6));
    const y = 68 - (33 + tier * 5 + spread * .65) * arch + 12 * v;
    const sprite = k < 2 ? S.twinkle : k < 4 ? starOf(TIER_COLORS[tier][k % 2])
      : k < 6 ? S.fibers[k % 2] : S.bands[(k + 1) % S.bands.length];
    const size = k < 2 ? 25 : k < 4 ? 9 : 15;
    stamp(sprite, x, y, size, size, side * (k + 3 * v), sin(PI * v) ** .65);
  }
  if (tier === 3) {
    const v = (t - .7) / 2;
    if (v > 0 && v < 1) {
      const size = 15 * sin(PI * v) ** .4;
      stamp(S.hearts[0], 64 + 4 * sin(v * 7), 9 + 49 * (1 - v) ** 3, size, size, .2 * sin(v * 9), sin(PI * v));
    }
  }
}

let last = 0;
export function drawChests(ms) {
  if (!chestLights.length || reduce.matches || document.hidden) return false;
  if (ms - last < 33) return true;
  last = ms;
  for (const chest of chestLights) paintChest(chest, ms / 1000);
  return true;
}
