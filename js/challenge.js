// Dashboard effects reuse the reward screen's palette, lights and resistance bands.
import { sprites, starOf } from './fx-engine.js';
import { TIER_COLORS, RAINBOW } from './reward-screen.js';
import { raysCanvas, coreCanvas, flareCanvas } from './fx-canvas.js';

const BLOOM = 0.4;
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
const cards = new Map();
let wakeCards;
const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const card = cards.get(target);
    if (card) card.visible = isIntersecting;
    if (card && isIntersecting) wakeCards();
  }
});
export function resetCards(wake) {
  wakeCards = wake;
  observer.disconnect();
  cards.clear();
}
export function addCard(button, category, rank) {
  const el = document.createElement('canvas');
  el.width = 352;
  el.height = 224;
  el.setAttribute('aria-hidden', 'true');
  const ctx = el.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);
  button.prepend(el);
  cards.set(el, { ctx, category, j: rank - 1, age: 5, visible: false });
  observer.observe(el);
  paint(ctx, category, rank - 1, 0, 5);
}
export function celebrateCard(button) {
  const card = cards.get(button?.querySelector('canvas'));
  if (card && !reduce.matches) card.age = 0;
}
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
  const earned = art.parentElement.classList.contains('earned');
  return { ctx, stamp: stamper(ctx), tier, earned, start };
}
export function lightChests(sheet) {
  const start = performance.now() / 1000;
  chestLights = Array.from(sheet.querySelectorAll('.daily-art'), art => chestLight(art, Number(art.dataset.tier), start)).filter(Boolean);
  wakeCards();
  sheet.addEventListener('close', () => { if (!sheet.open) chestLights = []; }, { once: true });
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
export function drawCards(ms) {
  if (reduce.matches || document.hidden) return false;
  if (ms - last < 33) return true;
  const dt = Math.min(0.08, (ms - last) / 1000);
  last = ms;
  if (chestLights.length) {
    for (const chest of chestLights) paintChest(chest, ms / 1000);
    return true;
  }
  let running = false;
  for (const card of cards.values()) {
    if (!card.visible) continue;
    running = true;
    card.age += dt;
    paint(card.ctx, card.category, card.j, ms / 1000, card.age);
  }
  return running;
}
reduce.addEventListener('change', () => {
  wakeCards?.();
  for (const card of cards.values()) {
    card.age = 5;
    paint(card.ctx, card.category, card.j, 0, 5);
  }
});

// Category selects the base colour. Completion order sets the intensity.
function paint(c, category, j, t, age) {
  const { sin, cos, PI } = Math,
    T = PI * 2,
    r = j + 1,
    q = r / 4,
    u = t * 1.35 + j * 1.36,
    cl = (v) => Math.max(0, Math.min(1, v));
  const [ink, mid, hi, soft] = [
    ['#fa8944', '#ffaf70', '#fff7cc', '#ffdea0'],
    ['#eaa81b', '#ffcf42', '#fffcec', '#fff69b'],
    ['#13c299', '#52dfac', '#f6fff1', '#9dfff3'],
    ['#9570ed', '#bd9afb', '#fffce4', '#ffaee3'],
  ][category];
  c.clearRect(0, 0, 176, 112);
  c.save();
  c.lineCap = 'round';
  function stroke(color, w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function fill(color) {
    c.fillStyle = color;
    c.fill();
  }
  const X = 128,
    Y = 77,
    S = sprites(),
    [gold, pink] = TIER_COLORS[j];
  const pulse = (0.5 + 0.5 * sin(u * 1.35)) ** 2;
  const stamp = stamper(c);
  function flower(scale, alpha) {
    c.save();
    c.translate(X, Y);
    c.scale(scale, scale);
    for (let k = r + 1; k >= 0; k--) {
      const rad = (23 + k * (9 + q * 2)) * (1 + 0.11 * sin(u * 1.5 - k * 0.75));
      c.beginPath();
      for (let n = 0; n <= 160; n++) {
        let a = (n * T) / 160,
          R = rad * (1 + (0.09 + 0.06 * q) * cos((6 + r) * a + u * (k % 2 ? 1 : -1) * 2 + k));
        c.lineTo(R * cos(a), R * sin(a));
      }
      c.globalAlpha = alpha;
      c.closePath();
      fill([hi, soft, mid, ink, soft, mid][k]);
      stroke('#ffffffcc', 1.25);
    }
    c.restore();
  }
  function rays(strength) {
    const L = light(j);
    stamp(L.a, X, Y, 225, 225, t * 0.35, strength);
    stamp(L.b, X, Y, 200, 200, -t * 0.47, strength * 0.84);
    stamp(L.core, X, Y, 66, 66, 0, strength * 0.84);
  }
  function glitter(n) {
    for (let k = 0; k < n; k++) {
      const f = (t * 0.36 + 0.618 * k) % 1,
        x = 43 + ((k * 53) % 130),
        y = 115 - f * (k % 2 ? 81 : 111);
      stamp(
        k % 2 ? S.twinkle : starOf(k % 4 ? gold : '#fff6ba'),
        x + 6 * sin(u + k),
        y,
        k % 2 ? 26 : 9,
        k % 2 ? 26 : 9,
        f * 2,
        sin(PI * f),
      );
    }
  }
  const f = age,
    charge = sin(PI * cl(f / 0.45)),
    kick = sin(PI * cl((f - 0.34) / 0.62));
  flower(0.33 + 0.57 * BLOOM + 0.05 * pulse + 0.12 * kick, BLOOM * 0.84);
  if (charge > 0.001) stamp(light(j).core, X, Y, 35 + charge * 53, 35 + charge * 53, 0, 0.62 * charge);
  if (kick > 0.001) {
    rays(0.68 * kick);
    stamp(light(j).flare, X, Y, 155 * kick, 18, 0, 0.79 * kick);
  }
  for (let k = 0; k < 2 + r; k++) {
    const v = (t * 0.28 + k * 0.618 + j * 0.3) % 1,
      x = 43 + ((k * 37 + j * 19) % 117) + sin(T * v + k) * 9,
      y = 119 - (67 + 27 * (k % 2)) * v - 14 * sin(v * PI);
    const size = (12 + q * 5) * sin(PI * v) ** 0.6;
    stamp(
      k % 2 ? S.bands[(k + j) % 6] : S.fibers[(j + k / 2) % 2],
      x,
      y,
      size * 1.17,
      size * 0.93,
      2.4 * v + k + 0.4 * sin(u + k),
      0.86 * sin(PI * v),
    );
  }
  for (let m = 0; m < (r >= 3 ? 2 : 1); m++) {
    let z = (f - 0.34 - m * 0.32) / 1.62;
    if (z <= 0 || z >= 1) continue;
    let rad = 12 + 137 * (1 - (1 - z) ** 2);
    c.save();
    c.globalAlpha = (1 - z) ** 2;
    c.beginPath();
    c.arc(X, Y, rad, 0, T);
    stroke(m ? pink : '#fff', 3.6);
    c.restore();
    for (let k = 0; k < 5 + 3 * r; k++) {
      let a = (T * (k + 0.3 * m)) / (5 + 3 * r) + 0.4 * j,
        d = 10 + (49 + ((k * 31) % 79)) * (1 - (1 - z) ** 3);
      let size = (k % 3 ? 11 : 16) * sin(PI * z) ** 0.4;
      stamp(
        k % 3 === 0 ? S.bands[(k + j + m) % 6] : k % 3 === 1 ? S.fibers[k % 2] : starOf(pink),
        X + d * cos(a),
        Y + d * sin(a) + 63 * z * z,
        size * 1.2,
        size,
        a + z * 4,
        1 - z * z,
      );
    }
  }
  glitter(2 + r);
  c.restore();
  // fade around title
  const fade = c.createRadialGradient(29, 9, 38, 29, 9, 76);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, '#0000');
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = fade;
  c.fillRect(0, 0, 176, 112);
  c.globalCompositeOperation = 'source-over';
}
