import { cave } from './cave.js';

// Shared SVG drawing primitives for the natural launch pads and the camera's
// landscape layers. Optional classes animate an inner group independently of
// the parent placement transform.
const glow = (x, y, k) => g(x, y, k, 0, e(0, 0, 21, 21, fill('light')) + e(0, 0, 3, 3, '#fff7b2'), 'float');
const g = (x, y, k, r, d, cls = '') =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${cls ? group(cls, d) : d}</g>`;
const p = (d, c) => `<path d="${d}" fill="${c}"/>`,
  l = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  e = (x, y, w, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const grad = (id, c, rad = false) => {
  const a = rad ? 'radialGradient' : 'linearGradient';
  return (
    '<' +
    a +
    ' id="' +
    id +
    '" ' +
    (rad ? '' : 'x2=".05" y2="1"') +
    '>' +
    c
      .split(' ')
      .map((s, i, a) => '<stop offset="' + i / (a.length - 1) + '" stop-color="#' + s + '"/>')
      .join('') +
    '</' +
    a +
    '>'
  );
};
const fill = (n) => 'url(#' + n + ')';
const bead = (x, y, k) =>
  g(
    x,
    y,
    k,
    0,
    e(0, 0, 13, 3, '#0027334a') +
      p('M-12 -7Q-12 -19 -2 -22C8 -25 18 -6 9 -2Q-8 4 -12 -7', fill('dew')) +
      e(-5, -15, 2.7, 3.8, '#fff') +
      e(7, -7, 1.8, 1.8, '#fefeca'),
  );
const leaf = (x, y, k, r, color) =>
  g(
    x,
    y,
    k,
    r,
    p('M0 0Q-42 -38 0 -105Q52 -48 0 0', color) +
      p('M0 0Q-42 -38 0 -105Q-6 -69 0 0', '#071a3426') +
      l('M0 0Q-4 -46 0 -86', '#ffffbf50', 1.8),
    'sway',
  );
const flower = (x, y, k, r, c, n = 5) =>
  g(
    x,
    y,
    k,
    r,
    times(n, (i) =>
      g(
        0,
        0,
        1,
        (360 * i) / n,
        p('M0 0C-34 -8 -21 -65 0 -50C22 -65 33 -10 0 0', c) +
          p('M0 0Q-14 -14 -5 -36L1 -22L7 -34Q10 -15 0 0', '#ff905533'),
      ),
    ) +
      e(0, 0, 17, 17, '#f79832') +
      e(0, -3, 15, 14, '#ffd957') +
      times(7, (i) => g(0, 0, 1, i * 51, e(0, -11, 2, 2, '#fff0a5'))),
    'sway',
  );
const frond = (x, y, k, r) =>
  g(
    x,
    y,
    k,
    r,
    l('M0 0Q-5 -80 2 -165', '#925137', 4) +
      times(9, (i) =>
        g(
          -1,
          -55 - i * 12,
          1 - 0.045 * i,
          i % 2 ? 34 : -34,
          e(0, -15, 7, 18, i % 2 ? '#ffcd68' : '#ffb944') + l('M0 -12L-1 -47', '#fff1a7', 1.6),
        ),
      ),
    'sway',
  );
const snowflake = (x, y, k, r) =>
  g(
    x,
    y,
    k,
    r,
    times(6, (i) =>
      g(
        0,
        0,
        1,
        60 * i,
        l('M0 0V-56M-14 -46L0 -33L14 -46M-9 -28L0 -19L9 -28', '#e5ffff', 5) + p('M0 0L-6 -12L0 -18L6 -12', '#b9efff'),
      ),
    ),
  );
const bough = (x, y, k, r) =>
  g(
    x,
    y,
    k,
    r,
    l('M0 0Q72 10 154 -25', '#27344c', 10) +
      times(13, (i) =>
        g(
          i * 10,
          1 - i * i * 0.1,
          0.7 + 0.32 * Math.sin(i * 1.8),
          -i * 1.6 + Math.sin(i * 3) * 20,
          l('M-6 0L27 40M-8 0L19 -27', i % 2 ? '#206769' : '#0e454f', 5) + l('M-2 2L27 29', '#408185', 3),
        ),
      ) +
      p('M-12 -7Q-1 -50 40 -32Q70 -68 104 -44Q155 -63 162 -34Q158 -18 102 -16Q45 0 -12 -7', '#cef2ff') +
      p('M-9 -18Q-1 -50 40 -32Q70 -68 104 -44Q155 -63 162 -34Q142 -47 106 -31Q81 -44 38 -23Z', '#fff'),
  );
const coral = (x, y, k, r, c) =>
  g(
    x,
    y,
    k,
    r,
    l(
      'M0 0Q-10 -64 1 -126M-3 -60Q-53 -69 -37 -124M-3 -85Q39 -78 32 -142M-38 -99Q-65 -98 -64 -152M32 -113Q67 -108 61 -164',
      c,
      22,
    ) +
      l('M-25 -88Q-52 -78 -64 -108M-5 -57L13 -69L17 -110M27 -99L48 -128L37 -161', c, 8) +
      l('M-45 -115L-45 -122M-4 -118L-4 -125M26 -133L26 -141M55 -155L55 -162M-70 -143L-70 -151', '#fff0ac9c', 6),
  );
const shell = (x, y, k, r) =>
  g(
    x,
    y,
    k,
    r,
    times(9, (i) =>
      g(
        0,
        0,
        1,
        i * 15 - 60,
        e(0, -53, 18, 56, i % 2 ? '#ffa989' : '#ffdab3') + p('M0 0L-6 -86L0 -101L5 -86', '#fff2c999'),
      ),
    ) + e(0, -8, 24, 10, '#ed7781'),
  );
// Sky, shade, hills, stone, shore, ground, water and sunlight, in gradient order.
const tone = {
  glade: [
    '125949 86c887 fdeeb0',
    '125344',
    '48895a',
    '115049',
    '47907c',
    '9cdb6a 448047 164332',
    'acf6b6 48bcac 126b77',
    'fff8af',
  ],
  moon: [
    '101c49 584590 f6a8bb',
    '192449',
    '444479',
    '211e51',
    '544f90',
    '9794e0 575194 172046',
    '95bcff 5652a4 212962',
    'fff199',
  ],
  jungle: [
    '0b534c 56cfa7 e6ef8d',
    '094638',
    '2e8854',
    '133c3c',
    '28765a',
    'a0d959 23713e 0b423a',
    'bdffb5 3fcab0 006975',
    'ffff8d',
  ],
  alps: [
    '5961a2 f9a6a2 ffe9a6',
    '493c61',
    '966582',
    '263c46',
    '55717c',
    'f7cd79 889451 294e43',
    'ffe8ad 79c6c6 42779c',
    'ffe2a2',
  ],
  snow: [
    '213466 45a8cc e2ffff',
    '18375d',
    '618db3',
    '153752',
    '427b94',
    'ffffff bfe5ff 6a9cdb',
    'd1ffff 74cddf 3776ab',
    '95fffb',
  ],
  savanna: [
    '7b3b64 f2884e ffd76c',
    '6e3040',
    'c36745',
    '632b35',
    '9f4940',
    'ffdd76 d88936 7f3035',
    'ffe58b e49449 b54d46',
    'ffdc77',
  ],
  reef: [
    '70f7ec 179dbd 17589d',
    '144882',
    '247897',
    '06406b',
    '166686',
    'fff1ae f3b474 b97362',
    'a6ffed 32d4d7 176e94',
    'c1fffb',
  ],
};
const group = (cl, d) => '<g class="' + cl + '">' + d + '</g>';

const mirrorX = (d) => '<g transform="translate(390) scale(-1 1)">' + d + '</g>';
// Deterministic placement keeps details fixed across views.
const noise = (j) => Math.abs(Math.sin(j * 78.23 + 1.23) * 983.13) % 1;
const iris = (x, y, k, color) => g(x, y, k, 0, e(0, 0, 13, 13, fill('light')) + e(0, 0, 2, 2, color), 'glimmer');
const dot = (x, y, s, c) => e(x, y, s, s, c);
function drop(x, y, k, rot = 0) {
  return g(
    x,
    y,
    k,
    rot,
    e(-1, 1, 13, 3, '#08334952') +
      p('M-13 -8C-13 -16 -4 -24 0 -24C7 -24 14 -14 13 -7Q13 1 -1 1Q-13 0 -13 -8', fill('lens')) +
      p('M-11 -7Q-5 -14 11 -9Q8 -3 0 -3Q-9 -3 -11 -7', '#cefad779') +
      l('M-10 -12Q-8 -18 -3 -19', '#ffffffee', 2.8) +
      dot(8, -7, 1.5, 'white') +
      l('M-7 -3Q1 1 7 -3', '#ebffdb', 1.8),
    'pearls',
  );
}
function butter(x, y, k, c) {
  const side =
    p('M0 0C-9 -22 -23 -12 -15 -3Q-12 0 -8 0C-17 3 -8 13 0 2Z', c) +
    dot(-11, -7, 2.4, '#fffada') +
    dot(-7, 4, 1.4, '#fffaca');
  return g(
    x,
    y,
    k,
    -16,
    group('flutter', side + '<g transform="scale(-1 1)">' + side + '</g>') + l('M0 -3V4', '#5b3b4e', 2.6),
    'drift',
  );
}
function pine2(x, y, k, c, snow) {
  return g(
    x,
    y,
    k,
    0,
    l('M1 0V-67', c, 4) +
      times(4, (i) =>
        g(
          0,
          -14 - i * 15,
          1 - i * 0.135,
          0,
          p('M-23 4Q-7 -9 0 -39Q9 -12 23 4Q0 10 -23 4', c) +
            p('M0 -39Q9 -12 23 4Q10 7 1 2', '#031e372b') +
            (snow ? p('M0 -39Q7 -16 16 -9Q7 -6 0 -12Q-6 -6 -15 -7Q-5 -18 0 -39', '#d6f4ffce') : ''),
        ),
      ),
  );
}
function peaks(snow) {
  const mt = (x, y, k, c) =>
    g(
      x,
      y,
      k,
      0,
      p('M-174 183L-71 69L-57 67L-12 10L0 0L45 53L64 58L180 183Z', c) +
        p('M0 0L45 53L63 58L180 183L51 145L28 85L38 94L10 41L-6 69Z', '#38387159') +
        p(
          'M-85 86L-71 69L-57 67L-12 10L0 0L45 53L64 58L87 85L50 71L41 78L8 32L-8 65L-16 51L-39 89L-39 74Z',
          snow ? '#d3f8ff' : '#ffe6c5',
        ) +
        p('M0 0L45 53L64 58L87 85L50 71L41 78L8 32L-8 65Z', snow ? '#9cc4e0' : '#e0b0b3'),
    );
  return (
    mt(193, 129, 0.8, snow ? '#aed3eb' : '#d09189') +
    mt(65, 70, 1.09, snow ? '#7db3d1' : '#a0708a') +
    mt(341, 91, 1, snow ? '#6ea8c7' : '#826887')
  );
}
function stone(x, y, k, rot = 0) {
  return g(
    x,
    y,
    k,
    rot,
    e(-3, 4, 32, 8, '#0b2f3d37') +
      p('M-32 -2Q-30 -17 -14 -23Q11 -34 26 -18Q35 -9 31 -2Q24 6 1 7Q-29 8 -32 -2', fill('stone')) +
      p('M-28 -9Q-14 -34 14 -25Q-4 -24 -8 -17Z', '#fffce448') +
      l('M-18 -15Q-11 -21 -3 -21', '#ffefc455', 2),
  );
}
function pond(ink, y, gleam) {
  return (
    '<rect width="390" height="' +
    (420 - y) +
    '" y="' +
    y +
    '" fill="url(#water)"/>' +
    e(192, y + 34, 137, 53, fill('reflection')) +
    times(49, (i) => {
      const x = 390 * noise(i),
        yy = y + 3 + noise(i + 57) * 100;
      return gleam(
        g(
          x,
          yy,
          1,
          0,
          l('M0 0h' + (3 + 33 * noise(i + 93)), i % 5 ? '#ffffff64' : ink + '55', 0.7 + (i % 3) * 0.45),
          i % 3 ? 'shine' : 'shimmer',
        ),
      );
    }) +
    times(9, (i) => e(186 + Math.sin(4 * i) * 6, y + 3 + i * 5, 9 + 10 * noise(i), 1.2, '#fffed691'))
  );
}
function cascade(x, y, k) {
  const stream =
    p('M-15 0Q-8 20 -29 57H23Q7 34 14 0Z', fill('fall')) +
    p('M-11 0Q-10 26 -24 49Q-3 32 -9 0M6 3Q8 34 16 53H20Q9 18 11 2', '#f2fffcbc');
  return g(
    x,
    y,
    k,
    0,
    stone(-25, 13, 1.2) +
      stone(21, 8, 0.95) +
      stone(-5, 7, 1.2) +
      e(0, 1, 16, 3, '#dcfff7') +
      stream +
      e(0, 55, 43, 5, '#bcfff6aa') +
      times(10, (i) =>
        g(
          -21 + 5 * i,
          54 + Math.sin(i) * 2,
          1,
          0,
          dot(0, 0, 3 + noise(i) * 3, '#f1ffffc9'),
          i % 2 ? 'foam' : 'shimmer',
        ),
      ) +
      stone(31, 59, 0.47) +
      stone(-30, 57, 0.67),
  );
}
function currents(x, y, k) {
  return g(
    x,
    y,
    k,
    0,
    group('waterfall', l('M-4 0Q-1 35 -10 53M3 0Q3 31 8 47', '#fffef4d4', 2)) +
      g(1, 56, 1, 0, '<ellipse rx="39" ry="5" fill="none" stroke="#f4ffff" stroke-width="1.7"/>', 'rings'),
  );
}
function parasol(x, y, k, night) {
  const spots = times(7, (i) => {
    const xx = [-47, -12, 32, 53, -65, 11, -29][i],
      yy = [-136, -153, -141, -120, -118, -121, -113][i];
    return g(xx, yy, 1, xx * 0.36, e(0, 0, 6 + noise(i) * 8, 4 + noise(i) * 7, night ? '#89faff' : '#fff1c7'));
  });
  return g(
    x,
    y,
    k,
    -9,
    e(0, 0, 42, 6, '#16394341') +
      e(0, -97, 91, 20, fill('gills')) +
      times(14, (i) =>
        l(
          'M0 -101Q' + (i - 6) * 7 + ' -97 ' + (i - 6.5) * 12 + ' ' + (-79 - Math.abs(i - 6.5) ** 1.37),
          night ? '#c2fffe90' : '#ffe5ae88',
          2,
        ),
      ) +
      p('M-29 0C-6 -30 -13 -65 -16 -106L17 -107Q6 -50 31 0Q10 8 -29 0', fill('stem')) +
      p('M-18 -73Q-1 -65 18 -77L21 -67Q-1 -59 -22 -65', '#fff8d480') +
      p(
        'M-92 -94C-86 -136 -37 -176 5 -171Q64 -169 92 -99Q92 -91 79 -92Q-15 -104 -84 -90Q-92 -88 -92 -94',
        fill('bonnet'),
      ) +
      spots +
      l('M-88 -94Q-17 -108 87 -96', night ? '#86f9ff' : '#ffb273', 3) +
      l('M-47 -148Q-20 -169 9 -165', '#fff8d353', 4),
  );
}
function blades(x, y, k, r, color) {
  return g(
    x,
    y,
    k,
    r,
    times(9, (i) =>
      g(0, 0, 0.4 + 0.7 * noise(i), -83 + i * 20, p('M0 0Q-12 -37 6 -67Q1 -33 0 0', i % 2 ? color : '#f9ed814d')),
    ),
    'sway',
  );
}
// Compose three depth planes and the foreground objects separately so that
// the camera can move them with transforms. Only small highlights stay live.
function outdoors(id) {
  let waterLife = '',
    brookLife = '',
    markerLife = '',
    count = 0;
  function gleam(line) {
    if (count++ % 5 === 0) waterLife += line;
    return line;
  }

  const [sky, dark, mid, rock, pale, soil, water, sun] = tone[id].map((s, i) =>
      i === 1 || i === 2 || i === 4 ? '#' + s : s,
    ),
    night = id === 'moon',
    snow = id === 'snow',
    forest = night || id === 'glade' || id === 'jungle',
    sav = id === 'savanna',
    sea = id === 'reef',
    alpine = id === 'alps' || snow;
  const side = night ? '#393466' : sav ? '#9a4933' : sea ? '#185377' : snow ? '#395d79' : '#27684c';
  const definitions = [
    ['sky', sky],
    ['light', sun + 'e3 ' + sun + '00', true],
    ['reflection', sun + 'd0 ' + sun + '00', true],
    ['water', water],
    ['floor', soil],
    ['fall', 'a4eae7 f7ffff 93e6ec f2ffff'],
    ['coralRed', 'ffac79 f96a69 b04166'],
    ['coralGold', 'ffce7e f99742 db6e43'],
    ['lens', 'e5ffff84 76e6fc91 218dafc2 eaffba'],
    ['stone', pale.slice(1) + ' ' + rock + ' ' + dark.slice(1)],
    ['stem', night ? '557ac0 bffffa 7bb7f7' : 'ac5150 f5d19b fff1c5'],
    ['bonnet', night ? 'bea5ff 8656cb 5c36a5' : 'ffbc7c ff7451 c44543'],
    ['gills', night ? '23afd7 93feff' : 'ab5042 ffa065'],
    ['sunbeams', 'ffffd750 ffffff00'],
    ['leaf', 'c9ed62 79b842 27704c'],
    ['haze', sea ? '94f4ef90 97f9ef00' : night ? 'd7c6ff8a b9acff00' : 'fff6c596 fff9d500', true],
  ];
  let brook = '',
    air = '<rect width="390" height="420" fill="url(#sky)"/>',
    bank = '',
    shore = '',
    land = '',
    sideArt = '',
    perch = '',
    bits = '',
    rim = '';
  if (!sea) {
    const sx = night ? 265 : sav ? 254 : 264,
      sy = night ? 92 : sav ? 139 : 105;
    air += dot(sx, sy, 140, fill('light')) + dot(sx, sy, sav ? 42 : night ? 22 : 21, night ? '#fffbdc' : '#fff5b7');
    if (night) air += dot(sx + 9, sy - 7, 20, '#514882');
    if (snow) air += p('M0 26Q42 124 202 57Q312 4 397 42V65Q270 53 180 104Q23 154 0 64Z', '#a7fff649');
    if (snow || night)
      air += times(38, (i) => dot(noise(i) * 390, noise(i + 90) * 179, 0.55 + (i % 3) * 0.5, '#ffffcfbf'));
  }
  if (alpine) air += peaks(snow);
  if (forest) {
    air += times(13, (i) =>
      g(
        35 * i - 18,
        230,
        1,
        i % 2 ? 5 : -5,
        p(
          'M-12 0Q-5 -100 -13 -267H1Q-6 -113 12 0M0 -100Q11 -122 32 -160Q9 -130 0 -119M0 -129Q-26 -167 -42 -181Q-19 -142 0 -135',
          dark + '42',
        ),
      ),
    );
    const canopy = g(
      0,
      0,
      1,
      0,
      p('M0 255Q52 171 18 -12H78Q30 146 86 244M48 132Q54 86 140 43Q71 62 45 100', dark) +
        times(10, (i) => dot(i * 14, 13 + 22 * Math.sin(i * 0.48), 24 + 17 * noise(i), dark)) +
        times(8, (i) => dot(i * 18, 5 + 18 * Math.sin(i * 0.79), 19 + 16 * noise(i), side)),
    );
    bank += canopy + mirrorX(canopy) + p('M0 32Q93 70 170 8Q292 62 390 39V0H0Z', dark + '30');
    air += p('M145 0H182L89 262L21 278M198 0H212L123 255H105M260 0H274L223 242H195', fill('sunbeams'));
  }
  if (!sea) {
    bank +=
      p('M0 156Q107 180 158 206Q281 144 390 158V242H0', mid) + p('M0 175Q99 176 227 215Q285 199 390 174V220H0', pale);
    if (alpine)
      bank += times(28, (i) =>
        pine2(
          i * 15,
          220,
          Math.max(0.15, (0.83 * Math.abs(i - 13)) / 13) * (0.67 + noise(i) * 0.67),
          i % 2 ? dark : pale,
          snow,
        ),
      );
    if (sav) {
      const tree = (x, y, k) =>
        g(
          x,
          y,
          k,
          0,
          p('M-8 0Q3 -41 -4 -59L-42 -84L-15 -72L-32 -99L3 -68L36 -96L13 -69L44 -83L6 -54L7 0', dark) +
            times(12, (i) =>
              e(
                (i - 5.5) * 11,
                -85 - 21 * Math.sin(i * 0.28) + noise(i) * 10,
                20 + noise(i) * 8,
                8 + noise(i) * 5,
                dark,
              ),
            ),
        );
      bank +=
        tree(63, 215, 0.88) +
        tree(348, 216, 0.63) +
        tree(285, 204, 0.29) +
        times(4, (i) => g(152 + i * 16, 100 + Math.cos(i * 2) * 8, 0.64, 10, l('M-8 -2Q-3 -3 0 2Q3 -3 9 -4', dark, 2)));
    }
    bank += pond(dark, 204, gleam);
    bank +=
      p('M0 204Q40 218 101 210T222 211Q330 206 390 211V202H0', pale) +
      p(
        'M0 215Q40 218 84 211L111 211Q107 216 85 214Q67 225 36 221L22 233L0 225M390 218L312 212L356 220L324 225L388 232',
        dark + '65',
      );
    if (alpine)
      bank += p(
        'M18 212L68 270L87 236L116 251L138 220L201 233L240 225L262 241L287 225L303 246L341 265L384 224',
        dark + '2c',
      );
    if (sav)
      bank += p(
        'M65 210L53 243L7 259L86 255L66 247L71 211M348 210L340 234L320 242L380 240L349 231L351 210',
        dark + '4a',
      );
    bank += times(16, (i) =>
      gleam(
        g(
          noise(i + 40) * 377,
          218 + noise(i) * 66,
          1,
          0,
          l('M0 0h' + (6 + noise(i + 2) * 26), '#ffffff85', 1.45),
          'shine',
        ),
      ),
    );
  } else {
    air +=
      p('M101 0H132L9 240H-28M164 0H242L93 266H32M262 0H287L161 305H125', fill('sunbeams')) +
      times(8, (i) =>
        g(0, 6 * i, 1, 0, l('M0 0q25 -9 55 -2t58 0t63 0t53 0t53 0t55 0t57 0', '#b1ffff6b', 1.3), 'shine'),
      );
    bank +=
      p('M0 144Q58 123 143 253L264 242Q281 151 390 161V320H0', mid) +
      coral(27, 267, 0.9, -11, dark) +
      coral(351, 270, 0.87, 20, dark);
    waterLife += times(5, (i) =>
      g(
        257 + 22 * i,
        98 + Math.sin(i) * 12,
        0.51 + noise(i) * 0.43,
        5,
        p('M-13 0Q-1 -10 9 -3L16 -9V9L8 3Q-4 11 -13 0', dark),
        'drift',
      ),
    );
  }
  if (forest) {
    bank += p('M0 215Q24 167 72 176L121 203L96 213M390 218L272 201Q306 148 390 150', dark);
    bank += night
      ? stone(312, 201, 1.12) + leaf(330, 195, 0.73, -38, side) + glow(262, 201, 0.88)
      : cascade(307, 182, 0.99);
    if (!night) waterLife += currents(307, 182, 0.99);
    if (id === 'jungle') waterLife += currents(331, 133, 0.99);
    bank += stone(42, 219, 0.74) + stone(79, 222, 0.59) + stone(23, 214, 0.92);
    bank += leaf(38, 180, 1.08, 33, side) + blades(103, 173, 0.38, 8, mid);
    if (id === 'jungle')
      bank += cascade(331, 133, 0.99) + leaf(22, 175, 1.66, 44, side) + leaf(318, 118, 1.46, 15, mid);
    else bank += leaf(370, 198, 0.88, -38, side);
    bank += leaf(32, 226, 1.07, 21, side) + leaf(42, 219, 0.9, -21, mid);
  }
  bank += e(191, 160, 119, 150, fill('haze'));
  if (!sea)
    waterLife += times(4, (i) =>
      g(
        i * 85 + 85,
        239 + (i % 3) * 15,
        1,
        0,
        '<ellipse rx="18" ry="2.7" fill="none" stroke="#ffffff9a" stroke-width="1.3"/>',
        'rings',
      ),
    );
  if (sea)
    shore +=
      p('M0 253Q173 287 391 249V341H0', pale) +
      times(9, (i) =>
        g(
          3 + i * 53,
          279 + noise(i) * 8,
          0.23 + noise(i) * 0.27,
          8,
          leaf(0, 0, 1.4, -20, mid) + leaf(0, 0, 1.08, 19, side),
        ),
      );
  shore += p('M-5 301Q83 276 227 292Q306 283 398 294V430H-5', fill('floor')) + e(181, 306, 211, 56, fill('haze'));
  shore += times(36, (i) =>
    e(
      noise(i) * 390,
      304 + noise(i + 45) * 109,
      1 + noise(i + 7) * 4,
      1 + (i % 3) * 0.5,
      i % 2 ? '#fffecc4d' : dark + '21',
    ),
  );
  if (sea)
    shore +=
      times(12, (i) =>
        g(
          noise(i) * 355,
          300 + noise(i + 9) * 108,
          1,
          0,
          l('M-42 2Q-22 -8 -9 -3T22 -4Q39 -10 53 0', '#fff8db61', 1.8),
          'shine',
        ),
      ) +
      stone(13, 342, 0.91) +
      stone(347, 343, 0.68) +
      stone(373, 351, 0.41);
  if (!sea) shore += stone(30, 288, 0.93) + stone(368, 303, 1.32, -5) + stone(331, 302, 0.67);
  if (snow)
    shore +=
      e(38, 297, 58, 14, '#efffff') +
      e(357, 295, 54, 18, '#f5ffff') +
      pine2(8, 340, 0.84, '#1c5162', true) +
      pine2(381, 353, 1.21, '#2a5974', true) +
      e(41, 358, 67, 13, '#ecffff') +
      e(362, 366, 68, 16, '#f3ffff');
  if (!sea && !snow)
    shore += times(10, (i) => blades(5 + i * 43, 298 + Math.sin(i) * 5, 0.18 + noise(i) * 0.16, 7, side));
  if (forest) {
    const spill = id === 'jungle' ? 1.08 : 0.8;
    brook += g(
      114,
      52,
      spill,
      0,
      stone(19, -4, 0.79) +
        stone(67, 21, 0.88) +
        stone(-33, 34, 1) +
        stone(22, 31, 0.7) +
        leaf(19, -9, 0.52, 17, side) +
        blades(62, 11, 0.43, 4, mid) +
        cascade(22, 0, 0.92) +
        e(30, 57, 69, 7, '#bfffff4d'),
    );
    brookLife = g(
      114,
      52,
      spill,
      0,
      currents(22, 0, 0.92) +
        g(16, 54, 1, 0, '<ellipse rx="39" ry="3" fill="none" stroke="#fffeda" stroke-width="1.5"/>', 'rings'),
    );
  }
  if (forest && id !== 'jungle') {
    markerLife =
      g(102, 80, 1, 0, group('drip', drop(0, 0, 0.4, 174))) +
      g(
        102,
        132,
        1,
        0,
        group(
          'splash',
          '<ellipse rx="25" ry="5" fill="none" stroke="#fafff8" stroke-width="1.6"/><ellipse rx="15" ry="3" fill="none" stroke="#e0fff3" stroke-width="1.5"/>',
        ),
      );
    land += parasol(61, 169, 1.02, night) + leaf(18, 180, 0.89, -8, side) + blades(18, 184, 0.8, 4, mid);
    sideArt = night
      ? leaf(362, 166, 1.06, 5, side) + glow(318, 93, 1.3) + glow(360, 118, 1)
      : l('M344 196Q308 123 367 79', '#51833a', 6) +
        leaf(358, 166, 1, 22, mid) +
        flower(370, 91, 0.79, 22, '#fff4d8', 7);
  }
  if (id === 'jungle') {
    land +=
      leaf(9, 161, 1.82, 17, side) +
      l('M28 178Q69 109 57 57', '#18573b', 8) +
      flower(52, 45, 1.43, 22, '#ff7461') +
      g(
        52,
        46,
        1,
        0,
        l('M0 0Q29 -2 39 -19', '#ffe478', 3) + times(6, (i) => dot(36 + i * 2, -16 - (i % 3) * 3, 2, '#ffc01b')),
      ) +
      drop(65, 95, 0.56, 167);
    sideArt =
      leaf(344, 179, 1.42, 19, '#105d44') +
      leaf(365, 174, 1.07, -20, '#2d8d45') +
      flower(381, 104, 0.82, 13, '#ffc344');
  }
  if (id === 'alps') {
    land =
      l('M23 171Q60 120 47 30', '#587741', 6) +
      leaf(7, 171, 1.04, 12, side) +
      flower(56, 44, 1.35, -14, '#fffbe0', 8) +
      drop(91, 86, 0.44, -20);
    sideArt = leaf(365, 181, 1, -29, '#5d8845') + flower(366, 98, 0.86, 8, '#ff8864', 6);
  }
  if (sav) {
    land = frond(15, 181, 1.18, 26) + frond(11, 181, 0.83, 6) + blades(12, 180, 1.6, 15, side) + drop(70, 80, 0.48, 18);
    sideArt = frond(375, 187, 0.89, -13) + blades(381, 190, 1.32, -16, mid);
  }
  if (snow) {
    land =
      bough(-27, 39, 1.13, 5) +
      snowflake(89, 79, 0.58, 14) +
      drop(113, 28, 0.51, 180) +
      p('M-9 186Q-21 143 -11 1L4 13Q3 131 20 186', '#317082');
    sideArt = snowflake(363, 102, 0.72, 14) + bough(347, 43, 0.66, -3);
  }
  if (sea) {
    land =
      coral(27, 169, 1.14, 21, fill('coralRed')) +
      coral(-25, 189, 0.61, -21, '#ff9e74') +
      times(8, (i) => dot(27 + i * 3, 99 - i * 6, 1.6, '#ffdeb376'));
    sideArt = coral(374, 169, 0.83, -10, fill('coralGold')) + shell(327, 199, 0.34, 9);
  }
  if (forest)
    perch =
      p('M-20 210Q49 106 209 148Q324 114 408 176Q319 242 -20 210', night ? fill('floor') : fill('leaf')) +
      p('M-8 202Q138 165 399 170Q233 230 -8 202', '#0f503c47') +
      l(
        'M0 199Q136 162 391 171M65 184L45 159M143 173L111 143M264 167L301 139M328 169L365 192M144 173L95 209M245 169L195 212',
        '#ffffbd69',
        2.4,
      );
  else if (snow) perch = e(184, 198, 231, 53, fill('floor')) + e(28, 186, 79, 43, '#feffffa7');
  else if (id === 'alps') perch = stone(180, 197, '6.6 1.8');
  else
    perch =
      e(197, 218, 272, 77, fill('floor')) +
      times(43, (i) =>
        e(noise(i) * 390, 153 + 57 * noise(i + 83), 1 + (i % 4), 1 + (i % 2), i % 2 ? '#a953384d' : '#fff0aa8a'),
      );
  if (!sea && !sav)
    perch +=
      drop(74, 193, 0.81, -5) +
      drop(54, 199, 0.36) +
      drop(309, 195, 0.61, 9) +
      drop(288, 201, 0.27) +
      drop(96, 201, 0.18);
  else if (sav) perch += drop(86, 191, 0.46) + drop(301, 194, 0.39);
  else perch += shell(304, 204, 0.25, -9);
  if (sea)
    bits += times(14, (i) =>
      g(
        noise(i) * 390,
        6 + noise(i + 74) * 142,
        0.18 + noise(i + 6) * 0.68,
        0,
        '<circle r="13" stroke="#deffffb5" stroke-width="1.3" fill="#c6ffff1f"/>' + e(-5, -6, 3, 2, 'white'),
        'bob',
      ),
    );
  else if (snow)
    bits += times(27, (i) =>
      g(noise(i) * 390, noise(i + 5) * 170, 1, 0, dot(0, 0, 1 + noise(i) * 2, '#ffffffcd'), 'falling'),
    );
  else
    bits +=
      times(11, (i) => iris(noise(i) * 390, noise(i + 64) * 127, night ? 0.9 : 0.47, '#ffffdb')) +
      (night ? glow(257, 61, 1.12) : butter(177, 38, 0.68, sav ? '#fff09a' : '#ffb648'));
  if (!snow)
    rim =
      leaf(36, 239, 1.21, -25, side) +
      leaf(32, 238, 0.64, 11, mid) +
      leaf(354, 237, 1.15, 32, side) +
      leaf(373, 234, 0.63, -4, mid);
  else rim = e(24, 225, 59, 31, '#eefaff') + e(356, 228, 68, 31, '#ffffff');
  if (!sea && !snow) {
    const reed = times(4, (i) =>
      g(
        i * 5,
        0,
        0.72 + noise(i) * 0.45,
        (i - 1) * 11,
        l('M0 0Q-4 -21 1 -47', side, 1.4) + l('M1 -40L2 -51', sav ? '#973e26' : '#916341', 3.3),
      ),
    );
    shore += g(366, 299, 1, 0, reed, 'sway') + g(20, 290, 0.76, -10, reed, 'sway');
    if (!sav)
      shore += g(
        54,
        277,
        0.92,
        0,
        e(0, 0, 20, 3, '#135b4544') + e(0, -2, 18, 4, mid) + flower(1, -5, 0.135, 2, '#fff2d6', 7),
      );
  }
  if (!sea && !snow)
    shore +=
      blades(2, 370, 0.95, 17, side) +
      blades(374, 372, 0.87, -13, side) +
      blades(329, 358, 0.55, -17, side) +
      times(7, (i) => stone(20 + noise(i) * 69, 355 + noise(i * 3) * 25, 0.12 + noise(i + 7) * 0.14));
  if (!sea && !sav && !snow)
    bank += times(6, (i) =>
      g(
        263 + noise(i) * 80,
        245 + noise(i + 4) * 31,
        1,
        0,
        e(0, 2, 9, 2, '#2046454a') + e(0, 0, 9, 2.4, mid) + p('M0 0L11 -1L8 1', '#90f2e7'),
        'shimmer',
      ),
    );

  return { definitions, air, bank, waterLife, shore, brook, brookLife, land, markerLife, sideArt, perch, rim, bits };
}

// Animated SVGs share a document namespace across planes and mounted scenes.
function scopeIds(art, prefix) {
  return art.replaceAll('id="', 'id="' + prefix + '-').replaceAll('url(#', 'url(#' + prefix + '-');
}

function scenery(id) {
  const { definitions, air, bank, waterLife, shore, brook, brookLife, land, markerLife, sideArt, mateLife, perch, rim, bits } =
    id === 'cave' ? cave() : outdoors(id);

  // Each image has its own SVG namespace. Include just the gradients it uses.
  function defsFor(art) {
    return (
      '<defs>' +
      definitions
        .filter(([name]) => art.includes(fill(name)))
        .map(([name, ...args]) => grad(name, ...args))
        .join('') +
      '</defs>'
    );
  }
  function plane(name, art, life = '', close = false) {
    if (!art && !life) return '';
    const h = close ? 211 : 420;
    let image = '';
    if (art) {
      // Leave room for branches extending past the view box in closeups.
      const pad = close ? 48 : 0,
        w = 390 + 2 * pad,
        height = h + 2 * pad;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${height * 2}" viewBox="${-pad} ${-pad} ${w} ${height}" preserveAspectRatio="none">${defsFor(art)}${art}</svg>`;
      image = `<img alt="" draggable="false" src="data:image/svg+xml;base64,${btoa(svg)}">`;
    }
    const accents = life
      ? `<svg class="life" viewBox="0 0 390 ${h}" preserveAspectRatio="none">${scopeIds(defsFor(life) + life, name)}</svg>`
      : '';
    return `<div class="plane ${close ? 'closeup ' : ''}${name}">${image}${accents}</div>`;
  }
  return (
    plane('vista', air) +
    plane('bank', bank, waterLife) +
    plane('shore', shore) +
    plane('brook', brook, brookLife, true) +
    plane('marker', land, markerLife, true) +
    plane('mate', sideArt, mateLife, true) +
    plane('perch', perch, '', true) +
    plane('rim', rim, '', true) +
    plane('bits', '', bits, true)
  );
}

// A single daily scene is reused by every view. Data URLs work offline under
// the site's img-src policy and need no object URL lifetime management.
let cachedId, cachedPlanes;
export function macro(id, slot, wide = false) {
  if (cachedId !== id) {
    cachedPlanes = scenery(id);
    cachedId = id;
  }
  const art = scopeIds(cachedPlanes, slot);
  return `<div aria-hidden="true" class="world${wide ? ' wide' : ''}" data-region="${id}">${art}</div>`;
}
export { g, p, l, e, times, grad, fill, bead, leaf, flower, frond, snowflake, coral, tone, noise, pine2, dot, blades };
