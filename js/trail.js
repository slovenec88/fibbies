// Chest trail, featured habitat and bonus details for the Rewards sheet.
import { goalName, t } from './i18n.js';
import { counts, dailyHabitat, LONG_SECS, QUESTS, TIERS } from './rewards.js';
import { chestSVG, critterSVG, esc } from './critter.js';
import { fibbie, FIBBIES, keyOf } from './fibbies.js';
import { habitatSVG } from './habitats.js';
import { hosts } from './landscape.js';

function scenery(id, prefix) {
  const dust = Array.from({ length: id === 'snow' ? 22 : 12 }, (_, i) =>
    `<i style="--dx:${(i % 3 - 1) * 15}px;--x:${(i * 31.7 + 6) % 98}%;--delay:${(i * 1.25) % 9 - 9}s;--du:${4 + i % 5 * 1.4}s;--w:${id === 'reef' ? 4 + i % 4 * 2 : 2 + i % 4}px"></i>`).join('');
  return `<span class="trail-sky">${habitatSVG(id, prefix)}</span><span class="trail-dust" aria-hidden="true">${dust}</span>`;
}

function habitatNote(id, profile) {
  const { escaped } = profile;
  const guest = fibbie(escaped || hosts[id]);
  const locals = FIBBIES.filter(f => f.habitat === id);
  const found = locals.filter(f => keyOf(f.id, 1) in profile.dex).length;
  const tip = escaped ? t('returnTip', { name: esc(guest.name) })
    : t('albumOriginals', { n: found, of: locals.length });
  return `<button class="trail-note" data-place="${id}">${scenery(id, 'note')}
    <span class="trail-local" aria-hidden="true">${critterSVG(guest)}</span>
    <span class="trail-text"><b>${esc(t('habitats')[id])}</b><span>${tip}</span>
      <strong>${esc(t('openAlbum'))}${icon('chevron_right')}</strong>
    </span></button>`;
}

const icon = name => `<span class="ms" aria-hidden="true">${name}</span>`;

// One row per rarity. A chest earned on an earlier lap can still be waiting
// when that same rarity comes up again. Open the oldest one in each stack.
function chestRows({ chestTrail, pendingChests }) {
  const stacks = TIERS.map(() => ({ count: 0 }));
  pendingChests.forEach(({ tier }, i) => {
    const stack = stacks[tier];
    stack.first ??= i;
    stack.count++;
  });
  return TIERS.map(({ label }, tier) => {
    const { count, first } = stacks[tier];
    const next = tier === chestTrail.length;
    const opened = !count && !next && chestTrail.includes(tier);
    const marker = next ? t(count ? 'sameChestNext' : 'nextChestLabel') : '';
    const action = count ? esc(t('openSavedChest')) : opened ? icon('check_circle') : next ? '' : icon('lock');
    const name = [label, count && t('savedChests', { n: count }), marker,
      count && t('openSavedChest'), opened && t('openedChest')].filter(Boolean).join(' · ');
    const tag = count ? 'button' : 'div';
    const art = chestSVG(tier).replaceAll('chest-glow-g', 'trailGlow' + tier);
    return `<li${next ? ' aria-current="step"' : opened ? ' class="earned"' : count ? '' : ' class="future"'}>
      <${tag} class="chest-row" ${count ? `data-saved="${first}"` : 'role="img"'} aria-label="${esc(name)}">
        <span class="chest-art${next || opened ? ' daily-art' : ''}" data-tier="${tier}">${art}${count ? `<b>${count}</b>` : ''}</span>
        <span class="chest-name"><strong>${esc(label)}</strong>${marker ? `<small>${esc(marker)}</small>` : ''}</span>
        ${action ? `<span class="chest-action">${action}</span>` : ''}
      </${tag}>
    </li>`;
  }).join('');
}

function rewardTips(log, day, bonus) {
  const done = log.filter(h => h.day === day && counts(h));
  let groupsDone = 0;
  const groups = QUESTS.map(({ cat }) => {
    const n = done.filter(h => h.cat === cat).length;
    if (n) groupsDone++;
    return `<li${n ? ' class="done"' : ''}>
      <span class="group-mark">${n ? `${icon('check')}<span class="visually-hidden">${esc(t('doneToday'))}</span>` : ''}</span>
      <span>${esc(goalName(cat))}</span>${n > 1 ? `<b>(${n})</b>` : ''}
    </li>`;
  }).join('');
  const tips = [['quaddy', t('repeatFibers')], ['zenny', t('trailTip')], ['medalia', t('longChest', { n: LONG_SECS / 60 })]];
  return `<section class="reward-tips">
    <h3 class="daily-bonus">${esc(t('fiberBonus'))}<b>×${bonus}</b></h3>
    <ul class="bonus-groups">${groups}</ul>
    <p>${esc(groupsDone === QUESTS.length ? t('fullBonus') : t('rewardRules') + ' ' + t('bonusProgress')[groupsDone])}</p>
    <details>
      <summary>${esc(t('rewardHelp'))}${icon('chevron_right')}</summary>
      <p>${esc(t('bonusReset'))}</p>
      <ul class="reward-rules">${tips.map(([sp, text]) => `<li>
        ${critterSVG(fibbie(sp), { sleeping: sp === 'zenny' })}<span>${esc(text)}</span>
      </li>`).join('')}</ul>
    </details>
  </section>`;
}

export function rewardsHTML(profile, log, day, bonus, place = dailyHabitat(day)) {
  return `<div class="reward-content">
    <ol class="daily-chests" role="list">${chestRows(profile)}</ol>
    ${habitatNote(place, profile)}
    ${rewardTips(log, day, bonus)}
  </div>`;
}
