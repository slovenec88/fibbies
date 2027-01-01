// Illustrated growth for Originals. Fragments have no IDs and can be shared across views.
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const dot = (x, y, r, c, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;
const at = (x, y, k, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
const both = (s) => s + '<g transform="translate(120 0) scale(-1 1)">' + s + '</g>';
const gold = '#ffd65c',
  light = '#fff9cb',
  white = '#fffcff',
  pink = '#ff8ba6';
const star = (x, y, k = 1, c = light) => at(x, y, k, 0, path('M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9', c));
const leaf = (x, y, k, a, c = '#239766') =>
  at(x, y, k, a, path('M0 0C-9 -4 -10 -17 0 -24C11 -17 9 -3 0 0', c) + line('M0 -1V-16', '#ffffff88', 1.8));
const disk = (x, y, k) =>
  dot(x, y, 7 * k, '#ec9046') + dot(x, y - 1, 6 * k, gold) + dot(x - 2 * k, y - 3 * k, 2 * k, light);
const moon = (x, y, k) => at(x, y, k, -20, path('M3 -12A12 12 0 1 0 11 6A10 10 0 0 1 3 -12', gold));
const petal = (x, y, k, a, c) =>
  at(x, y, k, a, path('M0 0C-12 -6 -6 -17 0 -22C6 -17 12 -6 0 0Z', c) + path('M0 -2Q-4 -8 0 -16L3 -5Z', '#fff7'));
const fan = (x, y, k, angles, c) => angles.map((a) => petal(x, y, k, a, c)).join('');
const mushroom = (x, y, k, a) =>
  at(
    x,
    y,
    k,
    a,
    line('M0 0v-13', light, 9) +
      path('M-16 -10C-18 -14 -8 -27 0 -27S18 -14 16 -10Q0 -6 -16 -10', '#f66778') +
      dot(-5, -19, 4, white) +
      dot(7, -14, 2.4, white),
  );
const illustrations = { postko: snail, bodica: hedgehog, zvizg: marmot, sapica: aviator,
  pljusk: elephant, senca: acacia, klobka: cat, mrak: bat,
  drsalka: skater, kakav: cocoa, skarja: crab, val: whale };
const cache = new Map();
export function ornament(id, n, sleeping = false) {
  const key = id + n + (sleeping ? 'z' : '');
  if (cache.has(key)) return cache.get(key);
  if (illustrations[id]) {
    const result = illustrations[id](n, sleeping);
    cache.set(key, result);
    return result;
  }
  let back = '',
    front = '';
  const b = n >= 2,
    c = n >= 3,
    d = n === 4;
  if (id === 'zelod') {
    front =
      line('M59 23Q63 14 55 10', '#8e542d', 7) +
      path('M25 42C28 4 91 5 95 42Q61 49 25 42', '#a35c3c') +
      path('M28 34Q37 11 63 16Q83 17 92 34Z', '#ca8153') +
      line('M30 38Q60 34 90 38', '#ffd897', 5) +
      both(path('M38 31l5 -7 5 7z', '#f8bf85'));
    if (b) front += leaf(59, 17, 0.92, 66);
    if (c) front += leaf(58, 16, 0.91, -56, '#72c354');
    if (d)
      back = both(
        leaf(32, 94, 1.55, -92) + leaf(28, 92, 1.49, -56, '#85c957') + leaf(26, 79, 1.45, -26) + disk(17, 92, 0.85),
      );
  }
  if (id === 'rosa') {
    front = dot(60, 35, 18 + 3 * n, '#1ea07c', 6) + dot(60, 33, 16 + 3 * n, '#5ed699', 4);
    if (b)
      front +=
        fan(60, 33, 0.73 + 0.14 * n, c ? [-58, -27, 0, 27, 58] : [-22, 0, 22], '#f7699e') +
        fan(60, 35, 0.76, [-41, 0, 41], '#ffc6dc');
    if (d)
      back = both(
        fan(32, 97, 1.63, [-90, -56, -24], '#ff94bf') + fan(31, 96, 1.14, [-73, -45], '#ffe8ed') + star(12, 46),
      );
    front += b
      ? disk(60, 34, 0.81)
      : path('M60 10C57 17 42 32 60 34C78 32 63 17 60 10', '#3ba2f2') + dot(57, 25, 2.7, white);
  }
  if (id === 'zvonko') {
    back = both(
      at(
        40,
        42,
        0.48 + 0.17 * n,
        -11,
        path('M-6 2C-36 -18 -6 -49 5 -34C-13 -32 -12 -15 5 -8Z', '#825167') +
          line('M-15 -19l8 -1M-12 -27l5 2', '#f9b17a', 3),
      ) + at(35, 47, 1, -57, petal(0, 0, 1.2, 0, '#98585e') + petal(0, 0, 0.8, 0, '#ffb8a2')),
    );
    if (b)
      front =
        line('M32 89Q60 101 88 89', '#e34a4e', 5) +
        at(
          60,
          95,
          1,
          0,
          dot(0, 8, 3, '#9b6331') + path('M-9 7C-6 4 -8 -6 0 -6S6 4 9 7Z', gold) + line('M-7 6H7', '#fff6a6', 3),
        );
    if (c) front += path('M47 36Q60 24 73 36Q66 36 58 48L57 41L50 45Z', light);
    front = dot(60, 92, 16, '#ffe9c3', 11) + front;
    if (d)
      front += both(leaf(44, 37, 0.8, -64, '#248c71') + leaf(39, 37, 0.65, -92, '#54c392') + star(102, 17, 0.86, gold));
  }
  if (id === 'planika') {
    front = b
      ? fan(60, 35, 0.5 + n * 0.22, c ? [-82, -43, 0, 43, 82] : [-47, 0, 47], '#dff4ff') +
        fan(60, 35, 0.76, [-62, -18, 18, 62], white) +
        disk(60, 34, 1)
      : leaf(58, 34, 0.86, -61, '#64c5ab') + dot(60, 27, 7, white, 10) + dot(62, 26, 3, '#e1efff', 6);
    if (c) back = both(leaf(36, 94, 1.63, -69, '#47bda5') + leaf(30, 89, 1.32, -38, '#9bf1db'));
    if (d)
      back += both(
        at(20, 86, 0.74, 0, fan(0, 0, 1, [0, 60, 120, 180, 240, 300], white) + disk(0, 0, 0.9)) + star(101, 25, 1.1),
      );
  }
  if (id === 'pika') {
    back = both(
      line('M49 25L45 4', '#c17536', 6) +
        dot(45, 4, b ? 8 : 5, '#974d35') +
        petal(35, 34, 1.3, -52, '#ee9239') +
        petal(35, 34, 0.9, -52, '#ffe190'),
    );
    front = both(dot(37, 76, 5, '#bc693a', 7) + dot(49, 92, 5, '#c87c44') + dot(40, 23, 3.8, '#ba6b3f'));
    if (b) front += path('M53 17Q60 14 68 17L66 25L57 27Z', '#b66136');
    if (c) front += leaf(84, 26, 0.93, 61) + leaf(84, 27, 0.81, 26, '#86bf3c');
    if (d)
      front += at(
        61,
        14,
        1,
        0,
        dot(0, -7, 11, '#3698ba', 8) +
          dot(4, -13, 8, '#5ee7da') +
          dot(7, -14, 2, '#262437') +
          path('M11 -14l7 3 -7 3Z', '#f78d39') +
          dot(-5, -6, 6, '#a9f6e5', 4),
      );
  }
  if (id === 'riko') {
    const r = 24 + 5 * n;
    back =
      Array.from({ length: 10 }, (_, i) =>
        at(
          60,
          64,
          1,
          i * 36,
          dot(0, -r + 6, 15, i % 2 ? '#de5633' : '#f77a35', 16) + dot(0, -r + 8, 12, '#ff9b40', 13),
        ),
      ).join('') + both(dot(35, 33, 11, '#ffca55') + dot(35, 33, 7, '#f77b58'));
    front = dot(60, 93, 18, '#fffada', 10) + path('M46 35Q62 19 75 37L67 36Q68 42 56 48L57 40L49 43Z', '#f87d2a');
    if (c) front += both(line('M28 79l10 3M30 85l7 -1', '#ad5931', 1.8));
    if (d)
      front += at(
        61,
        28,
        1,
        0,
        path('M-17 0L-21 -18L-8 -10L0 -23L8 -10L21 -18L17 0Z', gold) +
          line('M-16 -2H16', '#ffee9a', 4) +
          star(0, -11, 0.78, white),
      );
  }
  if (id === 'jurcek') {
    front = at(
      60,
      48,
      0.66 + n * 0.105,
      -5,
      path('M-49 -1C-44 -16 -22 -39 0 -39S44 -16 49 -1Q43 10 0 7Q-43 10 -49 -1', '#c53d65') +
        path('M-49 -1C-44 -16 -22 -39 0 -39S44 -16 49 -1Q0 -7 -49 -1', '#fa6468') +
        dot(-11, -25, 7, light, 6) +
        (b ? dot(12, -16, 8, light) + dot(-30, -12, 4, white) : '') +
        (c ? dot(31, -9, 4, white) + dot(5, -31, 3, white) : ''),
    );
    if (c) front += mushroom(30, 104, 0.82, -24) + mushroom(90, 104, 0.9, 18);
    if (d) front += mushroom(78, 16, 0.91, 12) + leaf(90, 27, 0.7, 50) + leaf(36, 24, 0.89, -45);
  }
  if (id === 'luna') {
    back = both(
      at(
        60,
        68,
        0.76 + 0.07 * n,
        0,
        path('M22 -3Q27 -44 58 -48Q73 -15 45 4Q68 41 35 47Q35 24 19 23Z', '#9463d9') +
          path('M25 -3Q35 -38 55 -41Q62 -11 37 4Z', '#c99eff') +
          dot(41, 21, 10, '#ec92ca', 14) +
          (b ? moon(45, -18, 0.8) : '') +
          (c ? star(41, 22, 0.86) + dot(51, -35, 2.3, light) : ''),
      ),
    );
    front = both(line('M52 35Q48 16 33 12', '#944386', 3.4) + dot(33, 12, 4.6, pink));
    if (d) front += moon(60, 30, 0.97) + both(star(14, 15, 0.9) + star(21, 101, 0.72, gold));
  }
  if (id === 'brli') {
    back = both(petal(35, 85, 0.78 + n * 0.23, -68, '#b4dffe') + petal(35, 83, 0.77 + n * 0.29, -34, '#cefcfe'));
    front = both(line('M51 36Q48 9 37 12', '#127870', 4) + dot(37, 12, 5, gold));
    front +=
      dot(60, 95, 9 + 3 * n, '#fff09377', 10) + dot(60, 94, 6 + 3 * n, gold, 9) + dot(60, 93, 4 + 2 * n, light, 6);
    if (b) front += both(dot(33, 76, 2.4, light) + dot(39, 82, 2, light) + dot(37, 12, 7, '#ffe96b99'));
    if (c) front += both(dot(37, 12, 10, '#ffe87277') + dot(37, 12, 5, light));
    if (d)
      front += both(star(11, 95, 1, gold) + star(22, 31, 0.85) + star(98, 99, 0.59, white)) + star(61, 94, 0.85, white);
  }
  if (id === 'svilka') {
    back = both(
      at(
        39,
        45,
        0.68 + n * 0.115,
        -42,
        path('M0 5C-21 -1 -14 -21 0 -34Q18 -8 0 5', '#815bc2') + petal(0, 0, 1, 0, '#d7c1ff'),
      ),
    );
    back += both(
      at(
        32,
        65,
        0.58 + n * 0.15,
        0,
        path('M0 -9Q-19 -9 -30 20L-18 17L-23 27L-10 24L-10 33L7 25Z', '#7953b9') +
          petal(-2, -4, 1.22, -123, '#a989eb') +
          petal(-1, 4, 1.15, -131, '#c399eb'),
      ),
    );
    front = both(path('M60 52Q40 50 32 35Q48 32 60 45Z', '#fff2e1'));
    if (b) front += moon(61, 27, 1.04);
    front = dot(60, 92, 20, '#a77bdd', 12) + front;
    if (c) front += both(path('M41 89l7 3 6 -3q-6 13 -13 0M51 97l9 3v5Z', white));
    if (d) front += both(star(16, 54, 1.2) + star(21, 85, 0.7) + star(42, 23, 0.71, white));
  }
  if (id === 'puhek') {
    back = both(
      at(
        38,
        49,
        0.86 + n * 0.09,
        -24,
        path('M-15 -4Q-15 -30 0 -40Q13 -26 15 0Z', '#f1fdff') + petal(0, -3, 1.15, 0, '#ffadbf'),
      ),
    );
    if (b)
      back += at(
        78,
        98,
        0.48 + n * 0.13,
        0,
        path('M0 5C28 15 57 -6 46 -37C37 -24 7 -39 0 5', '#aacefe') +
          path('M44 -2Q50 -17 46 -37Q40 -30 26 -29L33 -24L26 -20Z', white),
      );
    front = both(path('M33 53Q38 36 53 38L46 46Z', '#adcaef'));
    if (c) front += line('M34 91Q60 100 86 91', '#6e6de7', 10) + line('M34 89Q60 98 86 89', '#40d7cd', 4);
    if (d)
      front +=
        path('M77 91Q99 100 116 81L116 99Q96 108 77 98Z', '#8a79eb') +
        line('M82 95Q102 102 116 85', '#65e8d2', 4) +
        both(star(11, 36, 1) + star(37, 94, 0.65, white));
  }
  const result = { front, back };
  cache.set(key, result);
  return result;
}

// Each silhouette grows around the same face. Use local coordinates for small
// characters so we can tuck them beside, above or under the main Fibbie.
const ink = '#342440';
const smile = (x, y) => dot(x - 3.5, y, 1.55, ink) + dot(x + 3.5, y, 1.55, ink)
  + line(`M${x - 1.7} ${y + 2.8}q1.7 2.3 3.4 0`, ink, 1.25);
const heart = c => path('M0 5C-14 -4 -3 -9 0 -4C3 -9 14 -4 0 5', c);
const mail = (x, y, k, a) => at(x, y, k, a,
  path('M-13 -9H13V9H-13Z', '#89aee7') + path('M-12 -8H12V8H-12Z', white) +
  path('M-12 -8L0 4L12 -8Z', '#afd8ff') + path('M-12 -8L0 1L12 -8Z', white) + at(0, 1, .6, 0, heart('#ff4f72')));
function snail(n, sleeping) {
  const back = n < 3 ? '' : both(at(36, 69, n === 3 ? .55 : 1, n === 3 ? -18 : 0,
    path('M1 22Q-27 21 -30 11L-22 8Q-39 5 -34 -8L-26 -10Q-44 -21 -34 -46Q-24 -28 -6 -27Q5 -25 9 2Z', '#5a83ce') +
    path('M4 13Q-18 20 -27 12L-9 4Q-34 7 -32 -6L-14 -10Q-37 -13 -33 -39Q-24 -25 -6 -24L5 -12Z', white) +
    path('M2 9Q-14 11 -18 -3L-10 -3Q-22 -8 -21 -19L4 -11Z', '#b8e4ff')));
  let front = both(line('M45 42Q43 21 29 18', '#278e7b', 4) + dot(29, 17, 7, '#20ad8d') +
    dot(28, 16, 5, '#78f6ca') + dot(26, 14, 2, white));
  // The spiral stays visible under the satchel strap.
  if (n >= 2) front += at(61, 35, 1, 5,
    path('M-25 4Q-29 -14 -18 -17Q0 -25 19 -15Q27 -10 23 5Z', '#3365bd') +
    path('M-23 -7Q-23 -18 -5 -18Q13 -21 22 -10Q5 -13 -2 -5Z', '#548afa') +
    path('M-21 1Q6 -4 27 1Q45 13 -15 8Z', '#233b7f') + mail(1, -8, .64, -6));
  if (n >= 3) front += line('M30 66Q43 88 87 95', '#985137', 6) +
    at(sleeping ? -5 : 0, sleeping ? -7 : 0, 1, 0,
    mail(23, 80, .92, -27) + mail(27, 83, .95, 10) +
    path('M9 85L41 80L45 103Q45 107 37 108L18 111Q13 112 12 104Z', '#944632') +
    path('M9 84L41 79L42 92Q31 101 12 97Z', '#f79544') + disk(27, 96, .65));
  front += at(84, 91, 1, 8, dot(0, 1, 18, '#e5703a') + dot(-1, -1, 16, '#ffb34e') +
    line('M3 16C-17 16 -18 -11 -1 -11C14 -11 11 8 0 6C-7 5 -5 -4 0 -2', '#ffeb96', 4));
  if (n === 2) front += mail(34, 91, 1.18, -17);
  if (n === 4) front += mail(sleeping ? 20 : 7, 11, .83, -23) + mail(104, 8, 1.15, 20) + star(12, 31, .75);
  return { front, back };
}

const apple = (x, y, k, a) => at(x, y, k, a,
  line('M0 -7L2 -19', '#783d30', 3) + leaf(2, -15, .55, 62) +
  path('M0 -12C-26 -24 -20 17 -6 15Q0 13 6 15C19 18 27 -23 0 -12', '#ce234f') +
  dot(-3, -2, 13, '#ff4b57') + line('M-11 -3Q-10 -8 -6 -8', '#ffddab', 3.6));
function hedgehog(n) {
  const back = both(path('M60 17L45 7L42 21L23 14L26 30L7 29L15 44L0 48L12 65L1 77L17 80L8 97L29 96L28 107L60 99Z', '#904644') +
    path('M61 25L50 19L45 31L31 26L31 40L15 37L24 57L11 55L24 75L14 86L42 90L61 70Z', '#c56b47') +
    dot(33, 38, 11, '#ffca95') + dot(33, 38, 6, '#ed8163'));
  let front = path('M35 41Q57 20 85 41Q68 35 60 51Q52 36 35 41', '#af5842') +
    dot(60, 67, 4.3, '#53333e', 3.3) + dot(59, 66, 1, white) +
    leaf(51, 35, 1.13, -60, '#ef9d22');
  if (n >= 2) front += apple(63, 23, 1, -9);
  if (n === 4) front += apple(32, 27, .8, -24) +
    line('M84 23L94 -4', '#583552', 2.8) + path('M94 -5Q110 4 120 -2L113 4L116 11Q103 15 90 8Z', '#1d99ca') +
    star(102, 5, .61);
  if (n >= 3) front += dot(70, 24, 7, '#a02a43', 4) + line('M70 22Q83 22 80 10', '#549e35', 10) +
    dot(76, 20, 5.3, '#97d440') + dot(81, 9, 10, '#b9ed56') + smile(82, 8);
  return { front, back };
}

const note = (x, y, k, a) => at(x, y, k, a, dot(0, 0, 5.7, '#da335c', 4.6) +
  path('M2 0V-21Q13 -18 13 -9L6 -13V0Z', '#da335c'));
const marmotEars = both(dot(34, 39, 13, '#a5523b') + dot(34, 39, 9, '#faac6e') + dot(34, 39, 6, '#90424a'));
const echo = (x, y, a) => at(x, y, .36, a, '<g transform="translate(-60 -62)">' +
  marmotEars + dot(60, 67, 40, '#b05737') + dot(60, 64, 37, '#f2b378') + dot(60, 75, 25, '#fff0bd', 18) +
  both(dot(45, 59, 5, ink) + dot(46, 57, 1.9, white)) + dot(60, 77, 7, ink, 8) +
  path('M55 71H65V76H55Z', white) + dot(60, 67, 4, '#923d42', 3) + '</g>');
function marmot(n, sleeping) {
  let front = path('M46 41Q49 29 59 33L60 27Q71 29 77 43Q66 37 60 48Q55 40 46 41', '#a6543a') +
    dot(60, 74, 4, '#582e35', 2.7) + path('M55 81H65L64 87H56Z', white) + line('M60 82V86', '#ce9268', 1.2);
  if (n >= 2) front += path('M25 86Q60 96 95 86L92 95L61 109L28 95Z', '#d1254e') +
    line('M29 90Q60 103 91 90', '#ff5960', 5) + at(61, 99, .66, 0, path('M0 5L-9 -4H9Z', white)) + note(86, 21, .94, 21);
  if (n >= 3) front += echo(14, sleeping ? 68 : 86, -21);
  if (n === 4) front += echo(105, 86, 21) + note(sleeping ? 17 : 9, 21, .86, -24) + note(113, 55, .7, 12) + note(52, 18, 1.05, 2);
  return { front, back: marmotEars };
}

function aviator(n) {
  let back = '', front = path('M20 40L55 7L98 40Z', '#47998b') +
    path('M26 39L55 7L63 41Z', '#a7edbf') + path('M55 7L70 36L96 39Z', '#ffefac') +
    line('M34 33Q50 32 49 24T62 20T78 31', white, 3) + dot(48, 25, 3, '#f1584b') +
    path('M19 30L99 35L93 45L24 43Z', '#ffdd79') + path('M19 30L99 35L37 37Z', white);
  if (n >= 2) front += line('M28 34L92 34', '#523455', 7) + both(
    dot(44, 34, 15, '#633955', 13) + dot(44, 34, 12, '#ffc449', 10) + dot(44, 34, 10, '#258ec5', 8) +
    path('M35 34Q38 24 48 28L38 39Z', '#97edfc') + dot(47, 36, 2, white));
  if (n >= 3) {
    back = both(at(60, 68, 1, 0, n === 3
      ? path('M-17 30L-65 -12L-13 1Z', '#fdf9dc') + path('M-65 -12L-20 9L-25 29Z', '#65c9d1') +
        path('M-65 -12L-36 11L-44 17Z', '#a8ebc3') + dot(-44, 1, 3, '#fc6766')
      : path('M-26 8H-60L-51 26H-20Z', '#38aeb4') + line('M-53 4L-48 21M-39 7L-39 22', '#764559', 3) +
        path('M-68 -22L-14 -9L-22 8H-58Z', '#79dcda') + path('M-68 -22L-16 -4L-58 6Z', '#fff4cd') +
        path('M-63 -15L-57 -12L-52 5L-58 6Z', '#fa5254')));
    front += path('M81 91Q106 95 117 78L121 91L127 95Q105 110 79 99Z', '#da2955') +
      line('M32 89Q60 101 88 89', '#f73d50', 9);
  }
  if (n === 4) front += at(60, 98, 1, -18, dot(-18, 0, 17, '#76384b', 5) + dot(18, 0, 17, '#76384b', 5) +
    line('M28 -2L27 2M-28 -2L-27 2', '#ffd757', 4) + disk(0, 0, 1.32));
  return { front, back };
}

const splash = (x, y, k, a) => at(x, y, k, a,
  path('M0 0C-2 -9 -12 -12 -6 -20C3 -27 11 -16 0 0', '#23abf3') +
  dot(-2, -16, 3.2, '#caffff', 4));
const blossom = (x, y, k, c) => at(x, y, k, 0,
  [0, 72, 144, 216, 288].map(a => at(0, 0, 1, a, dot(0, -7, 5.5, c, 7))).join('') + disk(0, 0, .8));
function elephant(n) {
  const back = both(path('M48 43C25 1 -11 21 0 53S25 98 44 75Z', '#8276dd') +
    path('M40 43C21 12 -3 25 6 54S25 84 41 71Z', '#ffabcb') +
    line('M8 41Q9 25 22 30', '#ffe1e7', 3));
  const trunk = n === 1 ? 'M60 71C60 103 83 105 85 88'
    : 'M60 71C60 104 104 112 106 75';
  let front = line(trunk, '#7664c7', 15) + line(trunk, '#ae9afa', 11) +
    line('M57 77L62 76M58 84L64 82', '#846bcc', 2);
  if (n >= 2) front += dot(106, 75, 9, '#7261c6', 5) + dot(106, 74, 5.4, '#463779', 2.4) +
    line('M106 68Q97 48 109 40', '#28bbfa', 5) + line('M108 68Q111 52 118 54', '#75e9ff', 3) +
    splash(106, 41, .83, 24) + splash(97, 52, .55, -29);
  if (n >= 3) front += line('M104 67Q115 12 70 15', '#6ee6ff', 3.5) +
    leaf(60, 38, n === 4 ? 1.36 : .86, -54) + leaf(60, 38, .98, 36, '#67bc48');
  if (n === 4) front += line('M111 67Q132 5 88 4', '#38bdff', 4) + splash(98, 28, .76, 84) +
    splash(22, 19, .85, -47) + leaf(50, 37, .88, -89, '#84cf53') + leaf(69, 37, .96, 93) +
    blossom(37, 24, .93, '#ff814f') + blossom(81, 26, 1, '#fff9eb') + blossom(59, 16, 1.27, '#ff4e83');
  return { front, back };
}

const bird = (x, y, k, a) => at(x, y, k, a,
  path('M-3 -1L-16 -7Q-16 0 -12 3L-15 5L-4 7', '#ff943e') + dot(-1, 2, 10, gold, 8) +
  dot(4, -4, 8, '#ffe361') + dot(6, -6, 1.8, ink) + path('M11 -5L18 -2L11 0Z', '#f77538') +
  dot(-4, 2, 5, '#fff9af', 3.3));
function acacia(n) {
  let front = leaf(60, 40, .79, -66) + leaf(60, 39, .96, 40, '#76c947');
  if (n >= 2) front = at(60, 40, n === 2 ? .72 : 1, 0,
    path('M-10 0Q-4 -1 -4 -10L-27 -22L-23 -24L-1 -16L-6 -26H1L4 -17L24 -25L23 -21L5 -12Q4 -2 9 0Z', '#924638') +
    path('M-4 -1L-1 -13L-20 -21L2 -15L1 -3Z', '#d67339') +
    at(0, -25, n === 2 ? 1 : 1.47, 0,
      path('M-34 2Q-34 -4 -26 -4Q-23 -12 -12 -8Q-4 -15 5 -10Q15 -13 21 -5Q34 -6 35 3Q27 8 -1 7Q-35 9 -34 2', '#1d7858') +
      path('M-34 2Q-34 -4 -26 -4Q-23 -13 -12 -9Q-4 -15 5 -10Q15 -13 21 -5Q34 -6 35 2Q16 -3 11 2Q1 -2 -5 3Q-18 -1 -34 2', '#64b643') +
      line('M-22 -5Q-19 -7 -16 -6M-7 -7Q-3 -10 1 -7M13 -6L16 -4', '#a8ed54', 2)));
  if (n === 3) front += bird(44, 1, .92, -7);
  if (n === 4) front += bird(29, 0, .87, 5) +
    [54, 72].map((x, i) => at(x, 0, .89, i ? 14 : -14, dot(0, 0, 10, gold) +
      dot(-4, -2, 1.55, ink) + dot(4, -2, 1.55, ink) + path('M-4 1H4L0 6Z', '#e65f26'))).join('') +
    path('M43 3Q63 7 85 3C84 20 44 21 43 3', '#9c4a31') + line('M44 5L72 11M57 13L84 6', '#eda94d', 3);
  return { front, back: '' };
}

const fivePoint = (x, y, k, a = 0) => at(x, y, k, a, path('M0 -10L3 -4L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -4Z', gold) +
  path('M0 -10L0 0L-10 -3L-3 -4Z', '#fff8b6'));
function cat(n) {
  const back = both(path('M22 18Q21 8 29 12L55 33L31 54Z', '#5154a6') +
    path('M29 22L45 37L33 43Z', '#ff9fb7')) +
    line('M81 93C112 117 125 86 110 76Q100 71 106 61', '#5154a6', 13) +
    line('M104 68Q104 63 106 61', '#ffd777', 13);
  let front = both(line('M41 77L25 75M41 81L28 85', '#444487', 1.9)) + fivePoint(42, 37, 1.03, -13);
  if (n >= 2) front += at(87, 96, 1, 0, dot(0, 0, 16, '#eb862c') + dot(-1, -2, 14, gold) +
    line('M-13 6Q-8 -8 6 -13M-10 10Q-3 -4 10 -9M-2 13Q-7 5 -13 1M-9 -6L-14 -8M-5 -10L-8 -13M13 -3L4 -6M12 3L-2 -1M9 10L0 5', '#fff7b0', 2));
  if (n >= 3) front += line('M99 100C130 102 111 42 100 37Q83 29 70 19', gold, 2.6) +
    star(102, 39, .93) + fivePoint(114, 75, .58, 25);
  if (n === 3) front += line('M70 19Q60 8 43 20', gold, 2.6) + fivePoint(67, 16, .86, 20) + star(43, 19, .68);
  if (n === 4) front += path('M33 8L61 -6L88 8L109 -5L106 24L88 8L62 23Z', '#fff09776') +
    line('M33 8L61 -6L88 8L109 -5L106 24L88 8L62 23Z', '#ffd95b', 2.7) +
    [[33,8],[61,-6],[88,8],[109,-5],[106,24],[62,23]].map(([x,y])=>fivePoint(x,y,.62)).join('') +
    dot(49, 7, 3.5, '#9863c4') + star(11, 6, .68) + star(18, -6, .45, gold);
  return { front, back };
}

const batling = (x, y) => at(x, y, 1, 0, line('M-3 -10L-4 -17M3 -10L4 -17', '#53347e', 3) +
  path('M-10 19L-14 3Q-11 -15 0 -15Q11 -15 14 3L10 19L0 9Z', '#4b317a') +
  dot(0, 4, 10.5, '#b98ae9', 9) + line('M-7 4Q-5 1 -3 4M3 4Q5 1 7 4', ink, 1.55) +
  path('M-13 -2Q-9 -22 5 -14L10 -6Z', '#7150b3'));
function bat(n, sleeping) {
  let back = both(path('M33 46C26 39 15 10 26 7Q48 12 52 39Z', '#5a3d92') +
    path('M33 37L27 16Q38 22 44 38Z', '#fc92c0') +
    at(33, 72, n === 1 ? .57 : 1, 0,
      path('M7 17Q-6 -5 -16 12Q-28 -7 -38 4Q-30 -30 -4 -37Q-8 -23 15 -18Z', '#503482') +
      path('M-1 -30Q-21 -23 -31 -3Q-19 -10 -15 5Q-6 -10 9 5L14 -15Q-3 -19 -1 -30', '#9666cd') +
      line('M1 -26Q-11 -23 -15 6', '#593490', 3)));
  let front = path('M42 38L57 43L63 37L75 40L60 48Z', '#9561cc');
  if (n >= 3) front += batling(16, sleeping ? 77 : 87);
  if (n === 4) front += batling(104, 87) + moon(60, 17, 1.19) + star(8, 24, 1, gold) + star(103, 13, .86);
  return { front, back };
}

const penguin = (x, y, k, a) => at(x, y, k, a, dot(0, 0, 12, '#244677', 14) +
  path('M-9 -3Q-24 -14 -18 -3L-10 5M9 -3Q24 -14 18 -3L10 5', '#244677') + dot(0, 3, 10, '#fffdf5', 9) + dot(-4, 0, 1.7, ink) + dot(4, 0, 1.7, ink) +
  path('M-3 3L0 6L4 3L0 1Z', '#ff893e') + line('M-9 10Q0 14 9 10', '#ff467d', 4));
function skater(n, sleeping) {
  const back = dot(60, 65, 43, '#244677', 42) + (n < 3 || sleeping ? '' :
    line('M96 80C148 88 117 111 33 115Q-31 117 9 96', '#7bd5ff', 5) +
    line('M96 78C148 86 117 109 33 113Q-31 115 9 94', white, 3) + both(star(8, 92, .8)));
  let front = path('M18 60C17 8 103 8 102 60C92 35 71 32 60 49C45 31 30 39 18 60', '#244677') +
    path('M30 37Q37 27 54 28L50 34Q39 33 30 37', '#4072ab') +
    path('M53 69L60 66L67 69L60 74Z', '#ff9137') +
    line('M35 83Q60 95 85 83', '#f34a81', 6);
  front += both(n === 1 ? path('M38 102Q44 99 52 103L57 113Q45 111 30 115Z', '#ff8b38')
    : line('M40 107L39 113M51 107V114M55 114H30Q24 114 24 109', '#4275aa', 3) +
      path('M38 98L52 98L55 108H29Q27 102 38 102Z', '#eb3979') + line('M36 103L39 105M41 102L44 104', white, 2));
  if (n >= 3) front += path('M34 88Q60 95 86 88L103 99Q96 105 85 102Q77 109 67 104Q59 110 47 104Q37 108 30 102Q20 104 15 98Z', '#d92378') +
    path('M34 88Q60 95 86 88L97 97Q87 102 81 98Q73 104 64 100Q54 105 45 100Q38 104 31 99Q25 102 21 97Z', '#ff7bac') +
    both(star(37, 95, .53)) + star(59, 97, .55, white);
  if (n === 4) front += penguin(58, 9, 1.14, 8) + both(star(21, 21, .85, white) + star(12, 36, .55));
  return { front, back };
}

const mallow = (x, y, k, a) => at(x, y, k, a, path('M-10 -7Q0 -13 10 -7V8Q0 13 -10 8Z', '#ffbfc7') +
  path('M-10 -7Q0 -13 10 -7L9 5Q0 9 -10 6Z', white) + dot(0, -7, 9, '#ffe2df', 2.8) + smile(0, -1));
function cocoa(n) {
  let front = line('M78 20C108 6 103 43 79 42', '#bf3552', 7) +
    path('M32 17Q31 53 60 51Q89 52 88 17Z', '#c7204a') +
    path('M33 18Q38 48 59 47Q78 48 82 19Z', '#f74655') + dot(60, 18, 28, white, 7) +
    dot(60, 18, 25, '#75373b', 5) + dot(61, 19, 20, '#a65536', 3) + at(60, 36, 1.4, 0, heart(white)) +
    line('M40 28Q41 33 44 35', '#ff9784', 3);
  if (n <= 2) front += line('M44 9C54 1 36 2 47 -7M57 5Q63 0 57 -4', '#fffdf1', 3);
  if (n === 2) front += mallow(65, 10, 1, 13);
  if (n >= 3) front += line('M77 19L87 -3Q91 -10 98 -1', '#dc274a', 7) +
    line('M76 12L82 15M80 4L86 7M84 -4L90 0M94 -6L93 -2', white, 3);
  if (n === 3) front += mallow(48, 12, .94, -13) + mallow(67, 11, 1, 13);
  if (n === 4) front += path('M26 22C15 13 38 16 32 5Q42 8 48 3L72 -4Q69 3 81 4T88 14Q105 28 76 24Q69 31 54 24Q41 30 26 22', '#ffe1cd') +
    dot(58, 13, 30, white, 12) + mallow(39, 12, .86, -13) + mallow(57, 0, .92, 0) + mallow(73, 11, .88, 14) +
    line('M28 17l3 3M41 1l4 2M47 22l4 -2M55 13l4 1M63 22l3 -4M79 21l3 1M70 -2l3 -1M89 14l-2 2', '#713034', 2.5);
  return { front, back: '' };
}

function crab(n, sleeping) {
  const back = both(line('M29 79Q10 76 7 87M36 87Q13 87 18 99M45 95Q25 99 30 108', '#cb3d51', 6) +
    line('M46 48Q50 34 37 25', '#d23850', 3.6) + dot(37, 24, 4.7, '#ff6959'));
  let front = both(at(sleeping ? 20 : 9, sleeping ? 70 : 40, sleeping ? .78 : n === 1 ? .75 : 1.12, sleeping ? 22 : n === 1 ? 8 : -8,
    path('M0 10C-16 7 -19 -15 -3 -20L-2 -6L7 -17C19 -1 13 10 0 10', '#cf244c') +
    path('M-6 4Q-19 -8 -4 -19L-2 -5L7 -16Q17 2 2 5Z', '#ff5449') +
    line('M-10 -5L-9 -10', '#ffc49a', 3)));
  if (n === 2) front += at(0, sleeping ? 19 : 0, 1, 0, line('M15 29Q23 19 39 15T68 23L76 15M90 10L102 25', '#138467', 8) +
    line('M17 26Q25 19 39 15T68 23L76 15M90 9L102 24', '#85d757', 3));
  if (n >= 3) front += both(path('M58 34Q42 46 28 16L37 14Q45 24 53 19Z', '#107a6a') +
    path('M60 31Q25 35 37 9Q46 1 60 22Z', '#118b68') + path('M58 27Q37 28 39 15Q52 14 58 27', '#78df77') +
    line('M48 30Q54 46 39 41Q31 37 38 33', '#49bf62', 4)) + dot(60, 26, 9, '#a4e059') + disk(60, 26, .91);
  if (n === 4) front += path('M29 88Q60 98 91 88Q100 99 111 100Q105 110 95 107Q91 115 78 111Q69 118 60 113Q51 118 42 111Q29 115 25 107Q15 110 9 100Q23 99 29 88', '#0a7d70') +
    both(path('M29 88L54 94Q44 110 32 107L35 100Q22 105 15 100Z', '#41bf79') +
      path('M37 92L51 94Q41 103 33 102Z', '#98e55e')) + petal(60, 92, .92, 180, '#71d65c') +
    both(blossom(30, 94, .59, '#ffde85')) + line('M41 93Q60 99 79 93', '#b6f77f', 3);
  return { front, back };
}

function whale(n) {
  const back = path('M66 91C92 102 110 84 107 67Q88 64 91 43Q104 44 111 56Q116 43 127 38Q130 61 118 66C123 106 88 118 66 98', '#337acc') +
    path('M81 97Q115 96 111 63Q103 59 97 50L111 60L124 47Q124 59 115 63Q119 109 81 101Z', '#57b7f9');
  let front = dot(60, 93, 25, '#ddf8ff', 10) + line('M46 90L47 96M54 90L55 99M62 90L62 99M70 90L69 97', '#9cddfb', 2.3) +
    dot(60, 36, 8, '#387bbb', 4) + dot(60, 35, 5, '#153d90', 2);
  if (n >= 2) front += both(at(60, 37, n === 4 ? 1.26 : .91, 0,
    path('M-2 0Q-6 -23 -25 -11Q-29 -22 -12 -22Q-3 -21 1 -11V0Z', '#18bbea') +
    line('M-1 -3Q-7 -26 -23 -16', '#affbff', 3.4) + splash(-25, -10, .53, -117)));
  if (n === 3) front += path('M40 6L59 -8L74 10Z', '#fff3bc') + path('M37 2L58 9L83 0L72 16L49 16Z', '#e62f54') +
    path('M37 2L58 9L49 16Z', '#ff8d60') + path('M58 9L83 0L72 16Z', '#ff5b50');
  if (n === 4) front += both(splash(26, 17, .71, -63) + dot(17, 26, 3.1, '#a5ffff')) +
    line('M57 8V-10', '#8e483d', 3) + path('M54 -11L30 4H54Z', white) +
    path('M55 -10L31 5H41L55 -6Z', '#ff4c54') + bird(72, 0, .92, 0) +
    path('M67 -11L83 -12L83 -8L68 -7Z', '#355492') +
    path('M27 5Q60 10 94 4L83 15Q58 21 39 15Z', '#cd2245') + line('M32 8Q61 12 88 7', '#ff7250', 3) +
    [46, 60, 74].map(x => dot(x, 12, 2.2, white)).join('');
  return { front, back };
}
