const tones = {
  violet: ['#fff0ff', '#edc4ff', '#c18aff', '#9453ef', '#6730bd', '#492399'],
  rose: ['#fff7e8', '#ffd5e4', '#ff9fc6', '#f66ca5', '#d54182', '#b63178'],
  blue: ['#f5fff7', '#abfffa', '#51ede7', '#10cacc', '#008ec9', '#3767bb'],
  honey: ['#fffedf', '#fff498', '#ffd035', '#ff9e21', '#ef5c21', '#b34743'],
  clear: ['#ffffff', '#f3ffff', '#cbf5ff', '#9adeff', '#8d97f7', '#cf88f0'],
};
export const glint = (x, y, r, d = 0) =>
  `<g transform="translate(${x} ${y}) scale(${r})"><path class="twink" style="animation-delay:-${d}s" d="M0 -1 Q.1 -.1 .78 0Q.1 .1 0 1Q-.1 .1 -.78 0Q-.1 -.1 0 -1" fill="#ffffec"/></g>`;
export function gem(x, y, w, h, ang = 0, key = 'violet', light = false) {
  const [a, b, c, d, e, f] = tones[key];
  return `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${w / 20} ${h / 40})">
 <path fill="${c}" stroke="${b}" stroke-width=".75" stroke-linejoin="round" d="M-9 0L-10 -29L-1 -40L9 -31L10 -5L5 0Z"/>
 <path fill="${a}" d="M-10 -29L-1 -40L-3 -28L-9 -24Z"/>
 <path fill="${b}" d="M-1 -40L9 -31L3 -25L-3 -28Z"/>
 <path fill="${e}" d="M9 -31L10 -5L5 0L3 -25Z"/>
 <path fill="${d}" d="M-3 -28L3 -25L5 0H-5Z"/>
 <path fill="${a}" opacity=".57" d="M-8 -25L-5 -27L-6 -9Z"/>
 <path fill="${f}" opacity=".6" d="M-9 0V-10L-1 -4L9 -17L10 -5L5 0Z"/>
 <path fill="${a}" opacity=".37" d="M-9 -10L9 -25V-22L-7 -8Z"/>
 ${light ? glint(-5, -33, 6, Math.abs(ang * 0.13 + x * 0.07)) : ''}</g>`;
}
export function cluster(x, y, s, angle = 0, key = 'violet') {
  return (
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">` +
    gem(-6, 0, 17, 43, -35, key) +
    gem(4, -2, 18, 53, 24, key) +
    gem(-3, 0, 24, 69, -6, key) +
    gem(-8, 2, 14, 24, -55, 'clear') +
    gem(8, 3, 14, 27, 42, key) +
    gem(0, 5, 16, 30, 9, key) +
    '</g>'
  );
}
// The same forms recur in the album, merge sheet and home scene. These SVG
// fragments contain no IDs, so each of the 20 forms can reuse its markup.
const forms = new Map();
export function growth(tone, n) {
  const key = tone + n;
  if (forms.has(key)) return forms.get(key);
  const pair = (f) => f(-1) + f(1);
  const crystal = (dx, y, w, h, a, k, lit = false) => gem(60 + dx, y, w, h, a, k, lit);
  let front = '',
    back = '';
  if (tone === 'violet') {
    // A low amethyst bud grows into a five-pointed diadem.
    if (n > 2) front += pair((t) => crystal(t * 18, 41, 11, 8 + n * 3, t * 48, 'violet'));
    if (n > 1) front += pair((t) => crystal(t * 9, 39, 14, 10 + n * 4, t * 24, 'violet'));
    front += crystal(0, 39, 13 + n * 1.6, 9 + n * 7, 0, 'violet', true);
    if (n === 4)
      back += pair((t) => crystal(t * 27, 83, 17, 32, t * 46, 'violet') + crystal(t * 26, 88, 13, 25, t * 82, 'rose'));
  } else if (tone === 'rose') {
    // Two rose quartz shoots grow into rabbit ears.
    back += pair((t) => crystal(t * 17, 44, 12 + n, 12 + 7 * n, t * 19, 'rose', t === 1));
    if (n >= 2) back += pair((t) => crystal(t * 22, 46, 11, 9 + 4 * n, t * 49, 'rose'));
    if (n >= 3) front += pair((t) => crystal(t * 19, 43, 9, 13, t * 68, 'rose'));
    if (n === 4)
      front += pair((t) => crystal(t * 17, 44, 8, 11, -t * 18, 'clear') + crystal(t * 22, 46, 7, 9, t * 116, 'rose'));
  } else if (tone === 'blue') {
    // A fan of aquamarine gills.
    for (let i = 0; i < n; i++)
      back += pair((t) =>
        crystal(t * 28, 56 + i * 5, 12, 23 + n * 2 - i * 1.7, t * (49 + i * 22), 'blue', i === 0 && t === -1),
      );
    if (n > 2) front += crystal(0, 36, 11, 5 * n, 0, 'blue', n === 4);
    if (n === 4) front += pair((t) => crystal(t * 6, 39, 8, 14, t * 36, 'clear'));
  } else if (tone === 'honey') {
    // Citrine grows like rays from a round back.
    for (let i = -n; i <= n; i++)
      back += crystal(i * 6, 57, 14, 20 + n * 9 - Math.abs(i) * 1.3, i * 16, 'honey', i === -1);
    if (n > 1) front += crystal(0, 46, 13, 5 * n, 0, 'honey');
    if (n > 2) front += pair((t) => crystal(t * 10, 48, 9, 16, t * 35, 'honey'));
    if (n === 4) back += pair((t) => crystal(t * 37, 82, 12, 20, t * 110, 'honey'));
  } else if (tone === 'clear') {
    front += crystal(0, 36, 11 + n * 1.9, 11 + 6 * n, 0, 'clear', true);
    if (n > 1) back += pair((t) => crystal(t * 25, 67, 17, 22 + n * 5, t * 41, 'clear'));
    if (n > 2) back += pair((t) => crystal(t * 29, 75, 15, 34, t * 71, 'clear'));
    if (n === 4) {
      back += pair((t) => crystal(t * 27, 85, 11, 28, t * 103, 'clear'));
      back += pair(
        (t) =>
          crystal(t * 25, 53, 9, 22, t * 60, 'rose') +
          crystal(t * 29, 67, 9, 20, t * 80, 'honey') +
          crystal(t * 29, 82, 9, 19, t * 97, 'blue'),
      );
      front += pair((t) => crystal(t * 9, 37, 9, 18, t * 32, 'clear'));
    }
  }
  if (n >= 3) front += crystal(0, 99, 10, 13, 0, tone, n === 4);
  const form = { front, back };
  forms.set(key, form);
  return form;
}
