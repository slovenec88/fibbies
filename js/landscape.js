import { habitatSVG } from './habitats.js';

// Light surfaces and contrasting limbs keep the demonstration legible in each habitat.
const palettes = {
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
  paletteHost.dataset.zen = habitat;
  ['paper', 'ink', 'far', 'dark'].forEach((key, i) =>
    paletteHost.style.setProperty('--zen-' + key, palettes[habitat][i]),
  );
  host.querySelector('.zen-bg')?.remove();
  // Preview and player can coexist. Each SVG needs its own gradient IDs.
  const art = habitatSVG(habitat, 'workout' + ++scene);
  host.insertAdjacentHTML('afterbegin', `<div class="zen-bg" aria-hidden="true">${art}</div>`);
}
