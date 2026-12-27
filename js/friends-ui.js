// Home shows chest catches. The album uses the permanent record of
// discovered forms, with live copy counts even after the last pair is merged.
import { FIBBIES, MAX_STAGE, fibbie, parseKey, keyOf, countOf, recentCatches } from './fibbies.js';
import { critterSVG, esc } from './critter.js';
import { t, numLocale } from './i18n.js';

const originals = new Set(FIBBIES.map(f => f.id));
const character = key => {
  const { sp, stage } = parseKey(key);
  return fibbie(sp, stage);
};
const canMerge = f => f.count >= 2 && f.stage < MAX_STAGE;
// Legacy saves use 0 or 1 for an unknown date.
const dated = at => at > 1 && Number.isFinite(new Date(at).getTime());
const formatDate = at => dated(at) ? new Date(at).toLocaleDateString(numLocale(), {
  day: 'numeric', month: 'short', ...(new Date(at).getFullYear() !== new Date().getFullYear() && { year: 'numeric' }),
}) : '';

export function collectionHTML(p, previous) {
  const header = `<div class="col-head"><h2>${t('fibbieFriends')}</h2>
    <button class="col-album ripple" id="btn-album" aria-haspopup="dialog">${t('friendsAlbum')}<span aria-hidden="true" class="ms">chevron_right</span></button></div>`;
  const catches = recentCatches(p);
  // A legacy save may only contain evolved forms. Do not call an evolution a catch.
  if (!catches.length && p.fibs.length) catches.push({ k: p.fibs[p.fibs.length - 1].k, at: 0 });
  if (!catches.length) return header + `<div class="col-empty">${critterSVG(null, { locked: true })}<span>${t('moreToFind')}</span></div>`;

  const { k, at } = catches[0];
  const lead = character(k);
  const blurb = lead.classic || lead.stage > 1 ? lead.blurb : t('quirks')[lead.genome.quirk];
  const stamp = dated(at) ? `${t('lastCatch')} · ${formatDate(at)}` : t('rarity')[lead.rarity];
  const pair = canMerge({ stage: lead.stage, count: countOf(p, k) });
  const changed = dated(at) && previous != null && previous !== String(at);
  return header + `<button class="col-item friends-feature${pair ? ' can-merge' : ''}${changed ? ' new-catch' : ''}" data-fib="${esc(k)}" data-caught="${esc(at)}" aria-haspopup="dialog">
    <span class="friends-copy"><small>${esc(stamp)}</small><b>${esc(lead.name)}</b>${esc(blurb)}</span>
    <span class="cast" aria-hidden="true">
      ${catches.map(({ k }, index) => `<span class="friend-slot slot-${index}">${critterSVG(index ? character(k) : lead)}</span>`).join('')}
    </span><i class="friend-glint"></i><i class="friend-glint"></i></button>`;
}

export function formsHTML(p, sp, active) {
  const forms = Array.from({ length: MAX_STAGE }, (_, i) => {
    const stage = i + 1, key = keyOf(sp, stage), n = countOf(p, key);
    if (!n && !(key in p.dex)) return `<span class="fs-unknown" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="10" width="16" height="12" rx="4"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/></svg><b>${stage}.</b></span>`;
    return `<button data-fib="${esc(key)}" aria-pressed="${stage === active}" aria-label="${esc(t('stageN', { n: stage }) + ', ' + t('copyCount', { n }))}">
      ${critterSVG(fibbie(sp, stage))}<b>${stage}. · ×${n}</b></button>`;
  });
  return `<div class="fs-forms">${forms.join('')}</div>`;
}

function familyTile(row, latest) {
  // A higher discovered form must not mask a lower-stage pair.
  const target = row.pair || row.forms.find(f => f.count) || row.forms[0];
  const f = character(target.key);
  return `<button class="friends-tile ripple${latest ? ' latest' : ''}" style="--tone:${f.genome.hue}" data-fib="${esc(target.key)}" aria-haspopup="dialog">
    ${critterSVG(f)}<b>${esc(fibbie(row.sp).name)}</b><small>${row.forms.length} / ${MAX_STAGE} · ${t('copyCount', { n: row.count })}</small>
    ${row.pair ? `<em>${t('friendsPair')}</em>` : ''}</button>`;
}

function familyIndex(p) {
  const rows = new Map(), counts = new Map();
  for (const { k } of p.fibs) counts.set(k, (counts.get(k) || 0) + 1);
  const keys = new Set([...Object.keys(p.dex), ...counts.keys()]);
  for (const key of keys) {
    const { sp, stage } = parseKey(key);
    const form = { key, sp, stage, original: originals.has(sp), at: p.dex[key] || 0, count: counts.get(key) || 0 };
    if (!rows.has(sp)) rows.set(sp, { sp, original: form.original, forms: [], count: 0, at: 0 });
    const row = rows.get(sp);
    row.forms.push(form);
    row.count += form.count;
    row.at = Math.max(row.at, form.at);
  }
  for (const row of rows.values()) {
    row.forms.sort((a, b) => b.stage - a.stage);
    row.pair = row.forms.find(canMerge);
  }
  return { formCount: keys.size, rows };
}

export function albumHTML(p, filter) {
  const { formCount, rows } = familyIndex(p);
  const latest = recentCatches(p)[0];
  const latestSpecies = latest && parseKey(latest.k).sp;
  const families = [...rows.values()].sort((a, b) =>
    Number(b.sp === latestSpecies) - Number(a.sp === latestSpecies) || b.at - a.at);
  const pairs = families.filter(row => row.pair).length;
  const filters = { all: 'focus.all', original: 'friendsOriginal', wild: 'friendsWild', pairs: 'friendsPairs' };
  const nav = `<div class="friends-stats"><span>${t('friendsCount', { n: rows.size })} · ${t('formsCount', { n: formCount })}</span>
    <span>${t('friendsPairs')} · ${pairs}</span></div>
    <div class="friends-filters">${Object.entries(filters).map(([id, label]) =>
      `<button data-friends-filter="${id}" aria-pressed="${filter === id}">${t(label)}</button>`).join('')}</div>`;
  const visible = families.filter(f => filter === 'all' || (filter === 'original' && f.original) ||
    (filter === 'wild' && !f.original) || (filter === 'pairs' && f.pair));
  let tiles = visible.map(row => familyTile(row, row.sp === latestSpecies)).join('');
  let title = '';
  if (filter === 'original') {
    title = `<h3 class="al-head">${t('albumOriginals', { n: visible.length, of: originals.size })}</h3>`;
    tiles += FIBBIES.filter(f => !rows.has(f.id)).map(f => `<div class="friends-tile locked">
      ${critterSVG(fibbie(f.id), { className: 'sil' })}<span>?</span></div>`).join('');
  }
  const empty = filter === 'wild' ? t('albumWildEmpty') : formCount ? t('friendsEmpty') : t('moreToFind');
  return nav + title + `<div class="friends-results friends-grid">${tiles || `<p>${empty}</p>`}</div>`;
}
