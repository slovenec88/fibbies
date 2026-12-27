// Native growth for the eleven families. Fragments have no IDs and can be shared across views.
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
const cache = new Map();
export function ornament(id, n) {
  const key = id + n;
  if (cache.has(key)) return cache.get(key);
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
