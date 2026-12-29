// Habitat and returning friend in the rewards sheet.
import { t } from './i18n.js';
import { critterSVG, esc } from './critter.js';
import { fibbie, FIBBIES, keyOf } from './fibbies.js';
import { habitatSVG } from './habitats.js';
import { hosts } from './landscape.js';

function scenery(id, prefix) {
  const dust = Array.from({ length: id === 'snow' ? 22 : 12 }, (_, i) =>
    `<i style="--dx:${(i % 3 - 1) * 15}px;--x:${(i * 31.7 + 6) % 98}%;--delay:${(i * 1.25) % 9 - 9}s;--du:${4 + i % 5 * 1.4}s;--w:${id === 'reef' ? 4 + i % 4 * 2 : 2 + i % 4}px"></i>`).join('');
  return `<span class="trail-sky">${habitatSVG(id, prefix)}</span><span class="trail-dust" aria-hidden="true">${dust}</span>`;
}

export function habitatNote(id, profile) {
  const { escaped } = profile;
  const guest = fibbie(escaped || hosts[id]);
  const locals = FIBBIES.filter(f => f.habitat === id);
  const found = locals.filter(f => keyOf(f.id, 1) in profile.dex).length;
  const tip = escaped ? t('returnTip', { name: esc(guest.name) })
    : t('albumOriginals', { n: found, of: locals.length });
  return `<div class="trail-note" data-place="${id}">${scenery(id, 'note')}
    <span class="trail-local" aria-hidden="true">${critterSVG(guest)}</span>
    <div><b>${t('habitats')[id]}</b><span>${tip}</span></div></div>`;
}
