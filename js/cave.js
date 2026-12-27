import { cluster, glint } from './gems.js';
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const oval = (x, y, w, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const at = (x, y, s, art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
const glow = (x, y, w, h = w) => oval(x, y, w, h, 'url(#bloom)');
function stone(x, y, w, h, c = '#483671', top = '#8f78bc') {
  return (
    oval(x, y + h * 0.46, w * 1.1, h * 0.5, '#14184355') +
    oval(x, y, w, h, c) +
    oval(x - w * 0.1, y - h * 0.39, w * 0.83, h * 0.52, top) +
    oval(x - w * 0.4, y - h * 0.62, w * 0.25, h * 0.11, '#ffecff57')
  );
}
function spire(x, y, w, h, c) {
  return at(
    x,
    y,
    1,
    `<g transform="scale(${w / 20} ${h / 60})">` +
      path('M-16 0 Q-8 9 -7 22L-2 57Q0 63 2 58L7 22Q9 5 17 0Z', c) +
      path('M1 56L3 15L12 3L7 23Z', '#ddb5ff39') +
      path('M-7 14L-1 35L-2 49Z', '#180f5736') +
      '</g>',
  );
}
function ribbon(x, y, s) {
  return at(
    x,
    y,
    s,
    path('M-24 0Q-16 5 -19 44L-21 94Q-11 110 -26 144H28Q12 123 17 93L13 28Q10 1 21 0Z', 'url(#stream)') +
      path('M-18 2L-15 80L-20 142H-12L-11 5ZM8 0L13 142H18L10 3Z', '#ddfffda9') +
      many(8, (i) => oval(-25 + i * 7, 142 + 3 * Math.sin(i * 4), 10, 6, '#a8fffbc4')) +
      oval(0, 148, 44, 3, '#dafffa94'),
  );
}
function drops(x, y, k) {
  return at(
    x,
    y,
    k,
    `<g class="fall-gem">${path('M0 0Q-9 13 0 14Q10 14 0 0', '#8bf9ff')}${oval(-1, 9, 1.3, 2.4, '#fff')}</g><ellipse class="cave-ring" cy="111" rx="25" ry="4" stroke="#adfaff" fill="none" stroke-width="1.5"/>`,
  );
}
export function cave() {
  const definitions = [
    ['caveAir', '574289 bd96ee ffd9cf 87e4fc'],
    ['peach', 'fffad9 ffe9f900', true],
    ['bloom', 'fbd5ffab c276ff00', true],
    ['stream', 'a2f9fa 5ac5ed c1fffa'],
    ['lagoon', '85eff3 3aaac4 3c478b 291d56'],
    ['aqua', 'cafff9 69ebf700', true],
    ['rocky', 'c6acee 7b64a3 433276'],
  ];
  const air =
    path('M0 0H390V420H0Z', 'url(#caveAir)') +
    oval(212, 202, 183, 181, 'url(#peach)') +
    path('M0 0H390V290L304 265Q331 121 227 103Q114 71 87 252L0 281Z', '#8765bb') +
    path('M0 0H390V232L354 254Q343 92 268 81Q144 21 79 174L54 252L0 297Z', '#604a9d') +
    many(16, (i) =>
      spire(i * 26, 44 + Math.sin(i * 0.65) * 16, 22, (i >= 6 && i <= 9 ? 24 : 44) + ((i * 53) % 65), '#7558b0'),
    ) +
    path('M0 0H390V231L365 208Q368 171 324 122Q297 23 190 70Q142 37 86 136L18 186L0 179Z', '#443770') +
    path('M0 267L94 185L138 185L147 209L192 222L211 241L287 214L330 220L390 242V315H0Z', '#7e6fb9') +
    path('M0 249L142 220L212 259L307 226L390 250V297H0Z', '#55569d') +
    path('M161 81L201 67L138 272L44 300ZM225 72L239 78L176 282L155 269Z', '#ffe3fc29');
  const bank =
    path('M0 0H390V103Q320 113 282 62Q242 21 170 57Q135 57 112 89L0 133Z', '#37285f') +
    many(13, (i) =>
      spire(
        6 + i * 32,
        7 + [62, 40, 44, 21, 0, -4, 4, 0, 1, 7, 30, 31, 42][i],
        24,
        (i >= 5 && i <= 8 ? 13 : 33) + ((i * 37) % 57),
        '#392b64',
      ),
    ) +
    path('M0 55Q65 67 72 125L109 157L106 173L87 195L88 241L118 263L0 308Z', '#51468a') +
    path('M390 48L328 115L321 137L283 151L292 208L272 258L390 293Z', '#4a397b') +
    path('M390 92Q332 124 259 144L272 201L306 237L355 257L390 223Z', '#5b4596') +
    path('M347 129L314 151L340 219L357 163Z', '#8261ae') +
    stone(299, 144, 48, 13, '#523c87', '#9371b5') +
    ribbon(284, 140, 0.85) +
    ribbon(309, 143, 0.8) +
    stone(70, 199, 44, 11) +
    ribbon(93, 195, 0.48) +
    path('M0 254Q193 268 390 251V420H0Z', 'url(#lagoon)') +
    oval(196, 286, 154, 40, 'url(#aqua)') +
    oval(280, 268, 62, 7, '#adfff995') +
    many(67, (i) =>
      oval(
        (i * 137) % 395,
        261 + i * 1.95,
        3 + ((i * 11) % 24),
        0.6 + (i % 3) * 0.44,
        ['#a0fff882', '#dfafff55', '#39378645', '#4aece989'][i % 4],
      ),
    ) +
    many(16, (i) => oval(327 + Math.sin(i * 3) * 6, 293 + i * 2.7, 23 - i, 0.95, '#edafffa6')) +
    oval(279, 271, 39, 2, '#eeffff') +
    stone(332, 295, 54, 10) +
    cluster(336, 284, 0.85, 6) +
    glow(334, 250, 57) +
    stone(65, 279, 42, 10) +
    cluster(58, 270, 0.65, -7) +
    many(12, (i) => oval(64 + Math.sin(i * 4) * 7, 285 + i * 4, 17 - i, 0.95, '#dbadff70'));
  const shore =
    path('M0 0H390V56Q345 125 279 51Q216 -4 150 41Q44 77 63 168Q6 207 55 252L0 293Z', '#291f52') +
    path('M390 14Q365 9 359 107L339 158L372 198L366 245L390 275Z', '#201d45') +
    spire(48, 64, 35, 135, '#281f50') +
    spire(97, 48, 17, 68, '#312659') +
    spire(320, 61, 24, 112, '#261e51') +
    path('M0 347Q100 337 212 354T390 322V420H0Z', 'url(#rocky)') +
    stone(21, 346, 45, 19) +
    stone(359, 350, 55, 23) +
    cluster(26, 330, 1.2, -4) +
    cluster(360, 332, 1.15, 12);
  const perch =
    path('M-26 218Q-14 145 77 138Q159 126 222 140Q375 129 419 204L427 256H-35Z', 'url(#rocky)') +
    path('M-15 184Q68 101 282 142Q368 138 403 182Q302 157 204 178Q69 158 -15 184', '#b79cde') +
    path('M-28 210Q76 157 148 178Q244 194 365 162L423 224L397 267H-10Z', '#675493') +
    path('M4 208L123 185L65 233L0 244ZM322 188L365 212L301 245Z', '#423d73') +
    many(26, (i) => oval((i * 137) % 394, 149 + ((i * 29) % 54), 1 + (i % 5), 0.7 + (i % 2), '#efe0ff61')) +
    stone(51, 184, 39, 14) +
    stone(360, 186, 41, 18) +
    stone(307, 186, 19, 7);
  const land =
    glow(39, 106, 82) +
    cluster(31, 170, 1.59, 14) +
    cluster(3, 164, 0.74, 12, 'clear') +
    stone(31, 180, 28, 12) +
    glow(35, 119, 35);
  const sideArt =
    glow(363, 116, 82) +
    cluster(368, 164, 1.28, -17) +
    cluster(316, 176, 0.57, 9, 'clear') +
    stone(363, 182, 30, 11) +
    glow(356, 123, 49);
  const rim =
    cluster(-4, 222, 1.02, 25) + cluster(385, 221, 0.91, -18) + stone(43, 213, 50, 12) + stone(353, 219, 55, 17);
  // Carry the highlights with their own rock when the home scene makes room for friends.
  const markerLife =
    at(43, 60, 1, '<circle class="charge" r="39" fill="url(#bloom)"/>') +
    glint(43, 60, 8, 0.6) +
    glint(28, 145, 5, 1.25);
  const mateLife =
    at(330, 84, 1, '<circle class="charge" style="animation-delay:-2.3s" r="32" fill="url(#bloom)"/>') +
    glint(330, 84, 8, 1.9) +
    glint(318, 157, 6, 2.65) +
    glint(357, 129, 4, 0.9);
  const bits = many(18, (i) => oval(7 + i * 22, (i * 71) % 162, 1 + (i % 3) * 0.58, 1 + (i % 3) * 0.58, '#fff6b8bf'));
  const life =
    drops(97, 116, 1.34) +
    drops(320, 174, 0.85) +
    glint(333, 226, 6, 0.45) +
    glint(58, 226, 7, 1.8) +
    many(8, (i) =>
      at(
        284 + (i % 2 ? 8 : -6),
        161 + ((i * 19) % 72),
        1,
        '<rect class="mist-streak" x="-1.5" y="0" rx="1.5" width="3" height="15" fill="#ecffff" style="animation-delay:-' +
          i * 0.27 +
          's"/>',
      ),
    ) +
    many(7, (i) =>
      at(76 + i * 39, 265 + ((11 * i) % 46), 1, '<ellipse class="shine" rx="18" ry="1.8" fill="#c6fffe"/>'),
    );
  return { definitions, markerLife, mateLife, air, bank, shore, perch, land, sideArt, rim, bits, waterLife: life };
}
