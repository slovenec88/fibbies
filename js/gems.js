const tones = {
  emerald: ['#f3ffdb', '#bcffad', '#6effae', '#12d38d', '#069f71', '#035761'],
  ruby: ['#fff0dd', '#ffc6d1', '#ff727d', '#fe275c', '#ce0055', '#910346'],
  violet: ['#fff0ff', '#edc4ff', '#c18aff', '#9453ef', '#6730bd', '#492399'],
  rose: ['#fff7e8', '#ffd5e4', '#ff9fc6', '#f66ca5', '#d54182', '#b63178'],
  blue: ['#f5fff7', '#abfffa', '#51ede7', '#10cacc', '#008ec9', '#3767bb'],
  honey: ['#fffedf', '#fff498', '#ffd035', '#ff9e21', '#ef5c21', '#b34743'],
  clear: ['#ffffff', '#f3ffff', '#cbf5ff', '#9adeff', '#8d97f7', '#cf88f0'],
  prism: ['#ffffff', '#fff196', '#ff749c', '#44dec3', '#539dff', '#934ee7'],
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
// fragments contain no IDs, so each form can reuse its markup.
const forms = new Map();
export function growth(tone, n, sleeping = false) {
  const key = tone + n + (sleeping ? 'z' : '');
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
    const length = sleeping ? 22 + n : 23 + n * 2;
    for (let i = 0; i < n; i++)
      back += pair((t) =>
        crystal(t * 28, 56 + i * 5, 12, length - i * 1.7, t * (49 + i * 22), 'blue', i === 0 && t === -1),
      );
    if (n > 2) front += crystal(0, 36, 11, 5 * n, 0, 'blue', n === 4);
    if (n === 4) front += pair((t) => crystal(t * 6, 39, 8, 14, t * 36, 'clear'));
  } else if (tone === 'honey') {
    // Fold the tallest fan inward for sleep to clear the leaf and the Zs.
    const tucked = n === 4 && sleeping;
    const spread = tucked ? 3 : n === 4 ? 5 : 6;
    for (let i = -n; i <= n; i++)
      back += crystal(i * spread, 57, 14, 20 + n * 9 - Math.abs(i) * 1.3, i * (tucked ? 13 : 16), 'honey', i === -1);
    if (n > 1) front += crystal(0, 46, 13, 5 * n, 0, 'honey');
    if (n > 2) front += pair((t) => crystal(t * 10, 48, 9, 16, t * 35, 'honey'));
    if (n === 4) back += pair((t) => crystal(t * 37, tucked ? 62 : 82, 12, 20, t * (tucked ? 82 : 110), 'honey'));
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
      if (sleeping) back = `<g transform="translate(60 58) scale(.91) translate(-60 -58)">${back}</g>`;
    }
  } else if (tone === 'emerald') {
    const blowing = n === 4 && !sleeping;
    // One horn splits into two. Scales down the tail foreshadow the wing facets.
    front = n === 1 ? crystal(0, 40, 16, 20, 0, tone, true)
      : pair(t => crystal(t * 15, 41, 15, n * 6 + 6, t * 21, tone, t === -1));
    back = pair(t => `<g transform="translate(60 0) scale(${t} 1)">
      <path d="M22 51Q40 50 42 23Q17 28 14 42Z" fill="#24875d"/>
      <path d="M23 45L36 31L24 36Z" fill="#aff7ac"/></g>`);
    if (n >= 2) {
      const tail = `<path d="M75 85Q111 114 116 74Q135 117 74 105Z" fill="#168969"/>
        <path d="M87 94Q110 111 116 84Q117 105 85 102Z" fill="#9adf49"/>` +
        gem(97, 99, 10, 13, -19, tone) + gem(107, 96, 9, 12, -6, tone) + gem(115, 86, 11, 18, 19, tone);
      back += sleeping ? `<g transform="translate(79 70) scale(.8) translate(-75 -85)">${tail}</g>` : tail;
      front += `<path d="M40 95Q60 82 80 95Q62 114 40 95" fill="#f3fa9a"/>
        <path d="M49 96H71M54 101H66" stroke="#bfdc52" stroke-width="2" stroke-linecap="round"/>`;
    }
    if (n >= 3) {
      const size = sleeping ? (n === 3 ? .56 : .69) : (n === 3 ? .68 : 1);
      back = pair(t => `<g transform="translate(60 ${blowing ? 59 : 70}) scale(${t} 1) translate(26 0) scale(${size})">
        <path d="M-5 18L9 -28L39 -53L35 -24L43 -9L32 -5L39 10L18 9L12 20Z" fill="#076361"/>
        <path d="M0 11L13 -26L36 -48L30 -21L38 -11L24 -6L31 5L15 1L11 14Z" fill="#02c980"/>
        <path d="M1 7L13 -26L36 -48L20 -19L33 -12L16 -11L26 3L12 -4Z" fill="#53efa7"/>
        <path d="M12 -19L36 -48L15 -13L2 9Z" fill="#eaff9b"/>
        ${gem(7, 9, 10, 28, 27, tone, t === 1)}</g>`) + back;
      front += crystal(0, 44, 13, n === 3 ? 17 : 30, 0, tone, true);
    }
    // The first puff sweeps left, clear of the eyes and the crystal tail.
    if (blowing) front += `<g class="dragon-flame">
      <path d="M56 81C38 91 39 80 20 78Q24 82 24 86C11 83 14 78 -4 75C5 81 -7 81 2 92Q-3 90 -6 85C-8 103 13 115 30 103C40 96 41 90 56 84Z" fill="#fd482f"/>
      <path d="M56 81Q42 89 30 82L33 89C22 88 14 84 7 82C9 86 4 87 10 95Q4 94 0 90C7 109 26 106 36 96Q43 89 56 84Z" fill="#ff8921"/>
      <path d="M56 81Q36 93 17 86Q17 91 22 95L13 94C23 109 39 91 56 84Z" fill="#ffda28"/>
      <path d="M56 82Q40 90 26 94Q33 98 49 87L56 84Z" fill="#fffdb7"/></g>`;
  } else if (tone === 'ruby') {
    const drum = (x, y, s, a) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
      <path d="M-19 -9H19V9Q0 17 -19 9Z" fill="#95124e"/>
      <path d="M-19 -9H15V8Q0 13 -19 8Z" fill="#ef235e"/>
      <path d="M-18 7L-11 -5L-5 9L2 -4L10 9L17 -6" fill="none" stroke="#ffe477" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cy="-8" rx="20" ry="6" fill="#fff3cd" stroke="#ffb02b" stroke-width="2.5"/></g>`;
    front = crystal(0, 40, 15, n === 4 ? 35 : 9 + n * 5, 0, tone, true);
    // Let her tuck the mallets behind her ears while she hugs the pillow.
    if (n >= 2 && sleeping) back += pair(t => `<g transform="translate(60 0) scale(${t} 1)">
      <path d="M24 61L39 35" stroke="#8d3856" stroke-width="5" stroke-linecap="round"/>
      <path d="M24 61L39 35" stroke="#ffd04a" stroke-width="3"/>
      ${gem(34, 41, 13, 19, 27, tone)}</g>`);
    if (n >= 2 && !sleeping) front += pair(t => `<g transform="translate(60 0) scale(${t} 1)">
      <path d="M57 59L40 40" stroke="#8d3856" stroke-width="5" stroke-linecap="round"/>
      <path d="M57 59L40 40" stroke="#ffd04a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="57" cy="59" r="6.5" fill="#ff9fb6"/>${gem(44, 46, 13, 19, -31, tone)}</g>`);
    // At bedtime park the kit behind her shoulder, clear of the leaf on either side.
    if (n >= 3) {
      if (sleeping) back += drum(100, 72, .68, -8);
      else front += drum(60, 99, 1, 0);
    }
    if (n === 4) {
      front += pair(t => crystal(t * 11, 41, 12, 26, t * 31, tone));
      if (!sleeping) front += pair(t => drum(60 + t * 34, 96, .84, t * -13));
      back += pair(t => `<g transform="translate(60 ${sleeping ? -11 : 0}) scale(${t} 1)">
        ${sleeping ? '' : '<path d="M46 74V91" stroke="#91517c" stroke-width="3"/>'}
        <ellipse cx="47" cy="72" rx="19" ry="6" fill="#eb852b"/>
        <ellipse cx="47" cy="70" rx="19" ry="5" fill="#ffcf4e"/>
        <ellipse cx="46" cy="68" rx="8" ry="4" fill="#fff787"/>${glint(59, 70, 5)}</g>`);
    }
  }
  if (n >= 3 && tone !== 'ruby' && tone !== 'emerald') {
    const prism = tone === 'clear';
    front += crystal(0, prism || tone === 'honey' ? 102 : 99, prism ? 14 : 10, 13, 0, prism ? 'prism' : tone, n === 4);
  }
  const form = { front, back };
  forms.set(key, form);
  return form;
}
