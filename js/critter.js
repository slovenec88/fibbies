// Cute collectible "Fibbie" critters, drawn as inline SVG strings from a genome (see fibbies.js).
import { ornament } from './ornaments.js';
import { growth } from './gems.js';
import { t } from './i18n.js';
import { MAX_STAGE } from './fibbies.js';

/** Escape text for HTML. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Evolution stars. With `label`, screen readers hear "stage n of 4"; without, they skip it. */
export const stars = (n, label = true) => `<span class="stars" ${label ? `role="img" aria-label="${esc(t('stageN', { n }))}"` : 'aria-hidden="true"'}>${'<span aria-hidden="true" class="ms filled">star</span>'.repeat(n)}<i>${'<span aria-hidden="true" class="ms filled">star</span>'.repeat(MAX_STAGE - n)}</i></span>`;
// Everything is plain shapes: no images. The originals use the 'bean' body and classic face.
const INK = '#2b2233';
let uidN = 0;

// ---------- Body ----------
const SHAPE = {
  bean: { W: 68, H: 72, rect: true },
  tall: { W: 68, H: 90, rect: true },
  wide: { W: 88, H: 62, rect: true },
  round: { W: 78, H: 74, tw: 52, bw: 62, m: 0.5 },
  pear: { W: 80, H: 74, tw: 40, bw: 84, m: 0.64 },
  drop: { W: 72, H: 80, tw: 6, bw: 76, m: 0.64 },
};
const YB = 106; // body bottom

function bodyPath(s) {
  const yT = YB - s.H;
  if (s.rect) {
    const r = Math.min(s.W, s.H) / 2;
    return { d: null, rect: `x="${60 - s.W / 2}" y="${yT}" width="${s.W}" height="${s.H}" rx="${r}"`, yT };
  }
  const R = 60 + s.W / 2;
  const L = 60 - s.W / 2;
  const yM = yT + s.H * s.m;
  const d = `M60 ${yT} C${60 + s.tw / 2} ${yT} ${R} ${yT + s.H * 0.12} ${R} ${yM} C${R} ${YB - s.H * 0.02} ${60 + s.bw / 2} ${YB} 60 ${YB}`
    + ` C${60 - s.bw / 2} ${YB} ${L} ${YB - s.H * 0.02} ${L} ${yM} C${L} ${yT + s.H * 0.12} ${60 - s.tw / 2} ${yT} 60 ${yT}Z`;
  return { d, rect: null, yT };
}

// ---------- Face ----------
function eye(cx, cy, k, pupil) {
  return `<g class="blink-eye"><ellipse cx="${cx}" cy="${cy}" rx="${9 * k}" ry="${10.5 * k}" fill="#fff"/>
    <circle cx="${cx + k}" cy="${cy + 2 * k}" r="${6.4 * k}" fill="${pupil}"/>
    <circle cx="${cx + 3.5 * k}" cy="${cy - 1.5 * k}" r="${2.6 * k}" fill="#fff"/>
    <circle cx="${cx - 1.4 * k}" cy="${cy + 5 * k}" r="${1.3 * k}" fill="#fff"/></g>`;
}
const closedEye = (cx, cy) => `<path d="M${cx - 7} ${cy + 1} q7 6 14 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
const star = (x, y, r, fill) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${fill}"/>`;

function face(g, fy, W, pupil, sleeping) {
  let eyes;
  if (sleeping) {
    const positions = g.eyes === 'cyclops' ? [60] : g.eyes === 'three' ? [42,60,78] : [47,73];
    eyes = positions.map(x => closedEye(x, fy)).join('');
  } else switch (g.eyes) {
    case 'big': eyes = eye(46, fy, 1.2, pupil) + eye(74, fy, 1.2, pupil); break;
    case 'sparkle': eyes = eye(47, fy, 1, pupil) + eye(73, fy, 1, pupil) + star(51, fy - 3, 3.6, '#fff') + star(77, fy - 3, 3.6, '#fff'); break;
    case 'sleepy': eyes = closedEye(47, fy) + closedEye(73, fy); break;
    case 'wink': eyes = eye(47, fy, 1, pupil) + closedEye(73, fy); break;
    case 'cyclops': eyes = eye(60, fy - 1, 1.45, pupil); break;
    case 'three': eyes = eye(43, fy + 1, 0.72, pupil) + eye(60, fy - 4, 0.8, pupil) + eye(77, fy + 1, 0.72, pupil); break;
    default: eyes = eye(47, fy, 1, pupil) + eye(73, fy, 1, pupil);
  }
  if (g.head === 'frog' && g.eyes === 'round') {
    eyes = [39, 81].map(x => sleeping ? closedEye(x, fy - 22) : eye(x, fy - 22, 1.1, pupil)).join('')
      + `<path d="M56 ${fy}v1M64 ${fy}v1" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  const my = fy + 12;
  let mouth;
  const w = `<path d="M53.5 ${my} q3.25 4.2 6.5 0 q3.25 4.2 6.5 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (sleeping) {
    mouth = `<g class="nap-mouth"><ellipse cx="60" cy="${my}" rx="3.5" ry="3" fill="${INK}"/>
      <ellipse cx="60" cy="${my + 1.3}" rx="2.2" ry="1.2" fill="#ff98a4"/></g>`;
  } else switch (g.mouth) {
    case 'smile': mouth = `<path d="M53 ${my} q7 7 14 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; break;
    case 'open': mouth = `<path d="M53.5 ${my} q6.5 11 13 0 z" fill="${INK}"/><ellipse cx="60" cy="${my + 4.6}" rx="3.4" ry="2" fill="#ff8fab"/>`; break;
    case 'tongue': mouth = `${w}<path d="M57.5 ${my + 2.2} q2.5 6 5 0 z" fill="#ff6f91"/>`; break;
    case 'fang': mouth = `${w}<path d="M56 ${my + 1.4} l1.6 3.6 l1.6 -3.2 z" fill="#fff" stroke="${INK}" stroke-width=".6"/>`; break;
    case 'cat': mouth = `<path d="M51 ${my - 1} q4.5 5 9 0 q4.5 5 9 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; break;
    default: mouth = w;
  }
  const cx = Math.min(25, W / 2 - 9);
  const cy = fy + (sleeping ? 9 : 13);
  const cheeks = g.cheeks === false ? '' : `<ellipse cx="${60 - cx}" cy="${cy}" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".75"/>
    <ellipse cx="${60 + cx}" cy="${cy}" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".75"/>`;
  const glasses = g.acc === 'glasses' && !['cyclops', 'three'].includes(g.eyes)
    ? `<circle cx="47" cy="${fy}" r="12" fill="#fff" fill-opacity=".15" stroke="${INK}" stroke-width="2.6"/><circle cx="73" cy="${fy}" r="12" fill="#fff" fill-opacity=".15" stroke="${INK}" stroke-width="2.6"/><path d="M59 ${fy - 1} q1 -2 2 0" stroke="${INK}" stroke-width="2.6" fill="none"/>`
    : '';
  return `${eyes}${cheeks}${mouth}${glasses}`;
}

// ---------- Classic accessories (drawn for a 68-wide body; scaled for other widths) ----------
function accessory(acc, top) {
  switch (acc) {
    case 'headband':
      return `<rect x="27" y="${top + 8}" width="66" height="9" rx="4.5" fill="#ff5d73"/>
        <path d="M92 ${top + 12} l12 -6 l-2 10 z M92 ${top + 13} l13 4 l-8 7 z" fill="#ff5d73"/>`;
    case 'ears':
      return `<circle cx="37" cy="${top + 4}" r="11" fill="oklch(0.72 0.13 25)"/><circle cx="83" cy="${top + 4}" r="11" fill="oklch(0.72 0.13 25)"/>
        <circle cx="37" cy="${top + 5}" r="6" fill="#ffb3c6"/><circle cx="83" cy="${top + 5}" r="6" fill="#ffb3c6"/>`;
    case 'bow':
      return `<g transform="translate(80 ${top + 4}) rotate(18)"><path d="M0 0 L-15 -9 L-15 9 Z M0 0 L15 -9 L15 9 Z" fill="#ff4f8b"/><circle r="4.5" fill="#ff7aa8"/></g>`;
    case 'flowers':
      return [26, 41, 60, 79, 94].map((x, i) => `<circle cx="${x}" cy="${top + 6 - (i === 2 ? 4 : i % 2 ? 2 : 0)}" r="6.5" fill="${['#ff8fab', '#ffd166', '#c77dff', '#ffd166', '#ff8fab'][i]}"/><circle cx="${x}" cy="${top + 6 - (i === 2 ? 4 : i % 2 ? 2 : 0)}" r="2.2" fill="#fff"/>`).join('');
    case 'leaf':
      return `<path d="M60 ${top + 2} q-2 -16 14 -20 q2 16 -14 20 z" fill="#52b788"/><path d="M60 ${top + 2} q5 -8 12 -16" stroke="#2d6a4f" stroke-width="1.5" fill="none"/>`;
    case 'nightcap':
      return `<path d="M30 ${top + 12} Q46 ${top - 26} 96 ${top - 10} Q86 ${top + 2} 90 ${top + 12} Z" fill="#5a4fcf"/>
        <rect x="28" y="${top + 8}" width="64" height="8" rx="4" fill="#fff"/><circle cx="98" cy="${top - 10}" r="6" fill="#fff"/>`;
    case 'crown':
      return `<path d="M36 ${top + 8} L36 ${top - 10} L48 ${top} L60 ${top - 16} L72 ${top} L84 ${top - 10} L84 ${top + 8} Z" fill="#ffd60a" stroke="#f4a100" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="60" cy="${top - 1}" r="3" fill="#ff4f8b"/><circle cx="45" cy="${top + 3}" r="2.2" fill="#4cc9f0"/><circle cx="75" cy="${top + 3}" r="2.2" fill="#4cc9f0"/>`;
    case 'tall':
      return `<rect x="27" y="${top + 10}" width="66" height="7" rx="3.5" fill="#ffd166"/>`;
    case 'santa': // red hat flopping to the side, white fur trim and pompom
      return `<path d="M30 ${top + 12} C30 ${top - 26} 84 ${top - 36} 104 ${top + 6} L96 ${top + 9} C90 ${top - 8} 84 ${top - 6} 88 ${top + 12} Z" fill="#e63946"/>
        <path d="M42 ${top - 6} Q60 ${top - 24} 84 ${top - 18}" stroke="#ff6b78" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
        <rect x="25" y="${top + 5}" width="70" height="13" rx="6.5" fill="#fff"/><circle cx="102" cy="${top + 10}" r="8" fill="#fff"/>`;
    case 'elfhat': // tall red elf hat with a green band and a little gold bell
      return `<path d="M33 ${top + 10} Q52 ${top - 10} 64 ${top - 38} Q74 ${top - 8} 88 ${top + 10} Z" fill="#e63946"/>
        <path d="M64 ${top - 38} q10 -2 14 6" stroke="#e63946" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="79" cy="${top - 30}" r="5" fill="#ffd166" stroke="#e0a100" stroke-width="1.5"/>
        <path d="M30 ${top + 9} l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 l6 -5 l6 5 v6 h-66 z" fill="#2a9d55"/>`;
    default:
      return '';
  }
}

/** Christmas details drawn over the face: Santa's beard, a rosy nose, a snowman's carrot and buttons. */
function festive(acc, fy) {
  const my = fy + 12;
  if (acc === 'santa') {
    const fluff = [[34, 4, 8], [44, 9, 9], [55, 12, 9.5], [65, 12, 9.5], [76, 9, 9], [86, 4, 8], [49, 18, 8], [60, 20, 8.5], [71, 18, 8]];
    return fluff.map(([x, dy, r]) => `<circle cx="${x}" cy="${my + dy}" r="${r}" fill="#fff"/>`).join('')
      + `<ellipse cx="53" cy="${my - 1.5}" rx="8" ry="4.5" fill="#fff" transform="rotate(-12 53 ${my - 1.5})"/><ellipse cx="67" cy="${my - 1.5}" rx="8" ry="4.5" fill="#fff" transform="rotate(12 67 ${my - 1.5})"/>`
      + `<path d="M57 ${my + 3} q3 3 6 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  }
  if (acc === 'rosynose') return `<circle cx="60" cy="${fy + 7}" r="5" fill="#ff5d73"/><circle cx="58.3" cy="${fy + 5.4}" r="1.6" fill="#fff" opacity=".8"/>`;
  if (acc === 'snowman') {
    return `<path d="M59 ${fy + 3.5} L76 ${fy + 7.5} L59 ${fy + 10} Z" fill="#ff8c1a" stroke="#e06a00" stroke-width="1" stroke-linejoin="round"/>`
      + [94, 102].map((y) => `<circle cx="60" cy="${y}" r="2.6" fill="${INK}"/>`).join('');
  }
  return '';
}
function lowerAccessory(acc) {
  if (acc === 'bolt') return `<path d="M63 82 L54 96 L61 96 L57 108 L69 92 L62 92 L66 82 Z" fill="#ffd60a" stroke="#f4a100" stroke-width="1.5" stroke-linejoin="round"/>`;
  if (acc === 'medal') return `<path d="M52 80 L60 94 L68 80" stroke="#4361ee" stroke-width="5" fill="none"/><circle cx="60" cy="98" r="8" fill="#ffd166" stroke="#f4a100" stroke-width="2"/><path d="M60 93.5 l1.5 3 3.2 .4 -2.4 2.2 .6 3.2 -2.9 -1.6 -2.9 1.6 .6 -3.2 -2.4 -2.2 3.2 -.4z" fill="#fff"/>`;
  return '';
}

// ---------- Head features (behind the body) ----------
function headBehind(g, W, yT, body, dark) {
  const ex = W * 0.3;
  switch (g.head) {
    case 'shell':
      return `<ellipse cx="60" cy="72" rx="${W / 2 + 11}" ry="34" fill="#22755f" stroke="#ffcd71" stroke-width="4"/>
        <path d="M11 70L31 57M109 70L89 57M15 87L37 78M105 87L83 78" stroke="#87c27a" stroke-width="3"/>`;
    case 'fin':
      return `<path d="M43 ${yT + 8}q6 -25 35 -30q-11 13 0 34Z" fill="${dark}"/>
        <path d="M30 80Q-1 48 2 63L9 81L1 97Q9 103 34 91Z" fill="${dark}"/>`;
    case 'octopus':
      return [-1, 1].map(side => `<g transform="translate(60 0) scale(${side} 1)">
        <path d="M22 80Q61 110 57 81M22 93Q52 127 54 103M16 95Q30 122 39 111" stroke="${dark}" stroke-width="10" stroke-linecap="round" fill="none"/>
        <path d="M39 92l8 3M41 109l6 1" stroke="#ffc7ec" stroke-dasharray="1 6" stroke-width="3" stroke-linecap="round"/></g>`).join('');
    case 'coral':
      return [-1, 1].map(side => `<g transform="translate(60 ${yT}) scale(${side} 1)">
        <path d="M11 13Q26 -1 23 -21M23 -5Q40 -4 39 -16M23 -11Q11 -12 12 -23" stroke="#f36479" stroke-width="7" stroke-linecap="round" fill="none"/>
        <circle cx="23" cy="-21" r="4" fill="#ffca81"/><circle cx="39" cy="-16" r="4" fill="#ffe1a6"/></g>`).join('');
    case 'lantern':
      return `<g transform="translate(60 ${yT})"><path d="M0 4Q6 -39 31 -15" fill="none" stroke="${dark}" stroke-width="4"/>
        <circle cx="31" cy="-15" r="15" fill="#fcda7855"/><circle cx="31" cy="-15" r="9" fill="#ffda5a"/>
        <circle cx="28" cy="-18" r="3" fill="#fff"/></g>`;
    case 'monkey':
      return `<path d="M83 100C137 110 127 55 107 69Q96 84 111 82" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>`
        + [60 - ex - 12, 60 + ex + 12].map(x => `<circle cx="${x}" cy="${yT + 13}" r="16" fill="${dark}"/><circle cx="${x}" cy="${yT + 13}" r="10" fill="#ffd7ae"/>`).join('');
    case 'frog':
      return [39, 81].map(x => `<circle cx="${x}" cy="${yT + 6}" r="17" fill="${body}"/>`).join('');
    case 'tiger':
      return [32, 88].map(x => `<circle cx="${x}" cy="${yT + 5}" r="14" fill="#573127"/><circle cx="${x}" cy="${yT + 5}" r="9" fill="#ffbb82"/>`).join('');
    case 'plumes':
      return ['#35baa8','#ffd354','#ed5b5f'].map((c, i) => `<ellipse cx="60" cy="${yT - 7}" rx="7" ry="19" fill="${c}" transform="rotate(${i * 34 - 46} 60 ${yT + 6})"/>`).join('');
    case 'chameleon':
      return `<path d="M81 93C132 135 137 57 104 73Q90 90 111 90" fill="none" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>
        <path d="M34 ${yT + 12}l4 -19 11 5 10 -16 11 15 13 -7 4 25Z" fill="#f69776"/>`;
    case 'pointy':
      return [-1, 1].map((s) => `<path d="M${60 + s * (ex - 11)} ${yT + 10} L${60 + s * (ex + 5)} ${yT - 15} L${60 + s * (ex + 12)} ${yT + 12}Z" fill="${body}" stroke="${dark}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M${60 + s * (ex - 4)} ${yT + 6} L${60 + s * (ex + 5)} ${yT - 8} L${60 + s * (ex + 8)} ${yT + 7}Z" fill="#ffb3c6"/>`).join('');
    case 'bunny':
      return [-1, 1].map((s) => `<g transform="rotate(${s * 12} ${60 + s * 13} ${yT + 4})"><ellipse cx="${60 + s * 13}" cy="${yT - 12}" rx="7.5" ry="19" fill="${body}"/><ellipse cx="${60 + s * 13}" cy="${yT - 11}" rx="3.4" ry="13" fill="#ffb3c6"/></g>`).join('');
    case 'antenna':
    case 'antenna2': {
      const xs = g.head === 'antenna' ? [0] : [-12, 12];
      return xs.map((x) => `<path d="M${60 + x} ${yT + 4} q${x ? x * 0.4 : 2} -12 ${x ? x * 0.6 : 7} -20" stroke="${dark}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="${60 + x + (x ? x * 0.6 : 7)}" cy="${yT - 16}" r="5" fill="oklch(0.8 0.16 ${g.hue2})"/><circle cx="${60 + x + (x ? x * 0.6 : 7) - 1.5}" cy="${yT - 17.5}" r="1.6" fill="#fff"/>`).join('');
    }
    case 'horns':
      return [-1, 1].map((s) => `<path d="M${60 + s * (ex - 6)} ${yT + 8} q${s * 2} -16 ${s * 12} -18 q${s * -6} 8 ${s * -2} 20Z" fill="#fff3d6" stroke="#d9b98a" stroke-width="1.5" stroke-linejoin="round"/>`).join('');
    case 'antlers': // reindeer: a branching beam on each side
      return [-1, 1].map((s) => `<path d="M${60 + s * 14} ${yT + 6} Q${60 + s * 18} ${yT - 12} ${60 + s * 30} ${yT - 24}
        M${60 + s * 18} ${yT - 8} L${60 + s * 8} ${yT - 20} M${60 + s * 23} ${yT - 16} L${60 + s * 20} ${yT - 30} M${60 + s * 26} ${yT - 21} L${60 + s * 38} ${yT - 22}"
        stroke="#8d5a3b" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    default:
      return '';
  }
}
function headFront(g, yT) {
  switch (g.head) {
    case 'tiger':
      return `<g transform="translate(60 ${yT})" fill="#573127"><path d="M-5 0L0 16L5 0ZM-18 3L-9 13L-11 1ZM18 3L9 13L11 1Z"/></g>`;
    case 'ears':
      return [-1, 1].map((s) => `<circle cx="${60 + s * 23}" cy="${yT + 4}" r="10" fill="oklch(0.72 0.13 ${g.hue})"/><circle cx="${60 + s * 23}" cy="${yT + 5}" r="5.4" fill="#ffb3c6"/>`).join('');
    case 'sprout':
      return accessory('leaf', yT);
    case 'tuft':
      return `<path d="M53 ${yT + 3} q-3 -10 5 -11 M60 ${yT + 1} q-1 -13 8 -13 M67 ${yT + 3} q2 -9 9 -8" stroke="oklch(0.66 0.15 ${g.hue})" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    default:
      return '';
  }
}

// ---------- Patterns (clipped to the body) ----------
function pattern(g, s, yT, fy) {
  const L = 60 - s.W / 2;
  const R = 60 + s.W / 2;
  const light = `oklch(0.93 0.07 ${g.hue2})`;
  const mid = `oklch(0.74 0.14 ${g.hue2})`;
  switch (g.pattern) {
    case 'spots':
      return [[L + 9, yT + s.H * 0.72, 6], [R - 11, yT + s.H * 0.28, 5], [R - 7, yT + s.H * 0.8, 7], [L + 6, yT + s.H * 0.3, 4], [L + 18, yT + 6, 3.5]]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${light}" opacity=".85"/>`).join('');
    case 'stripes':
      return [0, 9, 18].map((d) => `<rect x="${L}" y="${yT + 3 + d}" width="${s.W}" height="4.5" fill="oklch(0.66 0.15 ${g.hue})" opacity=".45"/>`).join('');
    case 'belly':
      return `<ellipse cx="60" cy="${YB - s.H * 0.24}" rx="${s.W * 0.33}" ry="${s.H * 0.24}" fill="${light}"/>`;
    case 'freckles':
      return [[38, 0], [42, 3], [35, 4], [82, 0], [78, 3], [85, 4]].map(([x, y]) => `<circle cx="${x}" cy="${fy + 19 + y}" r="1.3" fill="oklch(0.6 0.12 ${g.hue})"/>`).join('');
    case 'heart':
      return `<path d="M60 ${YB - 7} l-7 -7 a4 4 0 0 1 7 -5 a4 4 0 0 1 7 5 z" fill="${mid}"/>`;
    case 'patch':
      return `<circle cx="73" cy="${fy}" r="14" fill="${mid}" opacity=".6"/>`;
    default:
      return '';
  }
}

// ---------- Wings and aura ----------
function wings(kind, W, yT, H, hue2) {
  const y = yT + H * 0.62;
  const x = W / 2 + 2;
  if (kind === 'fairy') {
    return [-1, 1].map((sd) => `<g transform="rotate(${sd * -28} ${60 + sd * x} ${y})"><ellipse cx="${60 + sd * (x + 10)}" cy="${y - 8}" rx="17" ry="10" fill="oklch(0.9 0.08 ${hue2})" fill-opacity=".75" stroke="oklch(0.75 0.12 ${hue2})" stroke-width="1.5"/>
      <ellipse cx="${60 + sd * (x + 6)}" cy="${y + 8}" rx="11" ry="6.5" fill="oklch(0.9 0.08 ${hue2})" fill-opacity=".75" stroke="oklch(0.75 0.12 ${hue2})" stroke-width="1.5"/></g>`).join('');
  }
  if (kind === 'bat') {
    return [-1, 1].map((sd) => `<path d="M${60 + sd * (x - 6)} ${y - 6} L${60 + sd * (x + 22)} ${y - 18} L${60 + sd * (x + 18)} ${y - 4} L${60 + sd * (x + 24)} ${y + 2} L${60 + sd * (x + 12)} ${y + 2} L${60 + sd * (x + 12)} ${y + 10} L${60 + sd * (x - 4)} ${y + 6}Z" fill="oklch(0.45 0.1 ${hue2})" stroke-linejoin="round"/>`).join('');
  }
  return [-1, 1].map((sd) => `<ellipse cx="${60 + sd * (x + 2)}" cy="${y}" rx="14" ry="9" fill="#fff" stroke="#c9d6ff" stroke-width="2" transform="rotate(${sd * 25} ${60 + sd * (x + 2)} ${y})"/>`).join('');
}

// A curled leaf and a tiny star pillow. Keep the whole sleeping pose in
// the drawing itself so it works in static Album portraits as well.
const nest = `<ellipse cx="60" cy="112" rx="46" ry="6" fill="#173330" opacity=".16"/>
  <path d="M6 80Q34 95 59 94T115 78C110 111 88 115 59 115Q16 116 6 80Z" fill="#238b72"/>
  <path d="M6 80Q38 70 66 86Q93 73 115 78Q67 130 6 80Z" fill="#85dfaf"/>
  <path d="M6 80Q64 107 115 78Q64 121 6 80Z" fill="#c5f8c3"/>`;
const tuck = `<path d="M16 98Q45 109 98 101Q92 116 59 115Q31 114 16 98Z" fill="#53bf92"/>
  <path d="M30 105Q44 111 58 110" stroke="#9ce6b8" stroke-width="2.8" stroke-linecap="round" fill="none"/>`;
const dreams = `<g class="nap-dreams" fill="none" stroke="#40345f" stroke-linejoin="round" stroke-linecap="round">
  <g class="nap-z"><path d="M96 24l8 -2 -6 11 8 -2" stroke-width="6.5"/><path d="M96 24l8 -2 -6 11 8 -2" stroke="#fff9dc" stroke-width="3.4"/></g>
  <g class="nap-z"><path d="M107 0l13 2 -15 12 13 2" stroke-width="8"/><path d="M107 0l13 2 -15 12 13 2" stroke="white" stroke-width="4.4"/></g>
  </g>`;
function hug(g, width, fy, body, dark) {
  const pillow = ['medal', 'bolt'].includes(g.acc) ? '' : `
    <path d="M-5 -7Q0 -20 5 -7Q22 -7 12 3L10 5Q15 20 0 12Q-15 20 -10 5Q-23 -7 -5 -7Z" fill="#ffc056"/>
    <path d="M-5 -7Q0 -20 5 -7Q22 -7 12 2L8 4Q13 17 0 9Q-14 17 -8 4Q-23 -7 -5 -7Z" fill="#ffe584"/>
    <path d="M-4 -5L-1 -9M-9 -4l-2 1" stroke="#fffad5" stroke-width="2.5" stroke-linecap="round"/>`;
  const arms = [-1,1].map(side => `<g transform="scale(${side} 1)">
    <path d="M${width / 2 - 3} -12Q${width / 2 + 5} 5 13 3" fill="none" stroke="${dark}" stroke-linecap="round" stroke-width="9"/>
    <circle cx="13" cy="3" r="6.5" fill="${body}"/>
    ${g.acc === 'wristbands' ? '<path d="M21 -2v9" stroke="#4cc9f0" stroke-width="3"/>' : ''}
    </g>`).join('');
  return `<g class="nap-hug"><g transform="translate(60 ${fy + 29})">${pillow}${arms}</g></g>`;
}

// A few originals have their own colours (a snowman is white).
export function bodyColor(f) {
  return f.genome.body || `oklch(0.84 ${f.stage >= 4 ? 0.16 : 0.13} ${f.genome.hue})`;
}

/**
 * SVG string for a Fibbie (from fibbie() in fibbies.js).
 * opts.locked draws a "?" placeholder; opts.className adds classes (e.g. 'sil' for a silhouette).
 * opts.sleeping tucks the same form into a leaf, including on static portraits.
 */
export function critterSVG(f, { locked = false, className = '', sleeping = false } = {}) {
  if (locked || !f) {
    return `<svg viewBox="-10 -14 140 140" class="critter ${className}" aria-hidden="true">
      <ellipse cx="60" cy="112" rx="30" ry="5" fill="#000" opacity=".1"/>
      <rect x="26" y="34" width="68" height="72" rx="34" fill="var(--surface-container-highest)"/>
      <text x="60" y="80" text-anchor="middle" font-size="30" font-weight="800" fill="var(--outline)" font-family="Atkinson Hyperlegible Next, sans-serif">?</text></svg>`;
  }
  const g = f.genome;
  const s = SHAPE[g.shape] || SHAPE.bean;
  const { d, rect, yT } = bodyPath(s);
  const W = s.W;
  const body = bodyColor(f);
  const dark = g.dark || `oklch(0.66 0.15 ${g.hue})`;
  const pupil = f.glow >= 2 && !f.classic ? `oklch(0.42 0.16 ${g.hue2})` : INK;
  const fy = yT + s.H * (g.shape === 'drop' || g.shape === 'pear' ? 0.5 : 0.42);
  const id = `fb${uidN++}`;
  const shapeEl = (attrs) => (rect ? `<rect ${rect} ${attrs}/>` : `<path d="${d}" ${attrs}/>`);

  // Arms: shoulder -> hand, hands are body-coloured balls.
  const sy = yT + Math.min(30, s.H * 0.42);
  const hx = W / 2 + 8;
  const hands = {
    up: [[-hx, yT + 2, -(W / 2 + 4), yT + 14], [hx, yT + 2, W / 2 + 4, yT + 14]],
    wave: [[-hx, yT + 2, -(W / 2 + 4), yT + 14], [W / 2 + 14, yT + s.H * 0.66, W / 2 + 12, yT + s.H * 0.46]],
    out: [[-(W / 2 + 18), yT + s.H * 0.36, -(W / 2 + 10), sy + 6], [W / 2 + 18, yT + s.H * 0.36, W / 2 + 10, sy + 6]],
  }[g.arms || 'up'] || [];
  const arms = sleeping ? '' : hands.map(([x, y, cx, cy], i) => {
    const sx = 60 + (i ? 1 : -1) * (W / 2 - 8);
    return `<path d="M${sx} ${sy} Q${60 + cx} ${cy} ${60 + x} ${y}" stroke="${dark}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="${60 + x}" cy="${y}" r="6.5" fill="${body}"/>`
      + (g.acc === 'wristbands' ? `<circle cx="${60 + x + (i ? 1 : -1)}" cy="${y + 4}" r="7" fill="#fff" fill-opacity="0" stroke="#4cc9f0" stroke-width="3"/>` : '');
  }).join('');

  const scaleX = W / 68;
  const topAcc = ['headband', 'ears', 'bow', 'flowers', 'leaf', 'nightcap', 'crown', 'tall', 'santa', 'elfhat'].includes(g.acc)
    ? `<g transform="translate(60 0) scale(${scaleX} 1) translate(-60 0)">${accessory(g.acc, yT)}</g>` : '';
  const scarf = g.acc === 'scarf'
    ? `<rect x="${60 - W / 2}" y="${fy + 20}" width="${W}" height="8" fill="oklch(0.65 0.18 ${g.hue2})"/><rect x="${60 + W * 0.18}" y="${fy + 24}" width="9" height="16" rx="3" fill="oklch(0.6 0.18 ${g.hue2})"/>`
    : g.acc === 'snowman' // red-and-white striped scarf
      ? `<rect x="${60 - W / 2}" y="${fy + 17}" width="${W}" height="9" fill="#e63946"/>${Array.from({ length: Math.ceil(W / 8) }, (_, i) => `<rect x="${60 - W / 2 + 3 + i * 8}" y="${fy + 17}" width="3" height="9" fill="#fff"/>`).join('')}<rect x="${60 + W * 0.16}" y="${fy + 22}" width="10" height="17" rx="3" fill="#e63946"/><rect x="${60 + W * 0.16}" y="${fy + 29}" width="10" height="3" fill="#fff"/>`
      : '';

  const wingKind = g.wing || (g.acc === 'wings' ? 'wings' : null);
  // Illustrated forms need space for their own headwear, wings and glints.
  const art = g.crystal ? growth(g.crystal, f.stage, sleeping) : g.ornament && ornament(g.ornament, f.stage, sleeping);
  const aura = g.aura || (!art && f.glow >= 3)
    ? `<defs><radialGradient id="${id}g"><stop offset="0" stop-color="${g.aura ? `oklch(0.95 0.08 ${g.hue2})` : '#fff3b0'}" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>
       <circle cx="60" cy="66" r="60" fill="url(#${id}g)"/>` : '';
  const halo = g.aura ? `<ellipse cx="60" cy="${yT - 12}" rx="20" ry="5" fill="none" stroke="#ffd60a" stroke-width="3.5"/>` : '';
  const sparkles = !art && f.glow >= 1
    ? [[12, 20, 5], [108, 12, 4], [112, 70, 3.5]].slice(0, f.glow).map(([x, y, r]) => star(x, y, r, '#ffd60a')).join('') : '';
  const scale = art ? 1 : [1, 1, 1.04, 1.08, 1.1][f.stage] || 1;

  const figure = `<g transform="translate(60 110) scale(${scale}) translate(-60 -110)">
    ${wingKind ? wings(wingKind, W, yT, s.H, g.hue2) : ''}
    ${halo}${art?.back || ''}
    ${headBehind(g, W, yT, body, dark)}
    ${arms}
    <ellipse cx="${60 - Math.min(14, W * 0.2)}" cy="106" rx="10" ry="6" fill="${dark}"/><ellipse cx="${60 + Math.min(14, W * 0.2)}" cy="106" rx="10" ry="6" fill="${dark}"/>
    ${shapeEl(`fill="${body}"`)}
    <clipPath id="${id}c">${shapeEl('')}</clipPath>
    <g clip-path="url(#${id}c)">${pattern(g, s, yT, fy)}${scarf}</g>
    <ellipse cx="60" cy="${yT + s.H * 0.62}" rx="${W * 0.32}" ry="${s.H * 0.24}" fill="#fff" opacity=".28"/>
    <path d="M${60 - W * 0.32} ${yT + 12} q6 -5 13 -3 M${60 - W * 0.35} ${yT + 22} q4 -3 8 -2" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${face(g, fy, W, pupil, sleeping)}
    ${festive(g.acc, fy)}
    ${headFront(g, yT)}
    ${topAcc}${art?.front || ''}
    ${lowerAccessory(g.acc)}
    ${sleeping ? hug(g, W, fy, body, dark) : ''}
    </g>`;
  if (sleeping) return `<svg viewBox="-10 -14 140 140" class="critter sleeping ${className}" aria-hidden="true">
    ${aura}<g transform="translate(0 3)">${nest}</g>
    <g class="nap-turn"><g class="nap-breathe">
      <g transform="translate(60 72) rotate(-23) scale(.94 .9) translate(-60 -70)">${figure}</g>
    </g></g>
    <g transform="translate(0 3)">${tuck}</g>${dreams}
  </svg>`;
  return `<svg viewBox="-10 -14 140 140" class="critter ${className}" aria-hidden="true">
    ${aura}
    <ellipse cx="60" cy="112" rx="${W * 0.45}" ry="5" fill="#000" opacity=".1"/>
    ${figure}
    ${sparkles}
  </svg>`;
}

/** Chest SVG. tier 0..3 */
const CHEST = [
  { body: '#c98a4b', dark: '#7a4b22', band: '#f2c14e' },
  { body: '#5aa9e6', dark: '#24588a', band: '#e8f1fb' },
  { body: '#9b6bf2', dark: '#4b2a9a', band: '#ffd166' },
  { body: '#ffcf3f', dark: '#b06a00', band: '#ff5fa2' },
];
export function chestSVG(tier) {
  const c = CHEST[tier];
  return `<svg viewBox="0 0 160 150" class="chest-svg" aria-hidden="true">
    <ellipse cx="80" cy="140" rx="62" ry="8" fill="#000" opacity=".25"/>
    <defs><radialGradient id="chest-glow-g"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#fffbe0" stop-opacity=".85"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs>
    <ellipse class="chest-glow" cx="80" cy="74" rx="60" ry="22" fill="url(#chest-glow-g)"/>
    <g class="chest-base">
      <rect x="20" y="70" width="120" height="66" rx="14" fill="${c.body}" stroke="${c.dark}" stroke-width="4"/>
      <rect x="38" y="70" width="13" height="66" fill="${c.band}" stroke="${c.dark}" stroke-width="2"/>
      <rect x="109" y="70" width="13" height="66" fill="${c.band}" stroke="${c.dark}" stroke-width="2"/>
      <g class="chest-face">
        <path class="cf-closed" d="M64 101 q5 -6 10 0 M86 101 q5 -6 10 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g class="cf-open"><circle cx="69" cy="100" r="5" fill="${INK}"/><circle cx="91" cy="100" r="5" fill="${INK}"/><circle cx="70.6" cy="98.3" r="1.8" fill="#fff"/><circle cx="92.6" cy="98.3" r="1.8" fill="#fff"/></g>
        <ellipse cx="60" cy="110" rx="5" ry="3" fill="#ff8fab" opacity=".8"/><ellipse cx="100" cy="110" rx="5" ry="3" fill="#ff8fab" opacity=".8"/>
        <path class="cf-mouth" d="M75 110 q5 5 10 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      </g>
      <g class="chest-cracks" stroke="#fffbe0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path class="ck1" d="M62 70 l4 10 -5 8 4 9"/>
        <path class="ck2" d="M100 70 l-3 9 5 7 -4 10 M128 84 l-8 6 4 8"/>
      </g>
    </g>
    <g class="chest-lid">
      <path d="M20 74 L20 54 Q20 26 80 26 Q140 26 140 54 L140 74 Z" fill="${c.body}" stroke="${c.dark}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M38 33 L38 74 L51 74 L51 29 Z M109 29 L109 74 L122 74 L122 33 Z" fill="${c.band}" stroke="${c.dark}" stroke-width="2"/>
      <rect x="69" y="60" width="22" height="20" rx="5" fill="${c.band}" stroke="${c.dark}" stroke-width="2.5"/>
      <path d="M80 66 l2 4 -4 0z" fill="${c.dark}"/>
    </g>
  </svg>`;
}
