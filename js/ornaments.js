// Illustrated growth for Originals. Fragments have no IDs and can be shared across views.
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const line = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const dot = (x, y, r, c, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${c}"/>`;
const at = (x, y, k, a, s) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${s}</g>`;
const mirror = (s) => '<g transform="translate(120 0) scale(-1 1)">' + s + '</g>';
const both = (s) => s + mirror(s);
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
const firefly = (x, y, k) => at(x, y, k, -12,
  dot(0, 2, 10, '#ffdb5566') + petal(0, 0, .57, -55, '#8fdffc') + petal(0, 0, .57, 55, '#8fdffc') +
  dot(0, -1, 4.8, '#427592', 6.5) + disk(0, 4, .77));
const mushroom = (x, y, k, a) =>
  at(
    x,
    y,
    k,
    a,
    line('M0 0v-13', '#eda952', 10) + line('M0 0v-13', light, 7) +
      path('M-16 -10C-18 -14 -8 -27 0 -27S18 -14 16 -10Q0 -6 -16 -10', '#f66778') +
      dot(-5, -19, 4, white) +
      dot(7, -14, 2.4, white),
  );
const illustrations = { quaddy: squat, hippy: wreath, zenny: sprout, goldie: sunrise,
  calfy: sky, achi: flight, bendy: breeze, jingly: holly, flurry: frost,
  shelly: reef, finlo: surf, lumi: lantern, kivi: lily, piko: plumage,
  hammy: wheel, glutey: sneakers, santy: parcels, sprinty: speed, snoozy: pillows,
  medalia: laurels, prancy: aurora, octi: pearls, coralie: shells,
  moki: vines, tigris: fern, chroma: rainbow,
  postko: snail, bodica: hedgehog, zvizg: marmot, sapica: aviator,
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
      both(path('M36 31L43 24L50 30L43 28ZM48 24L54 19L60 24L54 23Z', '#f8bf85')) +
      line('M30 38Q60 33 90 38', '#ffc87f', 5) + line('M34 37Q41 35 48 35', '#ffe8ad', 2.4);
    if (b) front += leaf(59, 17, 0.92, 66);
    if (c) front += leaf(58, 16, 0.91, -56, '#72c354');
    if (n === 3 && !sleeping)
      back = both(line('M4 59L11 46', '#658631', 3.5) + leaf(9, 52, 1.15, 20, '#5cb751'));
    if (d) {
      // The lobed leaves tuck behind the shoulders when he rolls over.
      const oak = (a, color) => at(0, 0, .92, a,
        path('M0 0C-12 -1 -17 -11 -9 -12C-22 -21 -12 -27 -7 -23C-16 -45 15 -44 7 -23C17 -29 18 -15 9 -12C17 -10 12 -2 0 0', color) +
        line('M0 -3V-29M-6 -19L0 -14L6 -19', '#edffb681', 2));
      back = both(at(29, sleeping ? 78 : 93, sleeping ? .79 : 1, 0, oak(-97, '#208464') + oak(-50, '#87c847') + oak(-12, '#2da36d')));
      front += both(at(19, sleeping ? 75 : 89, .93, -20, dot(0, 2, 6, '#ee9b40', 8) +
        line('M0 -4V-9', '#734529', 2.8) + path('M-8 -1Q-7 -12 0 -9Q8 -10 8 -1Q0 -4 -8 -1', '#a4552c') +
        dot(-2, 2, 1.6, '#ffe4a8', 2.4)));
    }
  }
  if (id === 'rosa') {
    const open = c && !sleeping;
    front = dot(60, 35, 18 + 3 * n, '#1ea07c', 6) + dot(60, 33, 16 + 3 * n, '#5ed699', 4);
    if (b) {
      if (c && sleeping) front += fan(60, 33, 1.13, [-47, 47], '#d83d81');
      front += fan(60, 33, 0.73 + 0.14 * n, open ? [-64, -32, 0, 32, 64] : [-15, 0, 15], '#e94087') +
        fan(60, 35, open ? .99 : .79, open ? [-60, -26, 0, 26, 60] : [-26, 0, 26], '#ff91bf') +
        fan(60, 35, .63, open ? [-62, 0, 62] : [-19, 19], '#ffe0e8') + disk(60, 34, open ? .85 : .58);
    } else {
      front += path('M60 8C57 16 40 33 60 35C80 33 63 16 60 8', '#2785dc') +
        path('M60 8C57 16 44 31 60 31Q73 30 60 8', '#55caff') + dot(57, 24, 2.6, white, 3.6);
    }
    if (d) {
      back = both(at(31, sleeping ? 79 : 97, sleeping ? .75 : 1, 0,
        fan(0, 0, 1.56, [-84, -56, -24], '#ff86b4') + fan(0, 0, 1.14, [-73, -45], '#ffe8ed')));
      // A tiny passenger rides on the side pad.
      front += at(12, sleeping ? 63 : 79, sleeping ? .84 : 1, -6,
        dot(0, 1, 14, '#239766', 4) + dot(0, 0, 13, '#71d784', 3) +
        dot(0, -6, 10.5, '#a3df59', 7.5) +
        [-5.6, 5.6].map(x => dot(x, -12, 4.8, '#a3df59') + dot(x, -12, 3.1, white) +
          dot(x + .4, -12, 1.8, ink) + dot(x, -.6, 2.7, '#c6ee68', 2.1)).join('') +
        line('M-3 -6Q0 -3 3 -6', '#266352', 1.6));
    }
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
    if (n === 3) {
      // The cloud catches on the horn, leaving its tip poking out.
      front += at(39, 24, .91, -6,
        path('M-16 7C-30 4 -21 -12 -13 -8C-7 -21 7 -17 8 -8C17 -13 26 3 14 7Z', '#b8dcff') +
        path('M-16 4C-28 1 -19 -9 -12 -6C-7 -19 6 -14 7 -6C15 -11 24 1 14 4Z', white));
    }
    if (d) front += path('M47 36Q60 24 73 36Q66 36 58 48L57 41L50 45Z', light);
    front = dot(60, 92, 16, '#ffe9c3', 11) + front;
    if (d)
      front += both(leaf(44, 37, 0.8, -64, '#248c71') + leaf(39, 37, 0.65, -92, '#54c392') + star(102, 17, 0.86, gold));
  }
  if (id === 'planika') {
    front = b
      ? fan(60, 35, 0.5 + n * 0.22, c ? [-82, -43, 0, 43, 82] : [-47, 0, 47], '#a5dcff') +
        fan(60, 35, 0.55 + n * 0.14, [-62, -18, 18, 62], white) +
        disk(60, 34, 1)
      : leaf(58, 34, 0.86, -61, '#64c5ab') + dot(60, 27, 8, '#b8dcff', 11) + dot(59, 26, 6, white, 9);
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
        (b ? dot(43, 2, 3.4, '#efac55') : '') +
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
        line('M-4 -1V4H-7M3 -1V4H0', '#ce652d', 2) +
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
    if (n === 3 && !sleeping)
      front += both(path('M29 108Q20 105 13 83Q25 88 27 96Q27 81 21 73Q38 81 34 106Z', '#85ac43') +
        path('M32 107Q30 94 43 90L38 105Z', '#bcd552'));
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
        path('M-49 -1C-44 -16 -22 -39 0 -39S44 -16 49 -1Q0 -9 -49 -1', '#fa6468') +
        line('M-33 -4Q-4 -9 29 -5', '#ff9282', 2.7) +
        dot(-11, -25, 7, light, 6) +
        (b ? dot(12, -16, 8, light) + dot(-30, -12, 4, white) : '') +
        (c ? dot(31, -12, 4, white) + dot(5, -31, 3, white) : ''),
    );
    if (n === 3) {
      // Two visitors under the brim, each with a spiral shell.
      front += both(at(sleeping ? 17 : 12, sleeping ? 69 : 73, .92, 0,
        line('M-10 0H6Q9 0 9 -6', '#539d74', 6) +
        dot(-3, -7, 8.5, '#c06d3a') + dot(-3, -8, 7.5, '#ffb539') +
        line('M-3 -7Q-6 -10 -2 -11C3 -12 3 -3 -4 -4Q-8 -4 -8 -8', '#fff0ac', 2) +
        dot(9, -6, 5.6, '#9de395') + line('M7 -9L6 -14M11 -9L13 -14', '#539d74', 2.1) +
        dot(6, -14, 1.8, ink) + dot(13, -14, 1.8, ink)));
    }
    if (d) {
      front += both(mushroom(sleeping ? 24 : 9, sleeping ? 85 : 88, sleeping ? .65 : .83, -9)) +
        mushroom(78, 16, 0.91, 12) + leaf(90, 27, 0.7, 50) + leaf(36, 24, 0.89, -45);
    }
  }
  if (id === 'luna') {
    // Fold the lower lobe above the leaf on both sides of the sleeping pose.
    const size = .76 + .07 * n;
    back = both(at(60, sleeping ? 64 : 68, size * (sleeping ? .82 : 1), 0,
      path('M22 -3Q27 -44 58 -48Q73 -15 45 4Q68 41 35 47Q35 24 19 23Z', '#9463d9') +
      path('M25 -3Q34 -38 55 -41Q62 -11 37 4Z', '#c99eff') +
      path('M33 5Q49 4 50 22Q51 38 39 38Q39 23 30 18Z', '#ec92ca') +
      line('M38 5Q51 -1 55 -11', '#ffdaf1', 2.5) +
      (b ? moon(45, -19, .8) : '') +
      (c ? star(42, 21, .85) + dot(51, -35, 2.3, light) : '')));
    front = both(line('M52 35Q48 16 33 12', '#944386', 3.4) + dot(33, 12, 5, pink) + dot(31.5, 10.5, 1.7, white));
    if (n === 3) front += both(sleeping ? firefly(24, 76, .66) : firefly(19, 89, .78));
    if (d) front += moon(60, 30, .97) + both(star(14, 10, .8, gold));
  }
  if (id === 'brli') {
    back = both(at(35, sleeping ? 77 : 87, sleeping ? .8 : 1, 0,
      petal(0, 0, .86 + n * .23, -83, '#91cafa') + petal(0, -1, .9 + n * .26, -48, '#cefcfe')));
    front = both(line('M51 36Q48 9 37 12', '#127870', 4) + dot(37, 12, 5, gold));
    front += dot(60, 96, 9 + 3 * n, '#fff09377', 10) + dot(60, 96, 6 + 3 * n, '#ffa536', 9) +
      dot(60, 95, 6 + 3 * n, gold, 8) + dot(60, 95, 3 + 2 * n, light, 5);
    if (b) front += both(dot(33, 76, 2.4, light) + dot(39, 82, 2, light) + dot(37, 12, 7, '#ffe96b99'));
    if (c) front += both(dot(37, 12, 10, '#ffe87277') + dot(37, 12, 5, light));
    front += both(dot(35.5, 10.5, 1.7, white));
    if (d) {
      front += star(60, 95, .82, white);
      front += both(sleeping ? firefly(16, 63, .76) : firefly(11, 29, .9) + firefly(20, 6, .61));
    }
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
    if (d) front += both(star(9, 60, 1.1) + star(21, 85, 0.7) + star(42, 23, 0.71, white));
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
          (n === 3 && !sleeping ? '' : path('M44 -2Q50 -17 46 -37Q40 -30 26 -29L33 -24L26 -20Z', white)),
      );
    front = both(path('M33 53Q38 36 53 38L46 46Z', '#adcaef'));
    if (n === 3 && !sleeping)
      front += path('M98 78Q99 107 49 103Q21 101 27 76C48 92 81 78 98 78', '#aacefe') +
        path('M27 76Q39 84 57 83L52 90L61 94L52 103Q23 101 27 76', white);
    if (d) front += line('M34 91Q60 100 86 91', '#6e6de7', 10) + line('M34 89Q60 98 86 89', '#40d7cd', 4);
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

// Each palm carries a teammate, then the rising sun.
function squat(n, sleeping) {
  const mythic = n === 4;
  const pinions = path('M5 8C1 20 -15 21 -18 13Q-28 12 -27 3C-34 0 -35 -11 -31 -20Q-21 -10 -10 -10Q4 -9 6 1Z', '#d73758') +
    path('M3 9Q-14 23 -16 9L-4 3Z', '#ff7890') +
    path('M4 5Q-24 19 -25 0Q-16 3 -6 -3Z', mythic ? '#ff913c' : '#ff6276') +
    path('M3 1C-11 6 -33 7 -30 -16Q-24 -9 -12 -8Q0 -7 3 1', mythic ? '#ffca44' : '#ff8b89') +
    path('M2 -1Q-21 2 -26 -10Q-21 -6 -10 -6Z', light) +
    path('M2 3Q-14 12 -21 4Q-9 5 -5 1Z', mythic ? light : '#ffd3b4') +
    path('M6 -8C-1 -8 -8 -4 -13 2Q-8 9 -3 8L-5 12L8 9Z', '#f94261') +
    star(-8, 2, .5);
  const backWing = at(31, sleeping ? 71 : 80, sleeping ? .79 : mythic ? 1.06 : .9, mythic && !sleeping ? 15 : 0, pinions);
  const wings = both(backWing);
  let back = wings;
  let front = path('M88 46Q96 39 105 40L102 48L95 48Q103 49 105 54L98 58L90 49Z', '#dc3556') +
    path('M92 46Q97 40 105 40L102 44ZM93 48Q103 48 105 54L99 53Z', '#ff687b') +
    line('M31 47Q60 44 89 47', '#d52e50', 10) +
    line('M31 46Q60 43 89 46', '#ff5d73', 8) +
    path('M39 41L44 41L40 50L35 50ZM47 41L50 41L46 50L43 50Z', '#fff4d8') +
    dot(91, 47, 5, '#fc425d') + dot(92, 45, 2, '#ff9e9a');
  if (mythic) {
    const rays = [-52, -26, 0, 26, 52].map(a =>
      at(60, 33, 1, a, line('M0 -26V-32', '#ffab26', 4.5))).join('');
    back += rays + dot(60, 33, 23, '#ff9327') + dot(60, 31, 21, '#ffda3e') +
      path('M39 33Q59 19 81 33V43H39Z', '#ffb431') + line('M46 23Q50 16 58 16', light, 3.5);
  } else if (!sleeping) {
    const friend = (x, a, color, trim) => at(x, 22, 1, a,
      line('M-6 2Q-12 1 -13 -4M6 2Q12 1 13 -4', color, 3.4) +
      dot(-4, 9, 2.8, color, 2.1) + dot(4, 9, 2.8, color, 2.1) +
      dot(0, 0, 9, color, 9.5) + trim + dot(-3.8, 0, 1.9, ink) + dot(3.8, 0, 1.9, ink) +
      dot(-3.3, -.7, .68, white) + dot(4.3, -.7, .68, white) +
      line('M-1.6 3Q0 5 1.6 3', ink, 1.45));
    front += friend(15, 8, '#fa93d8', dot(0, -9, 4.25, '#ffc45c') + [-6, 0, 6].map(x =>
      dot(x, x ? -7 : -9, 3.5, x ? '#ffbf40' : white) + dot(x, x ? -7 : -9, 1.5, x ? white : '#f67637')).join('')) +
      friend(105, -8, '#38d5d9', leaf(-1, -8, .45, 50, '#34a865'));
  }
  return { front, back, wings };
}

// The upper forms keep their existing costumes. These pairs fold in above
// the leaf when the friend is sleeping.
function sky(n, sleeping) {
  const night = n === 4;
  const cloud = path('M7 10Q-4 18 -23 12C-35 9 -34 -3 -28 -6C-28 -18 -14 -20 -10 -12Q-2 -15 5 -7Z', night ? '#5745aa' : '#508ceb') +
    path('M7 7Q-5 15 -23 9C-31 6 -31 -2 -25 -4C-25 -14 -15 -17 -11 -8Q-4 -12 5 -4Z', night ? '#7976df' : white) +
    (night ? moon(-17, -2, .75) + star(-7, 6, .48) + dot(-26, 2, 1.5, white)
      : line('M-25 2Q-17 8 -6 3M-17 9L-11 9', '#9adeff', 2.8));
  return { back: both(at(31, sleeping ? 71 : 79, sleeping ? .78 : 1, night ? 13 : 0, cloud)) };
}

function flight(n, sleeping) {
  const edge = n === 4 ? '#ec9733' : '#679be8';
  const feathers = path('M5 11Q-14 23 -19 13Q-26 13 -27 4C-34 0 -35 -14 -29 -25Q-24 -12 -7 -12Q0 -12 6 -6Z', edge) +
    path('M4 8Q-9 17 -16 12Q-5 9 -3 5Q-19 13 -24 5Q-15 6 -7 0Q-32 9 -30 -17Q-24 -8 -9 -9L8 -3Z', white) +
    path('M5 -4Q-7 -1 -23 -9Q-19 -3 -10 -2Q-7 9 6 6Z', n === 4 ? '#ffe19b' : '#cfe9ff') +
    (n === 4 ? star(-11, 0, .7, '#ec9729') : '');
  return { back: both(at(32, sleeping ? 69 : 79, sleeping ? .79 : n === 4 ? 1 : .9, n === 4 ? 12 : 0, feathers)) };
}

function breeze(n, sleeping) {
  const moonlit = n === 4;
  const curl = path('M6 4Q-1 18 -20 17Q-28 15 -26 9C-39 3 -32 -23 -16 -18Q-7 -16 -6 -9L7 -7Z', moonlit ? '#6049a5' : '#7485e5') +
    path('M6 5C-3 9 -21 16 -27 2C-35 -14 -10 -22 -12 -7C-14 -1 -19 -3 -20 -7C-25 -3 -20 5 -10 1L4 -4Z', '#d2daff') +
    line('M-25 -5Q-21 -15 -15 -10M-22 11Q-13 15 -3 9', white, 2.5) +
    (moonlit ? moon(-17, -8, .7) + star(-24, 4, .45) : '');
  return { back: both(at(32, sleeping ? 65 : 71, sleeping ? .83 : 1, moonlit ? 13 : -5, curl)) };
}

function holly(n, sleeping) {
  const bell = at(-16, 5, 1, -22, dot(0, 7, 3.3, '#ad4a17') +
    path('M-10 6C-5 3 -11 -8 0 -8S5 3 10 6Q0 10 -10 6', '#e88415') +
    path('M-8 5C-5 -2 -7 -6 0 -6Q5 -7 5 4Z', gold) +
    line('M-4 1Q-4 -4 -1 -4M-8 5L8 4', light, 2));
  const sprig = path('M6 11Q-4 16 -11 9Q-23 13 -30 5Q-26 3 -26 -2Q-34 -8 -31 -20Q-21 -14 -15 -20Q-12 -13 -3 -16Q5 -10 6 11', '#117363') +
    path('M6 8Q-18 2 -28 -15Q-22 -10 -17 -14Q-9 -7 -5 -11Z', '#48c887') +
    bell + dot(-10, -5, 4.5, '#d72f47') + dot(-12, -6, 1.5, '#ffadb6') +
    (n === 4 ? dot(-16, -9, 4.4, '#fa4961') + dot(-17, -10, 1.5, '#ffd0be') + star(-25, -8, .63) : '');
  return { back: both(at(31, sleeping ? 71 : 80, sleeping ? .78 : n === 4 ? 1 : .92, n === 4 ? 8 : -8, sprig)) };
}

function frost(n, sleeping) {
  const shard = (a, k, fill) => at(0, 0, k, a,
    path('M0 5L-9 -17L0 -34L9 -17Z', '#477fc6') +
    path('M0 1L-6 -17L0 -28L6 -17Z', fill) + path('M0 1L-6 -17L0 -28Z', '#e8ffff'));
  const ice = shard(-109, .9, '#6dd3f2') + shard(-49, 1.12, '#69c5f8') + shard(-80, .96, '#76a4ed') +
    (n === 4 ? at(-13, -2, 1, 0, [0, 60, 120].map(a =>
      at(0, 0, 1, a, line('M0 -7V7', white, 2.4))).join('')) : '');
  return { back: both(at(31, sleeping ? 72 : 83, sleeping ? .76 : n === 4 ? 1 : .89, n === 4 ? -4 : -15, ice)) };
}

function reef(n, sleeping) {
  // The garden grows up around the sides of the shell, clear of the two fish.
  const fronds = leaf(1, 2, 1.17, -34, '#119877') + leaf(4, 1, .95, -64, '#75c449');
  const coral = line('M0 5Q-16 -5 -12 -24M-10 -10Q-19 -13 -18 -19M-12 -16Q-5 -18 -5 -27', '#ef5574', 5.2) +
    dot(-12, -24, 2.8, '#ffb378') + dot(-18, -19, 2.8, '#ffb378') + dot(-5, -27, 2.8, '#ffb378');
  return { back: both(at(18, sleeping ? 59 : 52, sleeping ? .78 : 1, 0,
    fronds + (n === 4 ? coral : ''))) };
}

function surf(n, sleeping) {
  // Leave the tail on its own side. A wave breaks under it and lifts the other fin.
  const wave = path('M1 -4C-18 -4 -24 7 -32 -8Q-37 16 6 12Z', '#147bbe') +
    path('M4 -2Q-10 -4 -16 0Q-25 4 -30 -4Q-27 11 4 9Z', '#6ce5f4') +
    path('M-31 -5C-29 -11 -21 -7 -20 -6Q-10 -12 -3 -3Q-10 -5 -17 0Q-27 4 -31 -5', white);
  const fin = path('M4 0Q-9 -16 -22 -12Q-15 -4 -19 0Q-20 8 -14 14Q-2 12 6 6Z', '#3569ce') +
    path('M4 1Q-9 -10 -17 -9Q-11 0 -16 7L4 5Z', '#68cbfa') +
    line('M0 3L-12 -4', '#d2f5ff', 2.2) + (n === 4 ? star(-11, 0, .66) : '');
  const foam = mirror(at(34, 96, 1, 0, wave)) + (n === 4 ? at(39, 98, .93, 0, wave) : '');
  const back = (sleeping ? '' : foam) + mirror(at(21, sleeping ? 76 : 74, sleeping ? .75 : 1, n === 4 ? 12 : 0, fin));
  // Finlo has a wide body. Continue the base under narrower wild bodies too.
  return { back, wings: line('M87 76L101 76', '#3569ce', 9) + back };
}

function lantern(n, sleeping) {
  const fin = path('M6 5C-3 16 -19 20 -23 10Q-18 6 -21 1Q-29 -4 -26 -21Q-9 -25 6 -8Z', '#5949b9') +
    path('M5 4Q-18 7 -24 -18Q-9 -17 5 -6ZM4 7Q-8 16 -19 10Q-15 7 -17 3Z', '#9676ed') +
    line('M1 3Q-9 -1 -17 -11M0 5L-13 9', '#cbc7ff', 2) +
    dot(-19, -13, 3.4, gold) + dot(-13, 9, 2.6, gold) +
    (n === 4 ? star(-12, -4, .94) + dot(-8, -13, 1.8, light) : '');
  return { back: both(at(25, sleeping ? 69 : 78, sleeping ? .75 : 1, n === 4 ? 8 : -8, fin)) };
}

function lily(n, sleeping) {
  const pad = path('M6 -3C-10 -16 -29 -9 -24 0Q-25 13 4 10Z', '#157b63') +
    path('M6 -4C-8 -14 -26 -10 -24 -2L-15 0L-23 2Q-20 10 5 5Z', '#8cd458') +
    line('M-1 0L-12 -5M-4 1L-14 4', '#cef5a4', 1.8);
  const mist = path('M5 -2Q-2 -2 -7 -6C-12 -19 -20 -18 -21 -10Q-28 -8 -26 -1Q-24 6 -5 5Z', '#52aae4') +
    path('M5 -3Q-4 -2 -9 -10C-11 -16 -19 -14 -19 -8Q-26 -7 -24 -3Q-20 3 -5 2Z', white);
  const flower = fan(-14, -3, .64, [-45, 45], '#f25b9b') + petal(-14, -3, .78, 0, '#ff95b4') + disk(-14, -4, .6);
  return { back: both(at(24, sleeping ? 74 : 91, sleeping ? .75 : 1, -4, n === 4
    ? at(1, 10, 1, 0, mist) + pad + flower
    : pad + splash(-13, -2, .87, -32) + splash(-11, -6, .67, -4))) };
}

function plumage(n, sleeping) {
  const feather = (k, a, color) => at(0, 0, k, a,
    path('M4 3C-9 10 -11 -21 0 -33C3 -16 16 -5 4 3', color) + line('M0 0L-1 -18', '#ffffff8f', 2));
  if (n < 3) {
    const down = feather(.85, -110, n === 1 ? '#66c9cb' : '#ffbd2e') +
      feather(.96, -73, '#159888') + feather(.75, -74, '#74e1d7');
    return { back: both(at(32, sleeping ? 71 : 81, sleeping ? .71 : n === 1 ? .78 : .9, 0, down)) };
  }
  const plume = feather(.95, -117, '#e7485e') + feather(1.05, -91, '#ffbd2e') +
    feather(1.18, -61, '#159888') + feather(.8, -66, '#49d8cb');
  const music = n === 4 && !sleeping ? note(5, 46, .71, -9) + note(113, 42, .65, -11) : '';
  const wings = both(at(32, sleeping ? 69 : 80, sleeping ? .78 : n === 4 ? 1 : .9, n === 4 ? 7 : -7, plume));
  return { back: wings + music, wings };
}

// Hammy's exercise wheel starts powering a tiny planet.
function wheel(n, sleeping) {
  const rim = dot(0, 0, 16, '#a35243') + dot(0, 0, 13, '#ffcf51') + dot(0, 0, 10.5, '#855053');
  const hub = n === 3 ? [0, 60, 120].map(a => at(0, 0, 1, a, line('M-11 0H11', '#ffb850', 2))).join('') +
    dot(0, 0, 6, '#df7223') + path('M-1 -8L-5 1H-1L-2 8L5 -2H1L3 -8Z', light)
    : dot(0, 0, 11, '#348ddd') + path('M-11 0Q-10 -9 -2 -11L2 -7L0 -5L-4 -5L-3 -2L0 0L-3 5L-5 7L-6 2ZM4 1L8 -4L11 0Q10 7 3 10L5 6L2 4Z', '#7fe28c');
  return { back: both(at(sleeping ? 19 : 15, sleeping ? 71 : 80, sleeping ? .81 : 1, -9,
    line('M9 2L23 5', '#ac5635', 8) + rim + hub + line('M-9 -10Q-6 -13 -2 -13', light, 2.4))) };
}

function sneakers(n, sleeping) {
  const shoe = path('M5 8Q-4 14 -28 9L-30 4Q-32 -5 -20 -6L-11 -16L-2 -10L5 -12Z', '#7756c6') +
    path('M3 3Q-9 10 -28 5Q-30 -4 -19 -3L-10 -12L-7 -8L5 -6Z', '#fc6195') +
    path('M-28 3Q-17 8 3 1L4 6Q-10 12 -27 7Z', white) +
    line('M-18 -6L-14 -3M-14 -10L-10 -7', light, 2.4) +
    (n === 4 ? path('M-16 2Q-8 -3 -12 -14Q-2 -11 0 -7L2 -2Q-6 3 -16 2', gold) + star(-7, -4, .55) : '');
  return { back: both(at(31, sleeping ? 72 : 81, sleeping ? .79 : 1, n === 4 ? 23 : 5, shoe)) };
}

function parcels(n, sleeping) {
  const box = path('M-11 -7H11V12H-11Z', n === 4 ? '#7036a7' : '#127465') +
    path('M-11 -4H7V9H-11Z', n === 4 ? '#b778d7' : '#2fc48e') +
    path('M-13 -10H13V-4H-13ZM-3 -10H3V12H-3Z', '#db3651') +
    path('M-2 -9H2V10H-2Z', '#ff6973') +
    path('M0 -9C-24 -11 -9 -28 0 -13C9 -28 24 -11 0 -9', '#ec9c24') +
    path('M-2 -12Q-10 -19 -9 -14ZM2 -12Q10 -19 9 -14Z', light) + disk(0, -11, .58);
  const extra = n === 4 ? at(0, -20, .92, 0, path('M-11 -7H11V8H-11Z', '#2fc48e') +
    path('M-11 -7H11V-3H-11ZM-2 -7H2V8H-2Z', gold) + star(1, -7, .74)) : '';
  return { back: both(at(sleeping ? 20 : 15, sleeping ? 75 : 83, sleeping ? .77 : 1, -9,
    line('M7 2L24 0', '#187765', 9) + extra + box)) };
}

function speed(n, sleeping) {
  const bolt = path('M7 14L-20 9L-16 3L-35 -17L-8 -11L-12 -6L6 -6Z', '#e95825') +
    path('M6 9L-15 7L-11 2L-28 -13L-13 -10L-16 -4L5 -3Z', '#ffcf23') +
    path('M0 4L-6 3L-22 -10L-16 -9L-18 -6Z', '#fff8ac');
  const sparks = n === 4 ? line('M-27 6L-21 7M-19 15L-6 17', '#ed7926', 3.2) + star(-19, -20, .58, gold) : '';
  return { back: both(at(32, sleeping ? 69 : 78, sleeping ? .74 : n === 4 ? 1 : .9, n === 4 ? 7 : -6, sparks + bolt)) };
}

function pillows(n, sleeping) {
  const tuft = path('M-15 -12Q-18 -22 -10 -16Q1 -20 11 -14Q18 -18 15 -8Q19 2 14 10Q19 19 9 15Q-1 18 -11 13Q-21 17 -16 7Q-19 -2 -15 -12', '#5547b6') +
    path('M-13 -12Q-1 -17 10 -11Q15 1 11 11Q-2 15 -13 10Q-17 -1 -13 -12', '#9e91f6') +
    line('M-10 -10Q-6 -13 -2 -12', '#e8e4ff', 2) +
    (n === 4 ? moon(-4, 0, .86) + star(-9, 6, .35) : star(-4, 0, .95, gold));
  return { back: both(at(17, sleeping ? 72 : 79, sleeping ? .76 : n === 4 ? 1 : .92, n === 4 ? 11 : -14, tuft)) };
}

function laurels(n, sleeping) {
  const top = n === 4 ? leaf(-25, -9, .74, -12, gold) : '';
  const crown = line('M8 13Q-24 13 -25 -11', '#d08020', 3.6) + top +
    leaf(-21, 1, .77, -39, '#ffac22') + leaf(-21, 1, .75, 15, '#f7d044') +
    leaf(-12, 9, .76, -73, '#e8901e') + leaf(-12, 9, .73, -12, gold) +
    leaf(-1, 13, .8, -99, '#f8bf21') + leaf(-1, 13, .69, -40, '#ffe697');
  return { back: both(at(32, sleeping ? 70 : 81, sleeping ? .77 : .97, 0, crown)) };
}

function aurora(n, sleeping) {
  const lights = path('M6 -8Q-17 -2 -32 -23L-26 7Q-8 20 7 10Z', '#4d56bd') +
    path('M6 -8Q-17 -2 -32 -23L-29 -6Q-16 8 7 2Z', '#2ac4c3') +
    path('M6 -8Q-17 -2 -32 -23Q-27 -12 -26 -7Q-23 -7 -22 -3L-19 -6L-16 -1Q-9 -6 6 -4Z', '#92fbb6') +
    path('M-27 0Q-12 9 7 4L6 10Q-11 14 -26 5Z', '#b48cff') +
    (n === 4 ? star(-18, -4, .9) + star(-10, 5, .47) : '');
  return { back: both(at(31, sleeping ? 72 : 81, sleeping ? .74 : n === 4 ? 1 : .9, n === 4 ? 7 : -9, lights)) };
}

function pearls(n, sleeping) {
  const pearl = (x, y) => dot(x, y, 4.8, '#b170c7') + dot(x, y, 3.6, '#ffd9ea') + dot(x - 1, y - 1, 1.8, white);
  const strand = sleeping ? pearl(-16, 5) + pearl(-14, -5) + pearl(-9, -14) + pearl(-1, -21)
    : pearl(-21, -6) + pearl(-17, -17) + pearl(-10, -26) + pearl(0, -32);
  const coral = line('M4 13Q-18 15 -18 1M-15 9Q-25 9 -26 0M-13 11L-8 -1', '#ed5461', 4.6) +
    dot(-26, 0, 2.6, gold) + dot(-18, 1, 2.6, gold) + dot(-8, -1, 2.6, gold);
  return { back: both(at(27, sleeping ? 51 : 45, sleeping ? .87 : 1, 0, strand +
    (n === 4 ? at(1, sleeping ? 11 : 1, 1, 0, coral) : ''))) };
}

function shells(n, sleeping) {
  const scallop = path('M7 8Q-4 18 -15 12Q-28 15 -28 3Q-38 -3 -28 -11Q-29 -22 -18 -21Q-9 -29 1 -16Z', '#d03e85') +
    path('M6 7Q-9 13 -15 9Q-26 13 -24 1Q-34 -2 -24 -10Q-25 -19 -17 -17Q-8 -24 0 -12Z', '#ff92ac') +
    line('M3 6L-23 1M3 6L-22 -8M3 6L-15 -16M3 6L-11 9', '#ffe4ba', 2.6) +
    (n === 4 ? dot(-16, 0, 6, '#25adbc') + dot(-17, -1, 4, '#73f2dd') + dot(-18, -2, 1.9, white) : '');
  return { back: both(at(31, sleeping ? 75 : 83, sleeping ? .78 : .98, n === 4 ? 6 : -9, scallop)) };
}

function vines(n, sleeping) {
  // The right side stays clear for the curled tail.
  const ropes = line('M37 67Q12 87 3 62M3 89V57', '#835638', 3.8) +
    (n === 4 ? line('M3 83Q14 102 37 84M13 73V92M24 74V92', '#835638', 2.8) +
        [4, 11, 18, 25, 32].map((x, i) => at(x, [85, 90, 92, 91, 87][i], 1, [38, 17, 0, -10, -23][i],
          line('M0 0v7', '#dd9144', 5.8) + line('M0 0v2', '#ffd06b', 5.8))).join('')
      : path('M3 64Q14 91 36 66Q18 121 3 64', '#27ab82') +
        line('M7 75Q16 90 28 79', '#b6df5c', 3)) +
    leaf(4, 66, .64, 46, '#289457') + leaf(4, 66, .68, 11, '#8acf40');
  return { back: sleeping ? at(5, 6, .87, 0, ropes) : ropes };
}

function fern(n, sleeping) {
  const frond = line('M6 13Q-17 8 -25 -11', '#126d55', 3) +
    leaf(-22, -5, .76, -25, '#4bb765') + leaf(-17, 3, .64, -66, '#198453') +
    leaf(-17, 3, .67, 1, '#9bc73f') + leaf(-6, 10, .82, -89, '#0f9369') +
    leaf(-6, 10, .68, -14, '#5ec264');
  const wings = both(at(32, sleeping ? 77 : 84, sleeping ? .77 : 1, 0, frond +
    (n === 4 ? leaf(-5, 5, .76, 8, '#b8d647') : '')));
  const chick = at(sleeping ? 13 : 10, sleeping ? 58 : 60, .85, -12,
    path('M-3 3L-15 -1L-10 6Z', '#236ea1') + dot(0, 0, 10, '#38a8dd') +
    dot(0, 5, 8, '#faffde', 5) + path('M9 -3L15 0L9 2Z', '#ff9d27') +
    line('M1 -2q2 3 5 0', ink, 1.7) + dot(-6, 2, 5, '#337ccd', 3));
  return { back: n === 4 ? wings + chick : wings, wings };
}

function rainbow(n, sleeping) {
  const colors = n === 4 ? ['#ff4e70', '#ff9943', '#ffda49', '#4cc779', '#389be5', '#8655d7']
    : ['#f65e82', '#ff934d', '#ffce55'];
  const arch = colors.map((c, i) => {
    const r = 30 - i * 3.5;
    return line('M'+(-r)+' 0A'+r+' '+r+' 0 0 1 0 '+(-r)+'q12 0 21 9', c, 4.3);
  }).join('') + dot(-24, 1, 8, '#60b6de') + dot(-24, -1, 7, white) +
    dot(-15, 2, 6, '#bceafd') + dot(-16, 0, 5.4, white);
  return { back: both(at(31, sleeping ? 56 : 62, sleeping ? .82 : 1, 0, arch)) };
}

function wreath(n, sleeping) {
  const petals = (color, radius) => [0, 72, 144, 216, 288]
    .map(a => at(0, 0, 1, a, dot(0, -4.7, radius, color, radius + .9))).join('');
  const flower = (x, y, k, color) => at(x, y, k, 0,
    (color === white ? petals('#ffc58c', 4.5) : '') + petals(color, 3.8) +
    dot(0, 0, 3.7, color === white ? '#ffae31' : light) + dot(-.8, -1, 1.4, white));
  const front = line('M30 41Q60 28 90 41', '#409b68', 4) + both(
    leaf(48, 36, .65, -38, '#60bf66') + flower(30, 42, .84, '#ff669a') + flower(44, 37, .88, '#ffbf40')) +
    flower(60, 34, n === 1 ? 1 : 1.16, n === 1 ? '#b153de' : white);
  let back = '';
  if (n >= 3) {
    // Keep the wings' double tips, with a matching pair of meadow flowers.
    back = both(at(31, sleeping ? 71 : 84, sleeping ? .8 : 1, 0,
      path('M7 1Q-7 -19 -28 -19Q-29 -6 -20 -1L-30 6Q-25 16 -9 12L-7 18Q7 17 7 1', '#38976e') +
      path('M5 4Q-7 -5 -23 -14Q-20 1 -11 2L-24 6Q-9 13 5 4', '#91d471') +
      flower(-16, 1, .77, n === 4 ? '#ff93b9' : white)));
  }
  return { front, wings: back, back: n === 4 ? back + moon(93, 18, .72) : back };
}

function sprout(n, sleeping) {
  let front = at(60, 36, n === 4 ? .88 : 1, 0,
    path('M0 0Q-4 -21 16 -22Q19 -4 0 0', '#258d63') +
    path('M0 0Q-4 -21 16 -22Q8 -9 0 0', '#87d967') +
    line('M0 0Q4 -10 12 -17', '#267350', 2));
  if (n >= 3) front += leaf(60, 34, .78, -55, '#4bb16c');
  let back = '';
  if (n === 2 && !sleeping) {
    front += at(108, 60, 1, 0, path('M-6 0V-15H6V0Q1 3 -6 0', '#f69155') +
      path('M-6 0V-15H4V-9Q2 -6 0 -11V0Z', '#ffdc89') +
      path('M-10 -1Q0 0 10 -1C9 5 -9 5 -10 -1', '#a8603c') +
      line('M0 -15V-19', '#88434d', 2) + dot(0, -23, 10, '#ffd5533d') +
      path('M0 -17C-9 -18 -3 -26 1 -31C0 -25 10 -19 0 -17', '#ff7a30') +
      path('M0 -17Q-5 -19 0 -25Q5 -19 0 -17', '#ffef89'));
  }
  if (n >= 3) {
    const frond = path('M7 1Q-13 -21 -28 -10Q-27 4 -14 5Q-21 7 -22 14Q-1 20 7 1', '#6dbb92') +
      path('M5 1Q-11 -16 -25 -9Q-20 1 -8 3Q-14 7 -18 12Q-5 14 5 1', '#efffff') +
      line('M1 1Q-7 -5 -19 -7M-2 2L-12 9', '#8ee2bb', 2);
    const wave = path('M6 4Q-4 18 -25 9Q-35 3 -30 -8C-25 -20 -10 -18 -9 -9Q-18 -9 -14 -3Q-9 2 6 -2', '#288fcf') +
      path('M5 2Q-4 16 -24 7C-39 -2 -22 -21 -12 -11Q-21 -12 -17 -3Q-11 5 5 0', '#6ce2ec') +
      path('M-28 1C-31 -11 -17 -16 -12 -11Q-21 -12 -17 -3Q-20 -6 -21 -4Q-26 -6 -28 1', white) +
      line('M-17 5Q-11 8 -4 5', white, 2.4);
    back = both(at(32, sleeping ? 70 : 81, sleeping ? .82 : 1, 0, n === 4 ? wave : frond));
  }
  return { front, back };
}

function sunrise(n, sleeping) {
  const front = path('M35 23L48 33L60 17L72 33L85 23L84 44Q60 49 36 44Z', '#ed9117') +
    path('M37 27L48 36L60 20L72 36L83 27L82 42Q60 46 38 42Z', '#ffda36') +
    path('M38 27L42 42L48 36ZM60 20L60 39L51 34ZM83 27L80 41L74 35Z', '#fff291') +
    line('M39 41Q60 45 81 41', '#ffe887', 2.5) +
    both(dot(44, 37, 2.7, '#17add8') + dot(43.4, 36, 1, white)) +
    path('M60 29L65 35L60 41L55 35Z', '#ed4775') +
    path('M60 29L60 35H55Z', '#ffd4db');
  let back = '';
  if (n === 2 && !sleeping) {
    const footprint = (x, y, a) => at(x, y, .9, a, dot(0, 0, 6.4, '#df8022', 4.8) +
      dot(0, -.8, 5, '#ffe978', 3.4) + dot(-4, -7, 2, '#d67423') + dot(1, -8, 2.4, '#e58a18') + dot(6, -6, 2, '#d67423'));
    back = footprint(9, 94, 24) + footprint(24, 107, 40);
  }
  if (n >= 3) {
    back = both(at(31, sleeping ? 70 : 82, sleeping ? .75 : 1, 0,
      path('M4 13H-21C-35 12 -35 -3 -25 -4C-25 -19 -8 -19 -6 -11Q3 -15 7 -3Z', '#ec9b2e') +
      path('M4 10H-20C-32 10 -32 -3 -23 -2C-22 -17 -9 -16 -7 -8Q3 -11 7 -2Z', '#ffd761') +
      path('M4 6H-21C-28 6 -29 -1 -20 -1Q-16 -17 -7 -5Q0 -7 4 6', '#fff5ce')));
    if (n === 4) back += both(sleeping ? star(21, 33, .85, gold)
      : line('M30 30L26 19M13 54L4 50', '#ffb524', 3.7) + dot(7, 63, 2.3, gold));
  }
  return { front, back };
}

const mail = (x, y, k, a) => at(x, y, k, a,
  path('M-13 -9H13V9H-13Z', '#89aee7') + path('M-12 -8H12V8H-12Z', white) +
  path('M-12 -8L0 4L12 -8Z', '#afd8ff') + path('M-12 -8L0 1L12 -8Z', white) + at(0, 1, .6, 0, heart('#ff4f72')));
function snail(n, sleeping) {
  const back = n < 3 ? '' : both(at(36, 69, n === 3 ? .55 : sleeping ? .8 : 1, n === 3 ? -18 : sleeping ? -33 : 0,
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
    at(sleeping ? 2 : 0, sleeping ? 4 : 0, sleeping ? .81 : 1, 0,
    mail(23, 80, .92, -27) + mail(27, 83, .95, 10) +
    path('M9 85L41 80L45 103Q45 107 37 108L18 111Q13 112 12 104Z', '#944632') +
    path('M9 84L41 79L42 92Q31 101 12 97Z', '#f79544') + disk(27, 96, .65));
  front += at(84, 91, 1, 8, dot(0, 1, 18, '#e5703a') + dot(-1, -1, 16, '#ffb34e') +
    line('M3 16C-17 16 -18 -11 -1 -11C14 -11 11 8 0 6C-7 5 -5 -4 0 -2', '#ffeb96', 4));
  if (n === 2) front += mail(34, 91, 1.18, -17);
  if (n === 4) front += mail(sleeping ? 55 : 7, sleeping ? 0 : 8, .83, -23) +
    mail(sleeping ? 94 : 106, sleeping ? -2 : 1, sleeping ? .79 : 1.07, 20) + star(12, 31, .75);
  return { front, back };
}

const apple = (x, y, k, a) => at(x, y, k, a,
  line('M0 -7L2 -19', '#783d30', 3) + leaf(2, -15, .55, 62) +
  path('M0 -12C-26 -24 -20 17 -6 15Q0 13 6 15C19 18 27 -23 0 -12', '#ce234f') +
  dot(-3, -2, 13, '#ff4b57') + line('M-11 -3Q-10 -8 -6 -8', '#ffddab', 3.6));
function hedgehog(n, sleeping) {
  const back = both(path(`M60 17L45 7L42 21L23 14L26 30L7 29L15 44L0 48L12 65L1 77L17 80L8 ${sleeping ? 87 : 97}L29 96L28 107L60 99Z`, '#904644') +
    path('M61 25L50 19L45 31L31 26L31 40L15 37L24 57L11 55L24 75L14 86L42 90L61 70Z', '#c56b47') +
    dot(33, 38, 11, '#ffca95') + dot(33, 38, 6, '#ed8163'));
  let front = path('M35 41Q57 20 85 41Q68 35 60 51Q52 36 35 41', '#af5842') +
    dot(60, 69, 3.3, '#53333e', 2.8) + dot(59, 68, 1, white) +
    leaf(51, 35, 1.13, -60, '#ef9d22');
  if (n >= 2) front += apple(63, 23, 1, -9);
  if (n === 4) front += apple(32, 27, .8, -24) +
    at(90, 29, sleeping ? .68 : 1, 0,
      line('M0 0L13 -33', '#583552', 2.8) + path('M13 -34Q26 -25 36 -31L30 -25L34 -18Q21 -14 7 -21Z', '#1d99ca') +
      star(20, -24, .61));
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
    dot(60, sleeping ? 72 : 74, 3.5, '#582e35', 2.6) + path('M55 81H65L64 87H56Z', white) + line('M60 82V86', '#ce9268', 1.2);
  if (n >= 2) front += path('M25 86Q60 96 95 86L92 95L61 109L28 95Z', '#d1254e') +
    line('M29 90Q60 103 91 90', '#ff5960', 5) + at(61, 99, .66, 0, path('M0 5L-9 -4H9Z', white)) + note(81, 16, .94, 21);
  if (n >= 3) front += echo(14, sleeping ? 68 : 86, -21);
  if (n === 4) front += echo(sleeping ? 109 : 105, sleeping ? 79 : 86, 21) + note(sleeping ? 17 : 9, 21, .86, -24) +
    (sleeping ? note(122, 62, .65, 26) : note(113, 55, .7, 12)) + note(52, 18, 1.05, 2);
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
function elephant(n, sleeping) {
  const back = both(path('M46 44C32 13 0 11 -3 39C-5 50 0 60 7 62C6 79 24 83 39 69Z', '#8174d6') +
    path('M45 42C31 15 2 14 -1 39C-2 51 3 57 11 59C9 73 23 80 37 68Z', '#aaa2fa') +
    path('M37 46C27 26 6 22 5 41C4 51 10 54 17 54C12 63 21 73 32 64Z', '#fa95bc') +
    path('M32 43C21 31 8 34 8 45Q8 52 17 54C12 63 21 73 32 64Z', '#ffb9cf') +
    line('M5 33Q9 24 19 25', '#ede1ff', 3));
  const resting = n === 1 || sleeping;
  // Leave one corner of the smile visible behind the curl.
  let front = sleeping ? '' : line('M44 79Q47 86 55 84', ink, 2.6);
  front += resting
    ? path('M51 71C47 98 77 103 83 81L74 79C73 89 65 85 68 72Z', '#8576d9') +
      path('M51 71C51 95 76 98 82 80Q78 77 73 78C74 85 64 85 68 71Q60 68 51 71', '#b3a7ff') +
      path('M73 80Q69 74 79 77Q87 80 82 84Q80 80 73 80', '#d2c5ff') +
      line('M74 78Q78 78 81 81', '#8576d9', 2.4) +
      line('M55 78Q56 83 60 85', '#e4deff', 2.7)
    : path('M51 71C47 107 97 108 101 74L91 71C93 90 67 92 69 71Z', '#8171d6') +
      path('M51 71C51 102 93 101 101 73Q96 66 90 70C92 89 67 90 69 71Q60 68 51 71', '#b3a7ff') +
      path('M91 74C89 72 88 68 94 68Q106 68 101 76Q101 72 91 74', '#d8d1ff') +
      line('M93 70Q97 69 100 72', '#8576d9', 2.6) +
      line('M55 78Q57 88 67 90', '#e4deff', 2.7);
  front += line('M55 73Q59 71 64 73M57 77Q60 76 63 77', '#9285e0', 1.8);
  if (n <= 2) front += path('M48 34Q45 21 62 19Q57 23 58 27Q68 20 74 28Q68 28 67 34Z', '#b8b2ff');
  if (n === 2 && sleeping) front += splash(78, 79, .39, 50);
  if (!resting) {
    front += path('M96 70C95 54 100 36 109 40C116 44 101 50 99 70Z', '#13a6ed') +
      line('M98 61Q100 48 107 43', '#99f3ff', 2.4) + splash(108, 38, .68, 34) + splash(107, 54, .48, 69);
    front += n === 2 ? splash(94, 53, .78, -21) :
      path('M95 70C96 36 93 18 79 14C96 11 102 45 98 70Z', '#25bfec') +
      line('M88 17Q96 23 97 38', '#8cf6ff', 2.3) + splash(76, 11, .55, -55);
  }
  if (n === 3) front += line('M60 36Q59 26 63 21', '#20875b', 4) +
    leaf(60, 33, .85, -61) + leaf(60, 29, .97, 40, '#65bf43');
  if (n === 4) front += both(leaf(53, 39, 1.27, -77) + leaf(60, 38, 1.19, -35, '#84cf53')) +
    blossom(38, 31, .84, '#ff814f') + blossom(80, 31, .81, '#fff9eb') + blossom(59, 24, 1.16, '#ff4e83');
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
  if (n === 3) front += line('M56 0L70 -6L82 -5M70 -6L75 -11', '#9c4a31', 2.6) + bird(44, 1, .92, -7);
  if (n === 4) front += bird(29, 0, .87, 5) +
    [54, 72].map((x, i) => at(x, 0, .89, i ? 14 : -14, dot(0, 0, 10, gold) +
      dot(-4, -2, 1.55, ink) + dot(4, -2, 1.55, ink) + path('M-4 1H4L0 6Z', '#e65f26'))).join('') +
    path('M43 3Q63 7 85 3C84 20 44 21 43 3', '#9c4a31') + line('M44 5L72 11M57 13L84 6', '#eda94d', 3);
  return { front, back: '' };
}

const fivePoint = (x, y, k, a = 0) => at(x, y, k, a, path('M0 -10L3 -4L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -4Z', gold) +
  path('M0 -10L0 0L-10 -3L-3 -4Z', '#fff8b6'));
function cat(n, sleeping) {
  const back = both(path('M22 18Q21 8 29 12L55 33L31 54Z', '#5154a6') +
    path('M29 22L45 37L33 43Z', '#ff9fb7')) +
    at(0, sleeping ? -12 : 0, 1, 0,
      line('M81 93C112 117 125 86 110 76Q100 71 106 61', '#5154a6', 13) +
      line('M104 68Q104 63 106 61', '#ffd777', 13));
  let front = both(line('M41 77L25 75M41 81L28 85', '#444487', 1.9)) + fivePoint(42, 37, 1.03, -13);
  if (n >= 2) front += at(87, sleeping ? 85 : 96, 1, 0, dot(0, 0, 16, '#eb862c') + dot(-1, -2, 14, gold) +
    line('M-13 6Q-8 -8 6 -13M-10 10Q-3 -4 10 -9M-2 13Q-7 5 -13 1M-9 -6L-14 -8M-5 -10L-8 -13M13 -3L4 -6M12 3L-2 -1M9 10L0 5', '#fff7b0', 2));
  if (n >= 3) front += line(sleeping ? 'M99 85C130 96 111 42 100 37Q83 29 70 19' : 'M99 100C130 102 111 42 100 37Q83 29 70 19', gold, 2.6) +
    star(102, 39, .93) + fivePoint(114, 75, .58, 25);
  if (n === 3) front += line('M70 19Q60 8 43 20', gold, 2.6) + fivePoint(67, 16, .86, 20) + star(43, 19, .68);
  if (n === 4) front += at(sleeping ? 6 : 0, sleeping ? 1 : 0, sleeping ? .86 : 1, 0,
    path('M33 8L61 -6L88 8L109 -5L106 24L88 8L62 23Z', '#fff09776') +
    line('M33 8L61 -6L88 8L109 -5L106 24L88 8L62 23Z', '#ffd95b', 2.7) +
    [[33,8],[61,-6],[88,8],[109,-5],[106,24],[62,23]].map(([x,y])=>fivePoint(x,y,.62)).join('') +
    dot(49, 7, 3.5, '#9863c4') + star(11, 6, .68) + star(18, -6, .45, gold));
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
  const perch = sleeping ? 73 : 87;
  if (n >= 3) front += batling(16, perch);
  if (n === 4) front += batling(104, perch) + moon(60, 17, 1.19) + star(9, 15, 1, gold) + star(110, 9, .86);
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
    path(sleeping ? 'M54 69L60 66L66 69L60 71Z' : 'M53 69L60 66L67 69L60 74Z', '#ff9137') +
    line('M35 83Q60 95 85 83', '#f34a81', 6);
  const foot = n === 1 ? path('M38 102Q44 99 52 103L57 113Q45 111 30 115Z', '#ff8b38')
    : line('M40 107L39 113M51 107V114M55 114H30Q24 114 24 109', '#4275aa', 3) +
      path('M38 98L52 98L55 108H29Q27 102 38 102Z', '#eb3979') + line('M36 103L39 105M41 102L44 104', white, 2);
  front += both(sleeping ? at(6, 4, .88, 0, foot) : foot);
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
  if (n <= 2) {
    front += line('M44 9C54 1 36 2 47 -7M57 5Q63 0 57 -4', '#ffceed', 3);
    front += line('M39 18Q44 21 54 20', '#f7be87', 1.7);
  }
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
  const legs = sleeping ? 'M29 79Q14 76 10 84M36 87Q18 87 21 94'
    : 'M29 79Q10 76 7 87M36 87Q13 87 18 99M45 95Q25 99 30 108';
  const back = both(line(legs, '#cb3d51', 6) +
    line('M45 51Q41 36 30 32', '#d23850', 3.6) + dot(30, 32, 4.7, '#ff6959') + dot(29, 30, 1.8, '#ffd7ab'));
  // Keep the kelp between the fingers as the pincers fold in for a nap.
  const [x, y, size] = sleeping ? [17, 66, .78] : [10, 41, n === 1 ? .86 : 1];
  const gripAngle = sleeping ? -46 : 0;
  const claw = (holding) => at(x, y, size, holding ? gripAngle : -9,
    path('M1 13C-17 12 -23 -17 -2 -23Q-6 -14 1 -8Q7 -10 8 -18C20 -8 17 10 1 13', '#cf244c') +
    path('M0 8C-16 7 -20 -17 -2 -23Q-6 -14 1 -8Q7 -10 8 -18C19 -6 15 7 0 8', '#ff594e') +
    line('M-11 -6Q-11 -13 -6 -16', '#ffceab', 3) +
    (holding ? path('M-2 -8C5 -17 0 -25 12 -30S24 -26 33 -35C33 -21 26 -20 20 -20C11 -20 11 -6 0 -6Z', '#0b8866') +
      path('M-2 -8C5 -17 0 -25 12 -30S24 -26 33 -35Q32 -24 19 -24C9 -24 8 -10 -2 -8', '#78dd6f') +
      path('M-1 -5Q7 -8 8 -18Q17 -8 8 0Z', '#ff594e') : '') +
    path('M0 -7Q7 -9 8 -18Q10 -7 1 -5Z', '#ef374c'));
  let front = claw(n === 2) + mirror(claw(false));
  if (n === 1) front += path('M47 46Q50 39 61 39L58 42Q65 39 73 46L61 49L62 46L52 50Z', '#f86358');
  if (n >= 3) {
    front += both(path('M62 43Q51 56 32 51L39 45L33 38Q46 46 58 38Z', '#0a8f69') +
      path('M60 39C45 47 33 37 37 17C40 5 58 20 62 35Z', '#13915c') +
      path('M60 38C51 28 40 27 38 33Q31 5 49 17Q58 23 60 38', '#83e654') +
      path('M57 37Q39 40 40 32Q43 27 57 37Z', '#065e55') +
      line('M40 23Q40 17 45 19', '#dbff94', 2.7)) + dot(60, 39, 8.5, '#0f8457') +
      dot(60, 37, 7.5, '#b7ea57') + dot(58, 34, 2.6, '#edffb7');
  }
  if (n === 4) front += at(sleeping ? 12 : 0, sleeping ? 16 : 0, sleeping ? .8 : 1, 0,
    path('M29 88Q60 98 91 88Q100 99 111 100Q105 110 95 107Q91 115 78 111Q69 118 60 113Q51 118 42 111Q29 115 25 107Q15 110 9 100Q23 99 29 88', '#0a7d70') +
    both(path('M29 88L54 94Q44 110 32 107L35 100Q22 105 15 100Z', '#41bf79') +
      path('M37 92L51 94Q41 103 33 102Z', '#98e55e')) + petal(60, 92, .92, 180, '#71d65c') +
    both(blossom(30, 94, .59, '#ffde85')) + line('M41 93Q60 99 79 93', '#b6f77f', 3)) + blossom(60, 38, .72, '#fffdd9');
  return { front, back };
}

function whale(n, sleeping) {
  // Keep the tail clear of the sleep marks and inside the leaf when he turns.
  const back = sleeping
    ? path('M78 86Q104 92 104 75Q91 73 94 55Q104 58 108 67Q113 57 122 56Q124 72 112 77C114 95 98 100 78 94Z', '#337acc') +
      path('M88 91Q106 90 107 73L98 62L108 71L119 61Q118 70 109 74Q110 94 88 94Z', '#57b7f9')
    : path('M66 91C92 102 110 84 107 67Q88 64 91 43Q104 44 111 56Q116 43 127 38Q130 61 118 66C123 106 88 118 66 98', '#337acc') +
      path('M81 97Q115 96 111 63Q103 59 97 50L111 60L124 47Q124 59 115 63Q119 109 81 101Z', '#57b7f9');
  let front = dot(60, 93, 25, '#ddf8ff', 10) + line('M46 90L47 96M54 90L55 99M62 90L62 99M70 90L69 97', '#9cddfb', 2.3) +
    dot(60, 36, 8, '#387bbb', 4) + dot(60, 35, 5, '#153d90', 2);
  if (n >= 2) front += both(at(60, 37, n === 4 ? 1.26 : n === 3 ? 1.08 : .91, 0,
    path('M-2 0Q-6 -23 -25 -11Q-29 -22 -12 -22Q-3 -21 1 -11V0Z', '#18bbea') +
    line('M-1 -3Q-7 -26 -23 -16', '#affbff', 3.4) + splash(-25, -10, .53, -117)));
  if (n === 3) front += path('M40 6L59 -8L74 10Z', '#fff3bc') + path('M37 2L58 9L83 0L72 16L49 16Z', '#e62f54') +
    path('M37 2L58 9L49 16Z', '#ff8d60') + path('M58 9L83 0L72 16Z', '#ff5b50');
  if (n === 4) front += both(splash(26, 17, .71, -63) + dot(13, 22, 2.6, '#a5ffff')) +
    line('M57 8V-10', '#8e483d', 3) + path('M54 -11L30 4H54Z', white) +
    path('M55 -10L31 5H41L55 -6Z', '#ff4c54') + bird(72, 0, .92, 0) +
    path('M67 -11L83 -12L83 -8L68 -7Z', '#355492') +
    path('M27 5Q60 10 94 4L83 15Q58 21 39 15Z', '#cd2245') + line('M32 8Q61 12 88 7', '#ff7250', 3) +
    [46, 60, 74].map(x => dot(x, 12, 2.2, white)).join('');
  return { front, back };
}
