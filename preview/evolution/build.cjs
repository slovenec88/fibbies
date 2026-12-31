// Run from app/ with esbuild on NODE_PATH. Keep the fixture out of the shipped app.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(file, 'utf8');
const uri = (file, type) => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64');
const bundle = require('esbuild').buildSync({
  stdin: {
    contents: read('js/app.js') + '\n' + read('preview/evolution/adapter.js'),
    resolveDir: path.resolve('js'),
  },
  bundle: true, format: 'iife', minify: true, write: false,
  define: { 'import.meta.url': 'location.href' },
}).outputFiles[0].text;
const fonts = read('fonts/fonts.css').replace(/url\((.+?)\)/g, (_, name) => 'url(' + uri('fonts/' + name, 'font/woff2') + ')');
const css = fonts + ['styles.css', 'friends.css', 'calm.css', 'preview/evolution/compact.css'].map(read).join('\n');
const page = read('index.html');
const icon = uri('icons/icon.svg', 'image/svg+xml');
const inside = page.slice(0, page.lastIndexOf('<script>'))
  .replace('<head>', () => '<head><script>' + read('preview/evolution/profile.js') + '</script>')
  .replaceAll('icons/icon.svg', icon).replace(/<link .+>/g, '') +
  '<style>' + css + '</style><script>' + bundle + '</script></body></html>';
const escaped = JSON.stringify(inside).replaceAll('<', '\\u003c');
fs.writeFileSync('../Fibbies-Resting-Evolutions.html', read('preview/evolution/review.html')
  .replaceAll('icons/icon.svg', icon)
  .replace('/*FONTS*/', fonts.slice(fonts.indexOf('/* Atkinson')))
  .replace('/*DATA*/', () => 'const app = ' + escaped + ';'));
