import {
  g,
  p,
  l,
  e,
  times,
  grad,
  fill,
  bead,
  leaf,
  flower,
  frond,
  snowflake,
  coral,
  tone,
  noise,
  pine2,
  dot,
  blades,
} from './garden.js';
import { cluster, glint } from './gems.js';
import { LAUNCH_MS } from './camera.js';

// The pad pivots beneath the feet at (170, 62). Unlike the rigid branch and
// flower, the leaves also curl at the edges as their centre is pulled down.
export function sprout(svg, id) {
  svg.dataset.place = id;
  const cave = id === 'cave',
    moon = id === 'moon',
    sea = id === 'reef',
    ice = id === 'snow',
    gold = id === 'savanna',
    bloom = id === 'alps',
    tropical = id === 'jungle';
  const colors = {
    cave: ['38295f 9267dc 39cfe0 374092', 'fcf4ff dba9ff 9e53ea', '622da1', 'faeeff'],
    glade: ['9fcf91 4dafa6 0e5a56 0a383c', 'd0ee68 83c449 319641', '195e3a', 'e6ff85'],
    jungle: ['86d5ac 43bdad 16645c 063b38', 'aff15d 39bb64 138858', '0e6445', 'daff9d'],
    reef: ['42bace 168fbd 13547f 123460', '7ff5bb 35d19a 0b927a', '136f6b', 'bcffd2'],
    savanna: ['ffc880 e69845 9f5236 5a3038', 'fff497 ffc347 e68825', 'b95827', 'fff2a1'],
    alps: ['ffc8a7 98c5bd 446f77 263950', 'fffffb fff6dc e6b597', 'd2846a', 'fff8cd'],
    snow: ['8ac9db 66baca 376699 193957', 'ffffff e2faff a9d4f7', '6199be', 'ffffff'],
    moon: ['31335e 57559c 30316b 151b40', 'c4bfff 887aef 6a48c6', '4b389b', 'afffff'],
  };
  const [lake, face, low, vein] = colors[id].map((s, i) => (i < 2 ? s : '#' + s));
  const sun = cave ? 'd6aaff' : tone[id][7];
  const defs =
    grad('pond', lake) +
    grad('pad', face) +
    grad('sunpool', sun + 'bd ' + sun + '00', true) +
    grad('dew', 'ffffff 9ff8ed 3fbbb7 c2fff1');
  const dark = cave ? '#291544' : moon ? '#211d4d' : gold ? '#89412b' : ice ? '#305277' : sea ? '#12426e' : '#143f3c';
  const fresh = moon ? '#574ba6' : gold ? '#d0752e' : ice ? '#24696c' : sea ? '#197f94' : '#298051';
  let lakeArt = '<rect width="340" height="112" fill="url(#pond)"/>' + e(169, 22, 195, 61, fill('sunpool'));
  if (!sea)
    lakeArt +=
      p('M0 19Q35 6 76 19Q157 28 249 17Q289 7 340 14V0H0', dark + '38') +
      p('M0 31Q68 25 96 31Q246 22 340 27L340 22Q183 28 0 20', dark + '33');
  else lakeArt += p('M88 0H120L60 112H46M133 0H140L82 112H68M249 0H177L125 112H162', '#b8fff635');
  lakeArt += times(32, (i) =>
    g(
      noise(i) * 340,
      25 + noise(i + 9) * 75,
      1,
      0,
      l('M0 0h' + (3 + 17 * noise(i + 55)), i % 5 ? '#ffffff49' : dark + '49', 0.68 + (i % 3) * 0.38),
      i % 7 === 0 ? 'shine' : '',
    ),
  );
  const pad = (x, y, k) =>
    g(x, y, k, 0, e(1, 2, 24, 4, '#0c5d536b') + p('M-25 0C-23 -8 19 -8 25 0L6 0L20 3C10 6 -21 6 -25 0', '#70b565'));
  if (!cave && !sea && !ice && !gold && !moon)
    lakeArt +=
      pad(277, 47, 0.87) +
      pad(299, 56, 0.5) +
      pad(64, 51, 0.55) +
      flower(280, 41, 0.19, 8, bloom ? '#fff5cf' : '#ffb0ac', 7);
  const tufts = (x, y, r, k) =>
    g(
      x,
      y,
      k,
      r,
      leaf(0, 0, 0.64, -21, dark) + leaf(0, 0, 0.77, 5, fresh) + leaf(0, 0, 0.58, 40, dark) + leaf(0, 0, 0.41, 60, fresh),
    );
  let fringe = cave ? '' : tufts(1, 111, 12, 1.06) + tufts(346, 120, -32, 1.04);
  if (ice)
    fringe =
      p('M0 48Q26 15 74 77Q94 81 110 107L0 122M340 62Q306 36 283 70Q269 76 256 117H342', '#b6ddf7') +
      e(16, 54, 49, 10, '#ecfbff') +
      e(333, 66, 42, 13, '#fff') +
      pine2(315, 60, 0.72, dark, true) +
      pine2(296, 65, 0.4, fresh, true) +
      pine2(44, 40, 0.5, fresh, true);
  if (sea)
    fringe +=
      coral(0, 103, 0.5, 20, '#fd7a76') +
      coral(345, 108, 0.5, -18, '#ffb458') +
      times(6, (i) =>
        g(
          49 + noise(i) * 247,
          13 + noise(i + 8) * 34,
          1,
          0,
          '<circle r="' + (2 + (i % 4)) + '" fill="#ffffff1c" stroke="#ceffff99"/>',
          'bob',
        ),
      );
  if (gold)
    fringe =
      frond(13, 89, 0.63, 22) +
      frond(10, 95, 0.42, -5) +
      frond(307, 104, 0.58, 15) +
      blades(13, 110, 1, 24, dark) +
      blades(344, 120, 1.2, -26, dark);
  if (moon)
    fringe += times(6, (i) =>
      g(
        27 + noise(i) * 288,
        11 + noise(i + 2) * 57,
        0.76,
        0,
        e(0, 0, 15, 15, fill('sunpool')) + dot(0, 0, 2, '#ffffbd'),
        'glimmer',
      ),
    );
  if (tropical) fringe += flower(21, 46, 0.42, 12, '#ff7561') + flower(330, 68, 0.29, 21, '#ffaa5a');
  if (bloom) fringe += flower(34, 63, 0.37, 4, '#fff9ed', 8) + flower(310, 73, 0.24, 10, '#ff986e', 6);
  if (!sea && !ice)
    lakeArt += times(10, (i) => e(190 + Math.sin(i * 3) * 8, i * 4 + 12, 21 + noise(i) * 8, 0.95, '#fffeba58'));
  if (moon)
    fringe += g(
      49,
      67,
      0.48,
      5,
      e(0, 1, 25, 5, '#12123d66') + e(0, 0, 20, 3, '#816cdb') + flower(0, -5, 0.34, 7, '#c7caff', 6),
    );
  if (gold) fringe += blades(13, 112, 0.79, 15, '#803630') + blades(308, 133, 0.92, 18, '#924734');
  if (ice) fringe += snowflake(80, 34, 0.16, 22) + snowflake(255, 17, 0.11, 35);
  if (cave)
    fringe =
      '<path fill="#412c723b" d="M92 80L151 77L247 80L197 93L144 92Z"/>' +
      cluster(23, 87, 1.12, 12) +
      cluster(312, 94, 1.27, -15) +
      glint(27, 21, 6) +
      glint(286, 28, 5, 1.3) +
      glint(321, 60, 4, 2.1);
  const common = '<defs>' + defs + '</defs>' + lakeArt + fringe;
  const veinPath = (d, w = 1.5) => l(d, vein + 'b8', w);
  let stand = '',
    base = '';
  if (cave) {
    stand =
      p('M-80 0L-49 -12L36 -15L80 -3L61 11L13 19L-46 14Z', fill('pad')) +
      p('M-80 0L-24 5L43 4L80 -3L61 11L13 19L-46 14Z', '#9957e3') +
      p('M-24 5L13 19L43 4Z', '#d094fc') +
      p('M-80 0L-44 -9L-32 4Z', '#fff2ff') +
      p('M43 4L70 -5L80 -3Z', '#fafaff') +
      l('M-80 0L-24 5L43 4L80 -3', '#fff6ff', 1.8) +
      glint(-52, -3, 6, 0.45) +
      glint(58, 1, 5, 2);
  } else if (id === 'glade') {
    stand =
      p('M-88 2Q-85 -10 -38 -14Q38 -24 87 -4L87 2Q78 20 -30 16Q-81 17 -88 2', low) +
      p('M-89 -2C-75 -25 70 -25 88 -3Q90 2 76 5L27 3L60 11Q-16 20 -74 9Q-95 5 -89 -2', fill('pad')) +
      veinPath('M-84 -4Q-22 8 27 3M-68 9L-22 2L-46 -15M-38 14L-9 2L9 -16M1 14L8 3M24 13L16 3L60 -12M28 3L81 -3', 1.25) +
      bead(-55, -3, 0.41) +
      bead(49, -4, 0.27);
    base = e(170, 70, 97, 9, '#0e423550') + e(170, 71, 109, 3, '#ecfff53d');
  } else if (moon) {
    stand =
      e(0, 8, 79, 12, '#72ebff') +
      times(12, (i) => l('M0 8L' + (i - 5.5) * 12 + ' ' + (19 - Math.abs(i - 5.5) * 1.3), '#d0fffec9', 1.6)) +
      p('M-80 8C-67 -15 -45 -11 0 -7C42 -15 67 -12 80 8Q1 19 -80 8', fill('pad')) +
      times(9, (i) => e(-64 + i * 16, 2 + Math.sin(i * 3) * 3, 3 + (i % 3), 1.9, '#9bffff'));
    base = p('M149 116Q165 71 151 64L185 64Q178 78 191 115', '#70aece');
  } else if (bloom) {
    base = l('M70 121Q89 76 171 64', '#568c43', 8) + leaf(80, 115, 0.56, -32, '#85bb47');
    stand = times(13, (i) =>
      g(0, 2, 1, (i * 360) / 13, '<ellipse cy="-44" rx="14" ry="43" fill="' + (i % 2 ? '#ffcdad' : '#eead98') + '"/>'),
    );
    stand =
      '<g transform="scale(1 .26)">' +
      stand +
      times(13, (i) =>
        g(0, -9, 1, (i * 360) / 13 + 9, e(0, -44, 14, 43, i % 2 ? '#fff4d4' : '#fffdf4') + l('M0 -65V-18', '#ffdaa9', 2)),
      ) +
      e(0, -4, 40, 34, '#f79828') +
      e(0, -11, 39, 28, '#ffcf41') +
      times(22, (i) => dot(-29 + 58 * noise(i), -27 + noise(i + 34) * 32, 2.1, '#ffef9a')) +
      '</g>' +
      bead(-58, -4, 0.36);
  } else if (ice) {
    stand =
      p('M-118 6Q-25 15 82 0L84 6Q-8 23 -118 16', '#573f3d') +
      times(19, (i) =>
        g(
          -101 + i * 9,
          8 - Math.max(0, i - 12) * 0.72,
          1,
          -29 + noise(i) * 55,
          p('M-3 -1Q-6 10 5 21L3 -4', i % 2 ? dark : fresh),
        ),
      ) +
      p('M-106 4Q-95 -13 -64 -7Q-44 -21 -14 -8Q12 -14 30 -9Q64 -22 89 -4Q93 5 63 8Q-25 17 -106 4', fill('pad')) +
      veinPath('M-91 -4Q-79 -10 -60 -5M43 -9Q60 -13 73 -8', 3) +
      snowflake(49, -7, 0.16, -14);
  } else if (gold) {
    stand =
      times(17, (i) =>
        g(
          -71 + i * 8.6,
          Math.cos(i * 0.32) * 3 + 5,
          1,
          i % 2 ? -21 : 24,
          e(0, 0, 7, 10, i % 2 ? '#f59d23' : '#ffca44') + l('M0 -6V-14', '#fff5a9', 1.2),
        ),
      ) +
      p('M-80 4Q-10 -18 88 -6Q74 2 61 4Q19 16 -80 4', fill('pad')) +
      veinPath('M-79 4Q-19 2 91 -7', 2) +
      bead(54, -6, 0.36);
  } else {
    const line = sea
      ? 'M-95 1C-88 -10 -55 -17 -31 -10C0 -2 39 -20 56 -13Q83 -5 102 -23Q88 4 58 2C23 6 -5 27 -39 13Q-68 0 -95 1'
      : 'M-97 5Q-55 -24 -8 -11L-3 -5L-4 -11Q51 -20 97 -11Q70 -7 46 8L42 2L42 10Q-14 26 -97 5';
    stand =
      '<g class="underside" transform="translate(0 4)">' +
      p(line, low) +
      '</g>' +
      p(line, fill('pad')) +
      veinPath('M-94 4Q-58 -2 -32 2Q-6 9 44 -1L77 -9M-58 -10L-32 2L-16 14M-23 -6L-5 4L5 12M19 -10L16 3L34 10M57 -9L41 0') +
      bead(-54, -3, 0.41) +
      bead(49, -5, 0.34);
  }
  const sprinkle = times(7, (i) =>
    g(
      0,
      0,
      1,
      0,
      ice
        ? snowflake(0, 0, 0.09 + (i % 2) * 0.04, i * 8)
        : gold
          ? e(0, 0, 3, 1.6, '#ffe66a')
          : bloom
            ? e(0, 0, 3, 1.8, '#fff0cc')
            : sea
              ? '<circle r="4" fill="#eeffff4d" stroke="#afefff"/>'
              : bead(0, 0, 0.24 + (i % 3) * 0.08),
      'spray',
    ),
  );
  svg.innerHTML =
    common +
    '<g class="roots">' +
    base +
    '</g>' +
    '<path class="petiole" fill="none" stroke="' +
    (sea ? '#27ae9c' : gold ? '#edb040' : ice ? '#704934' : '#35833e') +
    '" stroke-linecap="round" stroke-width="' +
    (sea ? 8 : tropical ? 5 : 6) +
    '"/><g class="floatpad">' +
    stand +
    e(0, 1, 29, 4, '#16363846') +
    '</g><g class="wakes" fill="none" stroke="' +
    (sea ? '#c5f9ff' : '#fffbc9') +
    '" stroke-width="1.2" opacity=".66"><ellipse rx="101" ry="8"/><ellipse rx="120" ry="12" opacity=".5"/></g>' +
    sprinkle;
  const roots = svg.querySelector('.roots'),
    tilt = !!(gold || ice || sea || tropical);
  const padArt = svg.querySelector('.floatpad'),
    stemArt = svg.querySelector('.petiole'),
    ripples = svg.querySelector('.wakes');
  const flexible =
    cave || ice || gold || bloom
      ? []
      : [...padArt.querySelectorAll(':scope > path,:scope > .underside > path')].map((el) => {
          // Precompute deformation of each control point once. The middle stays
          // anchored and the tips rise relative to the contact point.

          const d = el.getAttribute('d');
          const offsets = [];
          const parts = d
            .replace(/(-?\d+) (-?\d+)/g, (pair, a, b) => {
              offsets.push([+b, Math.max(0, (Math.abs(+a) - 19) / 78) ** 1.5 * (moon ? 11 : sea ? 24 : 18)]);
              return a + ' @';
            })
            .split('@');
          return { el, parts, offsets };
        });
  const floating = cave || id === 'glade' || tropical;
  if (!floating) ripples.remove();
  function bend(q) {
    const h = 62 + q * 26;
    for (const { el, parts, offsets } of flexible) {
      let d = parts[0];
      for (let i = 0; i < offsets.length; i++) {
        const [y, weight] = offsets[i];
        d += (y - q * weight).toFixed(2) + parts[i + 1];
      }
      el.setAttribute('d', d);
    }
    if (moon) roots.setAttribute('transform', 'translate(0 ' + q * 26 + ')');
    if (bloom) roots.firstElementChild.setAttribute('d', 'M70 121Q89 ' + (76 + q * 22) + ' 171 ' + (64 + q * 26));
    const x = 170 + (tilt ? 3 : 0) * q;
    const k = 1 - q * (moon || id === 'glade' ? 0.33 : 0.15);
    padArt.setAttribute(
      'transform',
      'translate(' + x + ' ' + h + ') rotate(' + (tilt ? q * 5 : 0) + ') scale(' + (1 + q * 0.035) + ' ' + k + ')',
    );
    if (gold) stemArt.setAttribute('d', 'M19 93 Q45 ' + (43 + q * 10) + ' ' + (x - 71) + ' ' + (h + 5 - 6 * q));
    if (ice) stemArt.setAttribute('d', 'M-12 81 Q33 ' + (61 + 15 * q) + ' ' + (x - 94) + ' ' + (h + 9 - 9 * q));

    if (sea || tropical) {
      const angle = (q * 5 * Math.PI) / 180;
      const tx = -93 * (1 + q * 0.035),
        ty = ((sea ? 1 : 6) - q * (sea ? 23 : 16)) * k;
      const ex = x + tx * Math.cos(angle) - ty * Math.sin(angle),
        ey = h + tx * Math.sin(angle) + ty * Math.cos(angle);
      stemArt.setAttribute('d', (sea ? 'M7 117C75 116 6 ' : 'M19 93 Q45 ') + (46 + q * 9) + ' ' + ex + ' ' + ey);
    }
    if (!floating) return;
    ripples.setAttribute('transform', 'translate(170 ' + (70 + q * 21) + ') scale(' + (1 + 0.14 * q) + ' 1)');
    ripples.style.opacity = 0.32 + q * 0.46;
  }
  function bounce(q) {
    const duration = LAUNCH_MS * 0.315;
    const start = performance.now();
    if (floating)
      ripples.animate(
        [
          {
            transform: 'translate(170px,' + (70 + q * 21) + 'px) scale(' + (1 + 0.14 * q) + ',1)',
            opacity: 0.32 + q * 0.46,
          },
          { transform: 'translate(170px,75px) scale(1.48,1.4)', opacity: 0 },
        ],
        { duration: duration, fill: 'backwards', easing: 'ease-out' },
      );
    const tick = (now) => {
      if (!padArt.isConnected || document.hidden) return;
      const u = Math.min(1, Math.max(0, (now - start) / duration));
      bend(Math.exp(-4.3 * u) * (q * Math.cos(10 * u) - 0.16 * (1 - q) * Math.sin(10 * u)));
      if (u < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    svg.querySelectorAll('.spray').forEach((el, i) => {
      const dir = i % 2 ? -1 : 1,
        dx = dir * (41 + i * 5),
        y = 62 + q * 23;
      el.animate(
        [
          { transform: 'translate(' + (170 + dx) + 'px,' + y + 'px)', opacity: 0 },
          { opacity: 1, offset: 0.12 },
          {
            transform: 'translate(' + (170 + dx * 1.43) + 'px,' + (y - 35 - 5 * i) + 'px) rotate(' + dir * 38 + 'deg)',
            opacity: 1,
            offset: 0.51,
          },
          { transform: 'translate(' + (170 + dx * 1.72) + 'px,' + (y - 10) + 'px) rotate(' + dir * 75 + 'deg)', opacity: 0 },
        ],
        { duration: duration * 0.89, fill: 'backwards', easing: 'ease-out' },
      );
    });
  }
  return { bend, bounce, tilt };
}
