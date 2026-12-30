// Home shows chest catches. The album uses the permanent record of
// discovered forms, with live copy counts even after the last pair is merged.
import { FIBBIES, MAX_STAGE, fibbie, parseKey, keyOf, countOf, recentCatches } from './fibbies.js';
import { critterSVG, esc } from './critter.js';
import { t } from './i18n.js';
import { habitatSVG } from './habitats.js';
import { habitats } from './rewards.js';
import { calmMs, calmReveal, calmMode } from './calm-motion.js';

const originals = new Set(FIBBIES.map(f => f.id));
const residents = new Map(habitats.map(id => [id, FIBBIES.filter(f => f.habitat === id).sort((a, b) => a.rarity - b.rarity)]));
const character = key => {
  const { sp, stage } = parseKey(key);
  return fibbie(sp, stage);
};
const canMerge = f => f.count >= 2 && f.stage < MAX_STAGE;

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
  const f = character(row.target.key);
  return `<button class="friends-tile ripple${latest ? ' latest' : ''}" style="--tone:${f.genome.hue}" data-fib="${esc(row.target.key)}" aria-haspopup="dialog">
    <img class="critter" alt="" loading="lazy" decoding="async" draggable="false" src="${svgURL(critterSVG(f))}"><b>${esc(fibbie(row.sp).name)}</b><small>${row.forms.length} / ${MAX_STAGE} · ${t('copyCount', { n: row.count })}</small>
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
    // Keep a pair reachable, then show the latest catch even if a higher form exists.
    const caught = row.forms.find(f => f.count && f.key === p.catches?.[0]?.k);
    row.target = row.pair || caught || row.forms.find(f => f.count) || row.forms[0];
  }
  return { formCount: keys.size, rows };
}

// Album art is still. The browser can decode each image once and only the
// detail sheet needs live SVG nodes. Cache one portrait per original family.
const backgrounds = new Map();
const portraits = new Map();
function svgURL(art) {
  return 'data:image/svg+xml;base64,' + btoa(art.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
}
function residentTile(f, row) {
  const stage = row?.target.stage || 1;
  let portrait = portraits.get(f.id);
  if (portrait?.stage !== stage || portrait.locked !== !row) {
    const form = fibbie(f.id, stage);
    // Hiding the face should not turn a legendary aura into a solid disc.
    if (!row) form.glow = 0;
    portrait = { stage, url: svgURL(critterSVG(form)), locked: !row };
    portraits.set(f.id, portrait);
  }
  const image = `<img class="critter" alt="" draggable="false" src="${portrait.url}">`;
  if (!row) return `<div class="unknown" role="img" aria-label="${esc(t('unknownFibbie'))}">${image}<span>?</span></div>`;
  const pair = row.pair ? `<i aria-hidden="true">×${row.pair.count}</i>` : '';
  const label = [f.name, t('stageN', { n: stage }), t('copyCount', { n: row.target.count })];
  if (pair) label.push(t('friendsPair'));
  return `<button class="local" data-fib="${esc(row.target.key)}" aria-haspopup="dialog" aria-label="${esc(label.join(', '))}">
    ${image}<span>${esc(f.name)}</span>${pair}</button>`;
}

function regions(rows, today) {
  const offset = habitats.indexOf(today);
  const cards = habitats.map((_, n) => {
    const id = habitats[(offset + n) % habitats.length];
    const list = residents.get(id);
    const found = list.filter(f => rows.has(f.id)).length;
    if (!backgrounds.has(id)) backgrounds.set(id, svgURL(habitatSVG(id, 'album')));
    const tiles = list.map(f => residentTile(f, rows.get(f.id))).join('');
    return `<section class="region" data-region="${id}">
      <img class="panorama" alt="" draggable="false" src="${backgrounds.get(id)}">
      <header><div><span>${t('habitatDay', { n })}</span><h3>${t('habitats')[id]}</h3></div><b>${found} / ${list.length}</b></header>
      <div class="locals${list.length > 5 ? ' many' : ''}">${tiles}</div>
    </section>`;
  });
  return `<div class="friends-results regions">${cards.join('')}</div>`;
}

export function albumHTML(p, filter, today) {
  const { formCount, rows } = familyIndex(p);
  const families = [...rows.values()];
  const pairs = families.filter(row => row.pair).length;
  const filters = { all: 'focus.all', original: 'friendsOriginal', wild: 'friendsWild', pairs: 'friendsPairs' };
  const found = families.filter(row => row.original).length;
  const summary = filter === 'original' ? t('albumOriginals', { n: found, of: originals.size })
    : filter === 'wild' ? t('albumWild', { n: families.length - found })
    : `${t('friendsCount', { n: rows.size })} · ${t('formsCount', { n: formCount })}`;
  const nav = `<div class="friends-stats">${summary}</div>
    <div class="friends-filters">${Object.entries(filters).map(([id, label]) =>
      `<button data-friends-filter="${id}" aria-pressed="${filter === id}">${t(label)}${id === 'pairs' && pairs ? ' · ' + pairs : ''}</button>`).join('')}</div>`;
  if (filter === 'original') return nav + regions(rows, today);
  const latest = recentCatches(p)[0];
  const latestSpecies = latest && parseKey(latest.k).sp;
  const tiles = families.filter(f => filter === 'all' || (filter === 'wild' ? !f.original : f.pair))
    .sort((a, b) => Number(b.sp === latestSpecies) - Number(a.sp === latestSpecies) || b.at - a.at)
    .map(row => familyTile(row, row.sp === latestSpecies)).join('');
  const empty = filter === 'wild' ? t('albumWildEmpty') : formCount ? t('friendsEmpty') : t('moreToFind');
  return nav + `<div class="friends-results friends-grid">${tiles || `<p>${empty}</p>`}</div>`;
}

// The button persists across forms. Only its SVG changes. The outer button
// owns one motion at a time: an idle flip, a drag or the hop back home.
export function setupFriendPlay(actor, motion, canPlay) {
  let held = null, frame = 0, timer = 0;
  const pose = (x, y, angle = 0, w = 1, h = w) =>
    `translate(${x}px,${y}px) rotate(${angle}deg) scale(${w},${h})`;

  function idle(delay) {
    clearTimeout(timer);
    if (!canPlay() || motion.matches || document.hidden || calmMode()) return;
    timer = setTimeout(() => {
      if (!canPlay() || document.hidden || held || motion.matches || calmMode()) return;
      actor.classList.add('hop');
      idle();
    }, delay ?? 6000 + Math.random() * 6000);
  }
  actor.addEventListener('animationend', e => {
    if (e.animationName === 'fs-hop') actor.classList.remove('hop');
  });

  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    const id = held?.id;
    held = null;
    if (id != null && actor.hasPointerCapture(id)) actor.releasePointerCapture(id);
    for (const effect of actor.getAnimations()) effect.cancel();
    actor.classList.remove('held', 'hop');
    actor.style.transform = '';
  }
  function reset() {
    stop();
    idle();
  }
  function paint() {
    frame = 0;
    const { x, y, still } = held;
    actor.style.transform = still ? pose(x, y) : pose(x, y, x * .055, 1.035, 1.055);
  }
  actor.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || held || !canPlay()) return;
    // A second grab can catch the Fibbie in midair.
    const { e: x, f: y } = new DOMMatrix(getComputedStyle(actor).transform);
    stop();
    actor.setPointerCapture(e.pointerId);
    // Let the preference change listeners cancel the grab. Reading a media
    // query on every paint can consume a pending change before it dispatches.
    const still = motion.matches || calmMode();
    held = { id: e.pointerId, x0: e.clientX - x, y0: e.clientY - y, x, y, width: actor.parentElement.clientWidth, still };
    actor.classList.add('held');
    paint();
  };
  function move(e) {
    if (held?.id !== e.pointerId) return;
    const { width } = held;
    held.x = Math.max(-.27 * width, Math.min(.27 * width, e.clientX - held.x0));
    held.y = Math.max(-.13 * width, Math.min(.051 * width, e.clientY - held.y0));
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function hop() {
    const { x = 0, y = 0 } = held || {};
    const start = held ? actor.style.transform : pose(0, 0);
    reset();
    if (motion.matches || !canPlay()) return;
    if (calmMode()) {
      if (!x && !y) return calmReveal(actor);
      const duration = calmMs();
      if (duration) actor.animate({ transform: [start, pose(0, 0)] }, { duration, easing: 'ease-out' });
      return;
    }
    const width = actor.parentElement.clientWidth;
    const distance = Math.hypot(x, y);
    const height = Math.min(.14 * width, .07 * width + distance * .22);
    actor.animate([
      { transform: start, offset: 0, easing: 'cubic-bezier(.27,.58,.67,1)' },
      { transform: pose(.54 * x, Math.min(-height, y - 5), -x * .04, .96, 1.04), offset: .33, easing: 'cubic-bezier(.33,0,.7,.5)' },
      { transform: pose(0, 0, 0, 1.09, .90), offset: .7, easing: 'ease-out' },
      { transform: pose(0, -3, 0, .98, 1.025), offset: .85 },
      { transform: pose(0, 0) }
    ], { duration: 360 + Math.min(105, distance) });
  }
  actor.onpointermove = move;
  actor.onpointerup = e => {
    if (held?.id !== e.pointerId) return;
    move(e);
    cancelAnimationFrame(frame);
    paint();
    hop();
  };
  actor.onpointercancel = actor.onlostpointercapture = e => {
    if (held?.id === e.pointerId) reset();
  };
  // Native keyboard and assistive activation. Pointer release already hopped.
  actor.onclick = e => { if (!e.detail && !held) hop(); };
  actor.oncontextmenu = e => e.preventDefault();
  window.addEventListener('blur', () => { if (held) reset(); });
  document.addEventListener('visibilitychange', reset);
  document.addEventListener('calm-change', reset);
  motion.addEventListener('change', () => { if (!held || motion.matches) reset(); });
  return { idle, reset };
}
