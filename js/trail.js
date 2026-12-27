// Habitat and returning friend in the rewards sheet.
import { t } from './i18n.js';
import { critterSVG, esc } from './critter.js';
import { fibbie } from './fibbies.js';
import { habitatSVG } from './habitats.js';

const hosts = { reef: 'shelly', jungle: 'moki', snow: 'prancy', savanna: 'sprinty', moon: 'snoozy', alps: 'calfy', glade: 'hippy' };

function scenery(id, prefix) {
  const dust = Array.from({ length: id === 'snow' ? 22 : 12 }, (_, i) =>
    `<i style="--dx:${(i % 3 - 1) * 15}px;--x:${(i * 31.7 + 6) % 98}%;--delay:${(i * 1.25) % 9 - 9}s;--du:${4 + i % 5 * 1.4}s;--w:${id === 'reef' ? 4 + i % 4 * 2 : 2 + i % 4}px"></i>`).join('');
  return `<span class="trail-sky">${habitatSVG(id, prefix)}</span><span class="trail-dust" aria-hidden="true">${dust}</span>`;
}

export function habitatNote(id, escaped) {
  const guest = fibbie(escaped || hosts[id]);
  return `<div class="trail-note" data-place="${id}">${scenery(id, 'note')}
    <span class="trail-local" aria-hidden="true">${critterSVG(guest)}</span>
    <div><b>${t('habitats')[id]}</b><span>${escaped ? t('returnTip', { name: esc(guest.name) }) : t('localTip')}</span></div></div>`;
}
