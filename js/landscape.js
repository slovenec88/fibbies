const manyZen = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
let forestId = 0;
function forest() {
  const key = 'meadow' + ++forestId;
  function shrub(x, y, s, c) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-55 0C-65 -28 -44 -37 -30 -35C-26 -80 35 -77 34 -30C55 -34 64 -17 59 0Z"/></g>`;
  }
  function tree(x, y, s, shade, c) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><g stroke="${shade}" fill="none" stroke-linecap="round"><path stroke-width="13" d="M0 0 Q7 -90 -4 -179"/><path stroke-width="6" d="M0 -49 Q4 -77 42 -115 M2 -94 L-36 -141"/></g>${shrub(-4, -110, 1.26, c) + shrub(36, -94, 0.62, c) + shrub(-30, -103, 0.8, c) + shrub(6, -143, 0.9, '#d7eb9255')}</g>`;
  }
  function leaf(x, y, s, a, c) {
    return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0Q-25 -37 0 -59Q23 -34 0 0" fill="${c}"/><path d="M0 -2V-38" stroke="#fff9cd" stroke-opacity=".42" stroke-width="2"/></g>`;
  }
  const flower = (x, y, k, c) =>
    `<g transform="translate(${x} ${y}) scale(${k})">${manyZen(5, (i) => `<ellipse cy="-4" rx="3" ry="4" transform="rotate(${i * 72})" fill="${c}"/>`)}<circle r="2.8" fill="#ffb135"/></g>`;
  return `<svg class="zen-bg" viewBox="0 0 360 400" preserveAspectRatio="none" aria-hidden="true">
<defs><linearGradient id="${key}" x2="0" y2="1"><stop stop-color="#b5e7cc"/><stop offset=".42" stop-color="#f6f7ce"/><stop offset=".78" stop-color="#fff3ba"/><stop offset="1" stop-color="#daf09e"/></linearGradient><radialGradient id="${key}glow"><stop stop-color="#fffce1"/><stop offset="1" stop-color="#fffce1" stop-opacity="0"/></radialGradient></defs>
<rect width="360" height="400" fill="url(#${key})"/>
<circle cx="238" cy="106" r="115" fill="url(#${key}glow)"/><circle cx="238" cy="106" r="37" fill="#fffde1"/>
<path d="M-5 112Q19 96 48 104Q65 75 110 107L176 112ZM210 127Q248 117 271 119Q303 97 370 128Z" fill="#fffef0" opacity=".66"/>
<path d="M0 168Q52 106 120 165T253 175Q309 130 360 156V306H0Z" fill="#bedfab"/>
<path d="M0 226Q49 152 160 204T360 167V277H0Z" fill="#9ad0a1"/>
${manyZen(23, (i) => shrub(i * 18, 260, 0.4 + 0.53 * (1 + Math.sin(i * 42)) * 0.5, '#83c497'))}
<path d="M0 251Q95 238 360 248V342H0Z" fill="#ade3c3"/>
<path d="M0 251L194 255L90 259L232 261M222 275H290M84 280H148M153 284H225M229 268H258" stroke="#fffcd6" fill="none" stroke-linecap="round" stroke-width="2" opacity=".82"/>
${tree(310, 258, 0.67, '#7cb48c', '#8ec88a') + tree(49, 244, 0.82, '#77ad74', '#87c57a') + tree(344, 286, 1.24, '#518455', '#57a875') + tree(2, 286, 1.43, '#53885a', '#5ead70')}
<path fill="#91d287" d="M0 249Q156 322 360 260V400H0Z"/><path fill="#d0ed94" d="M0 314Q190 272 360 322V400H0Z"/>
${shrub(-5, 311, 0.94, '#64b26b') + shrub(369, 307, 1.25, '#58a972') + shrub(42, 307, 0.4, '#86cd71')}
<ellipse cx="176" cy="354" rx="179" ry="39" fill="#edfac0" opacity=".68"/>
<path d="M0 338 Q94 402 193 390T360 343V400H0Z" fill="#8bc977"/>
${[0, 1].map((j) => `<g transform="${j ? 'translate(360 5) scale(-1 1)' : ''}">${leaf(13, 399, 1.65, -9, '#317c58') + leaf(12, 397, 1.25, 28, '#489962') + leaf(33, 407, 1.08, 60, '#6db053') + leaf(49, 411, 0.72, 17, '#307f51') + flower(37, 377, 1.25, '#fff9d1') + flower(24, 363, 0.82, '#ffc399') + flower(76, 391, 0.75, '#fffae4') + flower(67, 310, 0.52, '#fff6b8') + flower(55, 314, 0.65, '#fffde0')}</g>`).join('')}
${manyZen(13, (i) => `<circle class="pollen" cx="${14 + ((i * 137) % 334)}" cy="${92 + ((i * 77) % 224)}" r="${1 + (i % 3) * 0.55}" style="animation-delay:-${i * 0.84}s" fill="#ffffdd"/>`)}</svg>`;
}

// Sky, horizon, haze, surface, figure, far limbs, foliage and accent.
const places = {
  evening: ['#956caf', '#ffaba6', '#ffe9b0', '#ffdcbd', '#51294d', '#aa576b', '#99639c', '#5a2e68'],
  before: ['#9bd7bd', '#fffbd4', '#daefb8', '#daf1db', '#123e34', '#497857', '#88c47b', '#236345'],
  after: ['#b1e6d4', '#cff2c8', '#ffffce', '#e8f4dc', '#104834', '#427c60', '#69bf89', '#186445'],
  quick: ['#94d7cb', '#d3f2af', '#ffe8a6', '#def4c4', '#103e39', '#43866a', '#62b776', '#23674a'],
  strength: ['#91c9df', '#e3f7ef', '#ffeeb9', '#daeef2', '#163c4e', '#51728b', '#4c9f8b', '#275b64'],
  hiit: ['#82d4e4', '#fff0c1', '#ffdaa5', '#d7f0ed', '#143952', '#3b6a78', '#7bcac4', '#086775'],
  breath: ['#4c4786', '#a498d1', '#f5c2ce', '#efe8ff', '#322d62', '#664680', '#a796da', '#644281'],
};

export const environment = (r) => (r.hiit ? 'hiit' : r.cat);
export function setLandscape(host, zone, paletteHost = host) {
  const palette = places[zone];
  paletteHost.dataset.zen = zone;
  ['paper', 'ink', 'far', 'soft', 'dark'].forEach((a, i) =>
    paletteHost.style.setProperty('--zen-' + a, palette[i + 3]),
  );
  host.querySelector('.zen-bg')?.remove();
  host.insertAdjacentHTML('afterbegin', landscape(zone));
}
function landscape(z) {
  if (z === 'after') return forest();
  const [sky, air, haze, paper, ink, far, soft, dark] = places[z],
    id = 'view' + ++forestId;
  const many = manyZen;
  const path = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
  const dot = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
  const ellipse = (x, y, w, h, c, o = 1) =>
    `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" opacity="${o}"/>`;
  const wrap = (x, y, s, shape, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${shape}</g>`;
  const mirrored = (shape) => '<g transform="translate(360 0) scale(-1 1)">' + shape + '</g>';
  const leaf = (x, y, a, l, c) =>
    wrap(x, y, l, path('M0 0Q-25 -22 0 -54Q23 -30 0 0', c) + path('M0 0L1 -40L-2 -10Z', '#fffddd', 0.35), a);
  const pine = (x, y, s, c) =>
    wrap(x, y, s, path('M-3 0H3V-17H27L13 -42H22L10 -63H17L0 -103L-17 -63H-10L-22 -42H-13L-27 -17H-3Z', c));
  const daisy = (x, y, s, c) =>
    wrap(x, y, s, many(5, (i) => wrap(0, 0, 1, ellipse(0, 5, 4, 5, c), i * 72)) + dot(0, 0, 3.8, '#ffb434'));
  const cloud = (x, y, s) => wrap(x, y, s, path('M0 0Q8 -8 19 -8Q35 -38 60 -16Q80 -18 88 -6L120 0Z', '#fffdf3', 0.62));
  const rays = (x, y, s) => dot(x, y, s * 2.35, 'url(#' + id + 'sun)') + dot(x, y, s, '#fffada');
  const mist = (y, c) => path('M0 ' + y + 'q62 -75 175 -12T360 ' + (y - 49) + 'V350H0Z', c);
  const stars = many(28, (i) =>
    wrap(
      (i * 97 + 21) % 361,
      (i * 31 + 12) % 156,
      0.26 + (i % 4) * 0.11,
      '<g class="pollen">' + path('M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7', '#fff8cd') + '</g>',
    ),
  );
  const glints = (x, y, c) =>
    many(14, (i) => ellipse(x + Math.sin(i * 9) * 19, y + i * 4, 5 + Math.cos(i * 6.9) * 5 + i * 1.1, 1.3, c, 0.78));
  const birds = (x, y) =>
    many(3, (i) =>
      wrap(x + 20 * i, y + (i % 2) * 9, 0.6 + i * 0.1, path('M-11 -4Q-4 -5 0 0Q4 -6 11 -4Q5 -3 0 3Z', ink, 0.65)),
    );
  let scene = '',
    edge = '',
    grass = soft,
    land = paper;
  if (z === 'evening') {
    scene =
      stars +
      rays(251, 184, 54) +
      cloud(-27, 128, 1.4) +
      cloud(279, 156, 0.95) +
      birds(97, 116) +
      path('M0 146Q63 161 110 201T219 219L280 245H0Z', '#e8878c') +
      path('M0 186Q48 165 118 216T265 229Q327 189 360 189V282H0Z', '#be768f') +
      path('M0 236H360V337H0Z', '#ffb192') +
      glints(253, 239, '#fff6b8') +
      path('M0 206L61 240L122 249L0 265ZM360 201L319 230L288 235L360 249Z', '#996387') +
      many(9, (i) => pine(i * 9, 243, 0.46 + 0.32 * Math.cos(i * 0.5), '#966088')) +
      pine(7, 302, 1.65, '#744a73') +
      pine(40, 297, 0.91, '#855472') +
      pine(351, 286, 1.23, '#79496e');
    grass = '#b77f8b';
    land = '#ffd4a6';
    edge = leaf(7, 395, 12, 1.18, '#783e6e') + leaf(13, 404, 58, 1, '#b65577') + daisy(47, 380, 0.76, '#ffc3ac');
  } else if (z === 'before') {
    const trunk = (x, y, k, c, a) =>
      wrap(
        x,
        y,
        k,
        path('M-16 0Q-7 -29 -9 -125L-38 -175L-10 -141L-14 -340H5L6 -211L40 -252L6 -198L11 -31L20 0Z', c) +
          path('M0 -325Q-5 -148 3 -8L10 -3L5 -325Z', '#fffac2', 0.17),
        a,
      );
    const dew = (x, y, k) =>
      wrap(
        x,
        y,
        k,
        '<g class="dew">' +
          path('M0 -7C-2 -3 -5 0 -5 3A5 5 0 0 0 5 3Q5 0 0 -7', '#cef9ec', 0.92) +
          dot(-1.6, 1, 1.8, '#fff') +
          path('M-3 5Q2 7 4 2Q3 8 -3 5', '#77b6a6') +
          '</g>',
      );
    const moss = (x, y, k, c) =>
      wrap(x, y, k, ellipse(0, 0, 45, 19, c) + dot(-19, -11, 19, c) + dot(7, -14, 24, c) + dot(28, -7, 14, c));
    scene =
      many(12, (i) => trunk(i * 34, 267 + (i % 4) * 6, 0.67 + (i % 3) * 0.19, '#9bcbab', (i % 3) * 3 - 3)) +
      dot(219, 120, 176, 'url(#' + id + 'sun)') +
      mist(285, '#abcd95') +
      many(7, (i) => moss(58 * i, 274 + Math.sin(i * 12) * 16, 1.24, '#95c796')) +
      trunk(73, 284, 0.91, '#77ad8b', -5) +
      trunk(284, 267, 1, '#76a789', 4) +
      many(9, (i) => moss(i * 48, 10 + Math.cos(i) * 20, 1.75, '#80bd8d')) +
      ellipse(162, 244, 234, 32, '#fffed4', 0.24) +
      ellipse(216, 270, 240, 18, '#fffed4', 0.32) +
      trunk(326, 322, 1.45, '#4e8c71', -4) +
      trunk(26, 330, 1.72, '#3f8069', 3) +
      many(6, (i) => moss(i * 67, 27 + Math.cos(i) * 43, 1.37, '#549f74')) +
      moss(18, 115, 1.38, '#65aa72') +
      moss(335, 98, 1.45, '#6cae76') +
      dot(242, 68, 155, 'url(#' + id + 'sun)') +
      path('M202 12L241 0L106 315H-16Z', '#fffac6', 0.23) +
      path('M257 0H280L196 290H133Z', '#ffffda', 0.27) +
      path('M180 44H194L72 287H41Z', '#fffddb', 0.25) +
      many(6, (i) => moss(i * 74, 318 - (i % 5 === 0 ? 29 : 0), 1.2, i % 5 === 0 ? '#62a36c' : '#a3d284')) +
      many(14, (i) => dot((i * 71) % 347, 99 + ((i * 61) % 206), 2 + (i % 4), '#fffee3', 0.47));
    grass = '#86c37a';
    land = '#ddedab';
    edge =
      leaf(7, 392, 3, 1.4, '#33846a') +
      leaf(13, 392, 43, 1.15, '#58a35f') +
      leaf(24, 404, 76, 1.03, '#216d56') +
      leaf(46, 407, 27, 0.62, '#458c54') +
      dew(11, 342, 0.87) +
      dew(36, 359, 0.74) +
      dew(55, 389, 0.6) +
      daisy(80, 385, 0.67, '#ffffe4') +
      dew(49, 307, 0.51);
  } else if (z === 'strength' || z === 'hiit') {
    const open = z === 'hiit';
    const wave = (x, y, k, delay) =>
      wrap(
        x,
        y,
        k,
        `<g class="rolling" style="animation-delay:-${delay}s">` +
          path('M0 26Q57 26 85 8Q115 -10 136 10Q123 9 115 17Q108 27 168 26Z', '#39a9ae') +
          path('M23 23Q59 21 86 5Q116 -13 138 11Q130 8 118 16Q124 4 100 8Q65 26 23 23', '#f5ffef') +
          dot(128, 0, 2, '#fff') +
          dot(137, 4, 1.4, '#fff') +
          '</g>',
      );
    const cove = (x, y, k) =>
      wrap(
        x,
        y,
        k,
        path('M-6 7V-75Q22 -55 46 -54Q70 -52 78 -14L134 0Z', '#81978b') +
          path('M-4 -80Q8 -62 52 -59Q78 -56 80 -24Q55 -39 2 -38Z', '#5a9e71') +
          path('M3 -32L12 -28L8 4H0ZM43 -29L58 -20L80 0H54Z', '#afbb9d') +
          path('M36 -48L44 -87H48L43 -47Z', '#865f49') +
          ellipse(45, -85, 32, 14, '#347959') +
          ellipse(27, -80, 24, 9, '#347959') +
          ellipse(55, -92, 21, 6, '#519d62'),
      );
    const sea = id + 'sea';
    scene =
      `<defs><linearGradient id="${sea}" x2="0" y2="1"><stop stop-color="${open ? '#3385aa' : '#528fa3'}"/><stop offset=".53" stop-color="${open ? '#5ccbc8' : '#7fcdbf'}"/><stop offset="1" stop-color="#cdf2d4"/></linearGradient></defs>` +
      rays(open ? 266 : 92, open ? 116 : 121, open ? 38 : 29) +
      cloud(-29, open ? 100 : 139, 1.22) +
      cloud(258, open ? 166 : 102, 0.98) +
      birds(open ? 83 : 229, 90) +
      (open ? '' : path('M70 208 Q131 170 166 188T267 196L360 210Z', '#97bdc0')) +
      path('M0 206H360V335H0Z', 'url(#' + sea + ')') +
      glints(open ? 266 : 93, 210, '#fffbc8') +
      many(22, (i) => ellipse((i * 91 + 22) % 360, 215 + ((i * 13) % 70), 4 + ((i * 19) % 18), 0.95, '#fffde9', 0.62)) +
      (open
        ? wave(-24, 239, 0.99, 0) + wave(166, 242, 1.16, 2.1) + wave(49, 264, 0.87, 3.8)
        : cove(0, 218, 1) + mirrored(cove(0, 224, 0.8))) +
      path('M0 290Q80 273 175 291T360 272V405H0Z', open ? '#ffcf90' : '#efd4ab') +
      '<g class="wash">' +
      path('M0 277Q90 268 180 282T360 263V284Q256 320 178 295T0 298Z', '#b0e8d9') +
      path('M0 295Q96 263 176 292T360 279V287Q272 327 176 299T0 301Z', '#fffbe7') +
      '</g>' +
      path('M0 332Q124 293 360 311V410H0Z', open ? '#ffe9b6' : '#fff0cb') +
      ellipse(173, 353, 159, 30, '#fff8d9', 0.52) +
      many(25, (i) => ellipse((i * 79) % 362, 372 + ((i * 33) % 29), 1 + (i % 3), 1.4, '#c38f5b', 0.42));
    edge = open
      ? leaf(13, 404, -9, 1.05, '#578973') +
        leaf(17, 403, 32, 1.11, '#76aa69') +
        leaf(21, 400, 65, 0.72, '#43936d') +
        wrap(64, 386, 0.74, path('M0 -13L4 -4L14 -4L6 3L8 13L0 7L-9 12L-6 3L-14 -4L-4 -4Z', '#f78e62'), 21)
      : ellipse(14, 396, 47, 19, '#819184') +
        ellipse(12, 382, 32, 11, '#a8b5a1') +
        ellipse(66, 396, 17, 7, '#95a79c') +
        leaf(12, 396, 9, 1.04, '#3f845a') +
        leaf(18, 396, 55, 0.86, '#72aa69') +
        daisy(41, 378, 0.7, '#fffade');
  } else if (z === 'quick') {
    const bamboo = (x, y, s, a, c) =>
      wrap(
        x,
        y,
        s,
        many(6, (i) => `<rect x="-7" y="${-i * 65 - 63}" width="14" height="62" rx="4" fill="${c}"/>`) +
          many(3, (i) =>
            wrap(1, -60 - i * 105, 0.8, leaf(0, 0, 53, 0.9, c) + leaf(0, 0, 83, 0.75, c) + leaf(0, 0, -38, 0.95, c)),
          ),
        a,
      );
    scene =
      rays(207, 134, 40) +
      mist(224, '#9bce96') +
      mist(278, '#84c199') +
      path('M0 253Q144 266 360 239V342H0Z', '#bde8cc') +
      glints(183, 257, '#efffd6') +
      bamboo(71, 287, 0.92, -5, '#8cbc72') +
      bamboo(313, 288, 1.1, -3, '#77b875') +
      bamboo(11, 333, 1.27, 3, '#409565') +
      bamboo(339, 321, 1.19, 7, '#428762') +
      bamboo(310, 330, 0.68, 10, '#4e9f65');
    land = '#d8efad';
    edge =
      leaf(20, 381, -10, 1.4, '#258359') +
      leaf(37, 387, 38, 0.96, '#548e46') +
      ellipse(34, 390, 34, 11, '#506c63') +
      ellipse(32, 375, 24, 8, '#729989') +
      ellipse(37, 363, 14, 6, '#a7cbb2');
  } else {
    scene =
      stars +
      rays(300, 106, 23) +
      mist(208, '#8a85bc') +
      mist(253, '#766e9e') +
      path('M0 243H360V400H0Z', '#938bc2') +
      glints(297, 250, '#ffe6c1') +
      pine(12, 276, 1.66, '#534f8b') +
      pine(340, 280, 1.51, '#61578d') +
      many(28, (i) => ellipse((43 * i) % 360, 319 + ((i * 15) % 91), 11 + (i % 6) * 3, 1.2, '#d7c7f5', 0.6));
    edge = ellipse(38, 370, 38, 10, '#504c84') + daisy(30, 357, 1.8, '#ffd6df') + leaf(6, 396, 18, 1.4, '#423e73');
  }
  const floor = ['hiit', 'strength', 'breath'].includes(z)
    ? ''
    : path('M0 273Q174 328 360 274V400H0Z', grass) +
      path('M0 327Q165 276 360 329V400H0Z', land) +
      ellipse(180, 356, 162, 28, '#fffee6', 0.38) +
      path('M0 363Q141 422 360 368V400H0Z', grass);
  return `<svg class="zen-bg" viewBox="0 0 360 400" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".42" stop-color="${air}"/><stop offset=".7" stop-color="${haze}"/></linearGradient><radialGradient id="${id}sun"><stop stop-color="#fffadf"/><stop offset="1" stop-color="#fffadf" stop-opacity="0"/></radialGradient></defs><rect width="360" height="400" fill="url(#${id})"/>${scene + floor + edge + mirrored(edge)}${many(10, (i) => `<circle class="pollen" cx="${(i * 131 + 21) % 354}" cy="${((58 * i) % 220) + 84}" r="${(i % 3) + 1}" fill="#ffffcd" style="animation-delay:-${i * 0.57}s"/>`)}</svg>`;
}
