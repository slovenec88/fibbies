import { cluster } from './gems.js';

// Sky, horizon, distance, foreground and ground gradient. One landscape per open sheet.
const palettes = {
  cave: ['#37285f', '#bd96ee', '#5b4596', '#291f52', ['#b598de', '#675493', '#291d56']],
  glade: ['#082d2a', '#68d88b', '#206446', '#092e28', ['#91da71', '#297650', '#0f352e']],
  reef: ['#208db8', '#49efe9', '#128ba1', '#073556', ['#a0f4dc', '#3baab9', '#114169']],
  alps: ['#595e9e', '#ffc686', '#78858e', '#263a49', ['#ffcc7c', '#99806c', '#3d3945']],
  jungle: ['#15483b', '#c4e983', '#488e48', '#07392c', ['#bde754', '#458e39', '#154734']],
  snow: ['#151d53', '#70cfde', '#859fc8', '#2b4770', ['#f5fcff', '#95d6ef', '#5579ab']],
  moon: ['#171647', '#646ca9', '#334877', '#152440', ['#87adc7', '#365779', '#21213f']],
  savanna: ['#a85262', '#ffb43e', '#c5653f', '#60333a', ['#ffd878', '#c57c36', '#6e3c33']],
};
const path = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const oval = (x, y, r, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`;
const line = (d, c, w) =>
  path(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
const group = (x, y, s, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('');
const mirror = (s) => s + '<g transform="translate(400 0) scale(-1 1)">' + s + '</g>';
const grad = (id, colors, radial = false) => {
  const t = radial ? 'radialGradient' : 'linearGradient';
  return `<${t} id="${id}" x2="0" y2="1">${colors.map((c, j) => `<stop offset="${j / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</${t}>`;
};
const pine = (x, y, s, c) =>
  group(x, y, s, path('M0 0V-8H-27L-12 -32H-21L-9 -54H-15L0 -87L15 -54H9L21 -32H12L27 -8H4V0Z', c));
const leaf = (x, y, s, r, c) =>
  group(x, y, s, path('M0 0Q-34 -43 0 -85Q39 -40 0 0', c) + line('M0 0Q5 -30 0 -69', '#ffffff29', 1.8), r);
const plant = (x, y, s, c, d) =>
  group(
    x,
    y,
    s,
    repeat(6, (j) => leaf(0, 0, [0.66, 0.94, 1, 0.76, 0.9, 0.52][j], [-70, -34, -10, 17, 45, 73][j], j % 2 ? c : d)),
  );
const flower = (x, y, s, c) =>
  group(x, y, s, repeat(5, (j) => group(0, 0, 1, oval(0, -6, 4, 6, c), 72 * j)) + dot(0, 0, 4, '#ffcd58'));
const mushroom = (x, y, s) =>
  group(
    x,
    y,
    s,
    path('M-6 0L-4 -21H5L8 0Z', '#ffe8ac') +
      path('M-19 -15Q-10 -44 8 -33Q18 -26 19 -16Q17 -10 -19 -15', '#ff7960') +
      dot(-7, -23, 3, '#ffefbc') +
      dot(4, -29, 2.5, '#ffefbc') +
      dot(10, -20, 2, '#ffefbc'),
    -12,
  );
export function habitatSVG(habitat, prefix = '') {
  const id = prefix + habitat;
  const [sky, haze, mid, dark, ground] = palettes[habitat],
    url = (t) => 'url(#' + t + id + ')';
  const defs =
    grad('sky' + id, [sky, haze, mid]) + grad('halo' + id, ['#fff7b4a1', '#ffffbd00'], true) + grad('ground' + id, ground);
  let bg = '',
    front = '';
  if (habitat === 'glade' || habitat === 'jungle' || habitat === 'moon') {
    bg += mirror(
      path('M0 0H120Q80 66 102 177H0Z', '#164e4144') +
        path('M20 0H68Q27 146 84 190H0Z', '#11473cc9') +
        repeat(7, (j) => dot(j * 19, 6 + Math.sin(j) * 18, 43 - j * 3, '#164d38')) +
        repeat(5, (j) => dot(j * 17, 4 + Math.cos(j) * 19, 32, '#083a30')),
    );
    bg +=
      path('M0 148Q51 113 140 175Q255 132 400 151V252H0', mid) +
      mirror(plant(61, 188, 0.91, '#26784b', '#409b52') + plant(12, 191, 1.15, '#125740', '#0b4837'));
    if (habitat !== 'jungle') {
      bg +=
        path('M0 0H400V198H0', '#00332c44') +
        path('M147 0L32 206L77 210L167 0M186 0L109 198L127 195L198 0', '#fffcc31a');
      if (habitat === 'moon') {
        bg +=
          path('M0 0H400V198H0', '#12134088') +
          dot(287, 54, 24, '#ffecba') +
          dot(296, 46, 22, '#283155') +
          repeat(32, (j) => dot(60 + ((j * 79) % 280), 8 + ((j * 41) % 138), 1, '#ffefb4'));
      }
      front +=
        mushroom(69, 222, 1) +
        mushroom(93, 226, 0.63) +
        mushroom(341, 213, 0.74) +
        flower(298, 224, 0.8, '#fff7df') +
        flower(319, 217, 0.56, '#ffbbc8') +
        flower(107, 235, 0.6, '#ffedbc');
    } else {
      bg +=
        path('M270 96H348L334 202H255Q289 170 270 96', '#78dcc1') +
        path('M278 99L290 101L279 192H273M323 100L329 100L317 186H307', '#e6fff6a0');
      bg += mirror(
        line('M11 0Q80 222 97 0M49 0Q101 140 136 0', '#194935', 4) +
          plant(46, 45, 1.1, '#136c41', '#0b543b') +
          leaf(85, 0, 1, 143, '#39844a') +
          leaf(48, 4, 1.25, 175, '#1c7046'),
      );
      front += flower(72, 203, 1.45, '#ff6661') + flower(94, 219, 0.75, '#ffb34e') + flower(334, 205, 1.2, '#ff8086');
    }
    front +=
      plant(12, 244, 0.91, dark, '#175d42') +
      plant(385, 251, 0.98, dark, '#236949') +
      plant(58, 263, 0.57, dark, '#0c4535') +
      plant(323, 257, 0.52, dark, '#145342');
  }
  if (habitat === 'reef') {
    bg +=
      repeat(8, (j) => path(`M${j * 60} 0l-98 222h${j % 2 ? 44 : 14}L${j * 60 + 9} 0`, '#d0fff622')) +
      repeat(7, (j) => line(`M0 ${j * 6}q42 -10 88 0t94 0t110 0t113 0`, '#ceffff42', 2));
    bg += mirror(path('M0 105Q70 110 80 151L170 208H0Z', '#137796') + plant(24, 194, 1.19, '#10577c', '#087186'));
    const coral = (x, y, s, c) =>
      group(
        x,
        y,
        s,
        line('M0 0V-50M0 -18Q-23 -20 -21 -52M0 -37Q22 -35 19 -71M-20 -34L-32 -44V-61M17 -51L32 -59V-74', c, 9),
      );
    front +=
      coral(61, 231, 1.1, '#fd7978') +
      coral(338, 215, 0.94, '#ffaf5d') +
      plant(386, 258, 0.97, '#344994', '#213e78') +
      plant(4, 260, 0.8, '#184980', '#25427c');
    bg +=
      repeat(
        14,
        (j) =>
          `<circle class="reef-bubble" cx="${j % 2 ? 60 + j * 4 : 344 - j * 4}" cy="${44 + ((j * 39) % 128)}" r="${3 + (j % 5)}" fill="#ffffff15" stroke="#cbffff8a" stroke-width="1.5"/>`,
      ) +
      repeat(4, (j) =>
        group(
          275 + j * 24,
          69 + Math.sin(j * 4) * 12,
          0.5 + j * 0.08,
          path('M-14 0Q-3 -12 8 -3L15 -9V9L8 3Q-3 12 -14 0', '#075b80', 'class="reef-fish"'),
        ),
      );
  }
  if (habitat === 'alps' || habitat === 'snow') {
    if (habitat === 'snow')
      bg +=
        grad('boreal' + id, ['#5dffdd00', '#5dffdd88', '#a3fdd000']) +
        path('M0 13Q85 120 232 35T400 46V111Q360 40 217 111T0 75Z', url('boreal')) +
        dot(305, 52, 22, '#fff7ce') +
        dot(315, 44, 21, '#344f80');
    else
      bg += dot(286, 79, 34, '#ffefae') + repeat(3, (j) => line(`M${20 + j * 122} ${56 + j * 9}h65`, '#ffeed054', 4));
    const peak = (x, y, s, c) =>
      group(
        x,
        y,
        s,
        path('M-142 151L-45 44L-33 42L0 0L34 30L41 49L142 151Z', c) +
          path(
            'M0 0L-33 42L-45 44L-69 72L-32 58L-27 70L1 39L25 63L31 50L60 68L41 49L34 30Z',
            habitat === 'snow' ? '#c5efff' : '#ffe3bd',
          ) +
          path('M0 0L21 80L-8 128L142 151L41 49L34 30Z', '#28355644'),
      );
    bg +=
      peak(81, 46, 1.13, mid) +
      peak(331, 79, 0.96, mid) +
      peak(20, 99, 0.9, dark) +
      path('M0 145Q67 130 182 194Q318 125 400 143V230H0', habitat === 'snow' ? '#a1cce3' : '#586867');
    bg += mirror(repeat(6, (j) => pine(6 + 20 * j, 194 + 3 * j, 1.16 - j * 0.14, dark)));
    front += mirror(pine(11, 237, 1.52, habitat === 'snow' ? '#183453' : '#24353c') + pine(40, 244, 0.94, dark));
    if (habitat === 'alps')
      front +=
        plant(61, 240, 0.42, '#556344', '#364c44') +
        flower(78, 225, 0.7, '#fffbd7') +
        flower(94, 229, 0.5, '#ffae79') +
        flower(336, 216, 0.7, '#ffe899');
    else
      front +=
        mirror(oval(32, 235, 70, 19, '#c7e9fd') + oval(7, 226, 52, 20, '#f1ffff')) +
        repeat(48, (j) => dot((j * 71) % 400, (j * 37) % 244, 1 + (j % 3) * 0.5, '#ffffffaa'));
  }
  if (habitat === 'cave') {
    bg +=
      path('M0 0H400V116L334 86L268 52Q217 25 162 47L0 117Z', dark) +
      repeat(12, (i) => group(i * 35, 18, 1, path('M-16 0L-4 27L0 ' + (42 + i * 31 % 57) + 'L8 16L13 0Z', dark))) +
      path('M0 127L92 86L144 113L212 137L321 100L400 111V206H0Z', mid) +
      path('M133 108L169 120L175 171L126 168Z', '#99eeff') +
      path('M0 155Q171 161 400 150V219H0Z', '#43b9cf') +
      oval(152, 163, 42, 4, '#aaffff');
    front += cluster(136, 215, 1.4, 17) + cluster(380, 223, 1.6, -19);
  }
  if (habitat === 'savanna') {
    const acacia = group(
      0,
      0,
      1,
      path('M-8 0L-3 -56L-34 -89L-4 -70L1 -98L6 -69L40 -94L6 -55L10 0Z', dark) +
        oval(0, -95, 65, 16, dark) +
        oval(-28, -87, 55, 12, dark) +
        oval(42, -90, 45, 11, dark),
    );
    bg +=
      dot(265, 95, 50, '#fff6b8') +
      path('M0 140Q82 117 181 155T400 130V235H0Z', mid) +
      group(39, 194, 1.12, acacia) +
      group(346, 182, 0.68, acacia);
    front += mirror(plant(11, 239, 0.87, dark, '#a56533') + plant(55, 260, 0.55, '#ac6032', '#edb948'));
  }
  const glints = [
    [110, 78, 16],
    [290, 121, 18],
    [105, 155, 8],
    [255, 51, 10],
    [82, 132, 11],
    [312, 85, 7],
    [278, 169, 9],
    [130, 43, 7],
  ];
  const lilyPad = habitat === 'jungle'
    ? path('M87 204Q116 171 201 189Q275 166 321 204Q282 231 204 222L216 204L177 221Q108 224 87 204', '#469d42')
      + line('M93 204Q203 192 311 204', '#a2d954', 2)
    : '';
  const sparkle = path('M10 0Q11 11 20 12Q11 13 10 24Q9 13 0 12Q9 11 10 0', '#fff4b1');
  return `<svg class="fs-landscape" viewBox="0 0 400 274" preserveAspectRatio="xMidYMid ${prefix ? 'slice' : 'meet'}" aria-hidden="true">
    <defs>${defs}</defs>
    <rect width="400" height="274" fill="${url('sky')}"/>
    ${bg}${oval(200, 136, 155, 152, url('halo'))}
    ${oval(200, 251, 242, 65, url('ground'))}${lilyPad}
    ${prefix ? '' : oval(200, 208, 75, 10, '#09263544') + oval(200, 207, 48, 7, '#09263555')}
    ${front}
    <g class="fs-glints">
      ${glints.map(([x, y, d]) => group(x, y, d / 20, sparkle)).join('')}
      ${repeat(29, j => dot((j * 67 + 11) % 400, 35 + ((j * 41) % 186), 1 + (j % 3) * 0.5, '#fffac09a'))}
    </g>
  </svg>`;
}
