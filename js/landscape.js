import { macro } from './garden.js';
import { critterSVG } from './critter.js';
import { fibbie } from './fibbies.js';

export const hosts = {
  cave: 'methi',
  glade: 'hippy', jungle: 'moki', snow: 'prancy', moon: 'snoozy',
  reef: 'shelly', alps: 'calfy', savanna: 'sprinty',
};

// Light surfaces and contrasting limbs keep the demonstration legible in each habitat.
const palettes = {
  cave:    ['#f1e7ff', '#28163e', '#654883', '#584093'],
  reef:    ['#dbfbf5', '#073556', '#19647b', '#10617a'],
  jungle:  ['#e4f6cf', '#07392c', '#376b42', '#216440'],
  snow:    ['#e1f4ff', '#162e57', '#405f88', '#294f84'],
  savanna: ['#ffedcd', '#522323', '#873f31', '#843a27'],
  moon:    ['#ebeaff', '#211d4d', '#514979', '#413979'],
  alps:    ['#ffeedb', '#263a49', '#506071', '#354b64'],
  glade:   ['#e3f8d7', '#092e28', '#2a624a', '#216044'],
};

let scene = 0;
export function setLandscape(host, habitat, paletteHost = host) {
  if (paletteHost.dataset.zen === habitat && host.querySelector('.world')) return;
  paletteHost.dataset.zen = habitat;
  ['paper', 'ink', 'far', 'dark'].forEach((key, i) =>
    paletteHost.style.setProperty('--zen-' + key, palettes[habitat][i]),
  );
  if (host.classList.contains('micro')) {
    host.innerHTML = macro(habitat, 'detail') + '<div class="host">' + critterSVG(fibbie(hosts[habitat])) + '</div>';
    return;
  }
  host.querySelector('.zen-bg')?.remove();
  // Preview and player can coexist. Each SVG needs its own gradient IDs.
  const art = macro(habitat, 'workout' + ++scene, true);
  host.insertAdjacentHTML('afterbegin', `<div class="zen-bg" aria-hidden="true">${art}</div>`);
}
