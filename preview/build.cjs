// Run from app with esbuild available through NODE_PATH.
const fs = require('node:fs');
const read = path => fs.readFileSync(path,'utf8');
const uri = (path,type) => 'data:'+type+';base64,'+fs.readFileSync(path).toString('base64');
const bundle = require('esbuild').buildSync({entryPoints:['preview/start.js'],bundle:true,format:'iife',minify:true,write:false,define:{'import.meta.url':'location.href'}}).outputFiles[0].text;
const fonts = read('fonts/fonts.css').replace(/url\((.+?)\)/g,(_,name)=>'url('+uri('fonts/'+name,'font/woff2')+')');
const css = fonts + ['styles.css','friends.css','calm.css'].map(read).join('\n');
const tracks = Object.fromEntries(fs.readdirSync('js/sounds').filter(f=>/\.(mp3|wav)$/.test(f)).map(f=>['js/sounds/'+f,uri('js/sounds/'+f,f.endsWith('.wav')?'audio/wav':'audio/mpeg')]));
// Initialize isolated storage before the theme bootstrap reads preferences.
const page = read('index.html');
const inside = page.slice(0,page.lastIndexOf('<script>')).replace('<head>',()=>'<head><script>'+read('preview/profile.js')+'</script>')
  .replaceAll('icons/icon.svg',uri('icons/icon.svg','image/svg+xml')).replace(/<link .+>/g,'')+'<style>'+css+'</style><script>'+
  bundle+'</script></body></html>';
const escaped = x=>JSON.stringify(x).replaceAll('<','\\u003c');
const { chestSVG, critterSVG } = require('../js/critter.js');
const { fibbie } = require('../js/fibbies.js');
fs.writeFileSync('../Fibbies-Soft-Landing.html', read('preview/index.html')
  .replace('<!--CHEST-->', chestSVG(2))
  .replace('<!--ZENNY-->', critterSVG(fibbie('zenny')))
  .replaceAll('icons/icon.svg',uri('icons/icon.svg','image/svg+xml'))
  .replace('/*FONTS*/',fonts.slice(fonts.indexOf('/* Atkinson')))
  .replace('/*DATA*/',()=> 'const app='+escaped(inside)+', tracks='+escaped(tracks)+';'));
