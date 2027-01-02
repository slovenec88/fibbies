// Daily workout bonuses and a chest trail that continues across days.

import { t, getLang, numLocale } from './i18n.js';
import { fibbie, keyOf, countOf, dropFibbie, addFibbie, migrateProfile } from './fibbies.js';
import { readJSON, writeJSON, profileSchema } from './storage.js';

export const FIBERS_PER_SEC = 1337;

export const TIERS = [
  { name: 'Common', label: 'Wooden chest' },
  { name: 'Rare', label: 'Rare chest' },
  { name: 'Epic', label: 'Epic chest' },
  { name: 'Legendary', label: 'Legendary chest' },
];

// ---------- Profile storage ----------
const KEY = 'limber.profile';
export function loadProfile(history) {
  const p = readJSON(KEY, {}, profileSchema);
  const profile = migrateProfile({ xp: 0, fibers: 0, chests: 0, pendingChests: [], buddy: null, ...p });
  // Older or repaired saves may lack discoveries. Record the evidence before a
  // merge consumes the last copies or a new catch displaces the oldest one.
  // Catches run newest first and can predate every surviving copy.
  const missing = {};
  function remember({ k, at }) {
    if (!profile.dex[k]) missing[k] = Math.min(missing[k] ?? Infinity, at || 1);
  }
  profile.fibs.forEach(remember);
  profile.catches?.forEach(remember);
  Object.assign(profile.dex, missing);
  if (!profile.chestTrail && history) profile.chestTrail = legacyTrail(history);
  return profile;
}
export function saveProfile(p) {
  return writeJSON(KEY, p);
}

// ---------- Levels ----------
// Cumulative XP to reach level L: 1M * (L-1)^2.2, rounded to 10k.
// L2 1M, L3 4.6M, L4 11M, L5 21M, L10 125M, L20 650M. A typical session pays 0.5-2M,
// so early levels come within days and later ones take weeks of daily stretching.
export const levelStart = (L) => (L <= 1 ? 0 : Math.round((1e6 * Math.pow(L - 1, 2.2)) / 1e4) * 1e4);
export function levelOf(xp) {
  let L = 1;
  while (xp >= levelStart(L + 1)) L++;
  return L;
}
export function levelProgress(xp) {
  const L = levelOf(xp);
  const a = levelStart(L);
  const b = levelStart(L + 1);
  return { level: L, into: xp - a, need: b - a, frac: (xp - a) / (b - a) };
}

export function fmtBig(n) {
  if (getLang() === 'sl') {
    const d = (x, big) => x.toFixed(big ? 0 : 1).replace('.', ',');
    if (n >= 1e9) return `${d(n / 1e9, n >= 1e10)} mrd.`;
    if (n >= 1e6) return `${d(n / 1e6, n >= 1e7)} mio.`;
    if (n >= 1e4) return `${Math.round(n / 1e3)} tis.`;
    return n.toLocaleString(numLocale());
  }
  if (getLang() !== 'en') {
    if (n < 1e4) return n.toLocaleString(numLocale());
    return new Intl.NumberFormat(numLocale(), { notation: 'compact', maximumFractionDigits: n >= 1e10 || (n < 1e9 && n >= 1e7) || n < 1e6 ? 0 : 1 }).format(n);
  }
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  return n.toLocaleString('en-US');
}

// Close to a threshold the compact labels can both round to the same value.
export function xpLabel({ into, need }) {
  const part = fmtBig(into);
  const target = fmtBig(need);
  if (part !== target) return `${part} / ${target} XP`;
  return `${into.toLocaleString(numLocale())} / ${need.toLocaleString(numLocale())} XP`;
}

// ---------- Quests ----------
// Before the repeating chest trail, only these four groups awarded a daily chest.
const LEGACY_QUESTS = [
  { cat: 'before', icon: 'bolt' },
  { cat: 'strength', icon: 'exercise' },
  { cat: 'after', icon: 'fitness_center' },
  { cat: 'evening', icon: 'self_improvement' },
];

export const QUESTS = [...LEGACY_QUESTS, { cat: 'breath', icon: 'spa' }];

/** Each distinct group already completed today adds 25% to subsequent sessions. */
export const DAILY_STEP = 0.25;
export const dailyBonus = (cats) => 1 + DAILY_STEP * QUESTS.filter((q) => cats.has(q.cat)).length;

// New entries keep the player's decision. Elapsed time alone cannot tell us
// which moves were skipped. Keep the original rule for unmarked history.
export const counts = (h) => h.completed ?? (h.ratio ?? 1) >= 0.5;
/** Categories completed today, from the session log. */
export function todaysCats(log, day) {
  return new Set(log.filter((h) => h.day === day && h.cat && counts(h)).map((h) => h.cat));
}

// ---------- Reward computation ----------
// Only wooden and rare chests allow escapes.
const RUN_AWAY = [0.35, 0.25];
/** A completed session beyond this duration upgrades its chest to legendary. */
export const LONG_SECS = 18 * 60;
const recordedChest = h => h.completed !== false && Number.isInteger(h.chestTier) && !!TIERS[h.chestTier];
// Only pre-trail saves can imply a chest from duration or a daily group.
const legacyChest = h => h.completed === undefined &&
  (h.secs > LONG_SECS || (counts(h) && LEGACY_QUESTS.some(q => q.cat === h.cat)));

// Before tiers were logged, only the last active day's chests carried over.
// A history-only backup may also contain newer, explicitly awarded chests.
function legacyTrail(history) {
  const first = history.findIndex(recordedChest);
  const old = first < 0 ? history : history.slice(0, first);
  let tiers = [];
  for (let i = old.length - 1; i >= 0; i--) {
    const h = old[i];
    if (legacyChest(h)) {
      tiers = dayTiers(old, h.day);
      break;
    }
  }
  if (first >= 0) {
    for (const h of history.slice(first)) if (recordedChest(h)) tiers.push(h.chestTier);
  }
  return tiers.slice(tiers.length - tiers.length % TIERS.length);
}

export const habitats = ['reef', 'jungle', 'snow', 'savanna', 'moon', 'alps', 'glade', 'cave'];
export function dailyHabitat(day) {
  const index = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000);
  return habitats[(index % habitats.length + habitats.length) % habitats.length];
}

// Replay the old one-per-kind rule only for sessions without a recorded tier.
function dayTiers(history, day) {
  const prior = new Set(), tiers = [];
  for (const h of history) {
    if (h.day !== day) continue;
    // Recorded awards used the unrounded clock. Only infer eligibility for older entries.
    if (recordedChest(h)) tiers.push(h.chestTier);
    else if (legacyChest(h)) {
      if (h.secs > LONG_SECS) tiers.push(3);
      else if (!prior.has(h.cat)) tiers.push(LEGACY_QUESTS.filter(q => prior.has(q.cat)).length);
    }
    if (counts(h)) prior.add(h.cat);
  }
  return tiers;
}

export function todaysChests(history, day) {
  const totals = TIERS.map(() => 0);
  for (const tier of dayTiers(history, day)) totals[tier]++;
  return totals;
}

const round2 = (x) => Math.round(x * 100) / 100;

// A sealed catch counts for future pair weighting and discoveries, but stays
// out of the album, buddy picker and merge inventory until actually opened.
function dropProfile(profile) {
  if (!profile.pendingChests?.length) return profile;
  const p = { ...profile, fibs: profile.fibs.slice(), dex: { ...profile.dex } };
  for (const chest of profile.pendingChests) {
    if (chest.ranAway) continue;
    if (chest.returning && chest.sp === p.escaped) p.escaped = null;
    const k = keyOf(chest.sp, 1);
    p.fibs.push({ k });
    p.dex[k] = 1;
  }
  return p;
}

function catchInfo(profile, fib, ranAway, returning) {
  return {
    fibbie: fib, ranAway, returning, isNew: !profile.dex[fib.key],
    copies: countOf(profile, fib.key) + (ranAway ? 0 : 1),
  };
}

/**
 * @param o.holdSecs    planned seconds of stretching (sum of holds)
 * @param o.ratio       0..1 how much of the session was actually done
 * @param o.secs        seconds actually spent in the session
 * @param o.skips       number of skipped stretches
 * @param o.priorToday  Set of categories already done today (before this session)
 * @param o.firstToday  true if this is the first session today
 * @param o.streak      streak in days, including today
 * @param o.profile     current profile (not mutated)
 */
export function computeReward(o, rand = Math.random) {
  const { holdSecs, ratio, skips, priorToday, firstToday, streak, profile, secs = 0 } = o;
  const base = Math.max(1000, Math.round((holdSecs * FIBERS_PER_SEC * ratio) / 10) * 10);
  const perfect = skips === 0 && ratio >= 0.95;
  const daily = dailyBonus(priorToday);
  const lucky = rand() < 0.08;
  // Saved chests require a boolean flex field. Only older rolls can have it set.
  const bonuses = { firstToday: !!firstToday, streak: streak ?? 0, regular: o.regular ?? 0, daily, flex: false, perfect, lucky };

  const trail = profile.chestTrail ?? [];
  // finish() has checked eligibility. Repeats and short routines advance the same trail.
  const tier = secs > LONG_SECS ? 3 : trail.length;
  const pool = dropProfile(profile);
  const fib = fibbie(dropFibbie(tier, pool, rand, o.habitat), 1);
  const returning = fib.sp === pool.escaped;
  // There is one waiting visitor slot. A sealed escape cannot be overwritten
  // by a second escape, or reunited before it has even been revealed.
  const ranAway = tier < 2 && profile.chests >= 2 && !profile.escaped && !profile.lastRanAway
    && !profile.pendingChests?.some(c => c.ranAway) && rand() < RUN_AWAY[tier];
  return {
    ...payout(base, profile.xp, bonuses), chest: true, tier,
    chestTrail: trail.length === TIERS.length - 1 ? [] : [...trail, tier],
    ...catchInfo(profile, fib, ranAway, returning),
  };
}

// Keep translated labels out of the save. The reveal can happen in another language.
function payout(base, xpBefore, bonuses) {
  const { firstToday, regular, streak, daily, flex, perfect, lucky } = bonuses;
  const mults = [];
  if (firstToday) mults.push({ icon: 'wb_sunny', label: t('m.first'), x: 1.2 });
  if (regular > Math.max(1, streak)) mults.push({ icon: 'verified', label: t('regularity'), x: round2(1 + .1 * Math.min(regular, 20)) });
  else if (streak >= 2) mults.push({ icon: 'local_fire_department', label: t('m.streak', { n: streak }), x: round2(1 + 0.1 * Math.min(streak, 20)) });
  if (daily > 1) mults.push({ icon: 'trending_up', label: t('todayBonus'), x: daily, hot: daily >= 1.5 });
  if (flex) mults.push({ icon: 'self_improvement', label: t('m.flex'), x: 1.5 });
  if (perfect) mults.push({ icon: 'verified', label: t('m.perfect'), x: 1.25 });
  if (lucky) mults.push({ icon: 'casino', label: t('m.lucky'), x: 3, hot: true });

  let total = base;
  const steps = [base];
  for (const m of mults) {
    total = Math.round(total * m.x);
    steps.push(total);
  }

  return {
    base, bonuses, mults, steps, total, perfect, daily, lucky, xpBefore, xpAfter: xpBefore + total,
    levelBefore: levelOf(xpBefore), levelAfter: levelOf(xpBefore + total),
  };
}

function credit(profile, r) {
  profile.xp += r.total;
  profile.fibers += r.total;
  if (!r.chest) return;
  // Both workout and Mindfulness sessions earn credit here. Opening a
  // previously saved chest only collects its catch and never wakes friends.
  for (const f of profile.fibs) if (f.sleeping) delete f.sleeping;
  profile.chests += 1;
  profile.chestTrail = r.chestTrail;
}

function collect(profile, r) {
  // A friend waits until a chest can award its type.
  if (r.ranAway) profile.escaped = r.fibbie.sp;
  else if (r.returning && r.fibbie.sp === profile.escaped) profile.escaped = null;
  profile.lastRanAway = !!r.ranAway;
  if (!r.ranAway) addFibbie(profile, keyOf(r.fibbie.sp, 1));
}

export function applyReward(profile, r) {
  credit(profile, r);
  if (r.chest) collect(profile, r);
  return profile;
}

// Credit once at completion. Store the roll, including any escape, so a
// reload, a change of habitat or a later workout cannot change the result.
export function bankChest(profile, reward, habitat) {
  if (!reward?.chest) return null;
  credit(profile, reward);
  const { tier, fibbie: fib, ranAway, returning, base, bonuses, xpBefore } = reward;
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${profile.chests}`;
  const chest = { id, earnedNumber: profile.chests, tier, habitat: habitat ?? fib.habitat,
    sp: fib.sp, ranAway, returning, base, bonuses, xpBefore };
  (profile.pendingChests ??= []).push(chest);
  return chest;
}

export function peekBankedChest(profile, id) {
  const chest = profile.pendingChests?.find(c => c.id === id);
  if (!chest) return null;
  const { earnedNumber, tier, habitat, sp, ranAway, returning, base, bonuses, xpBefore } = chest;
  return {
    id, earnedNumber, tier, habitat, chest: true, currentXp: profile.xp,
    ...payout(base, xpBefore, bonuses),
    ...catchInfo(profile, fibbie(sp, 1), ranAway, returning),
  };
}

// Claim against a freshly loaded profile, then persist the removal and the
// catch in one save. A repeated tap or stale dialog cannot claim it twice.
export function openBankedChest(profile, id) {
  const reward = peekBankedChest(profile, id);
  if (!reward) return null;
  collect(profile, reward);
  profile.pendingChests = profile.pendingChests.filter(c => c.id !== id);
  return reward;
}

// One celebration per workout, using the highest milestone crossed.
export function milestone(before, after) {
  const crosses = n => Math.floor(before / n) < Math.floor(after / n);
  return crosses(10) ? 2 : crosses(5) ? 1 : 0;
}

// Count distinct active dates, walking backwards until a seven-day window
// has fewer than three. The calendar streak itself is never changed.
export function regularDays(history, today) {
  const day = key => Date.parse(key + 'T00:00:00Z') / 86400000;
  const end = day(today);
  const active = new Set(history.filter(counts).map(h => day(h.day)));
  let total = 0;
  // Include all three qualifying dates in the first week, even after a break.
  for (let d = end; d >= end - 49 && total < 20; d--) {
    let week = 0;
    for (let i = 0; i < 7; i++) if (active.has(d - i)) week++;
    if (week < 3) return d === end ? 0 : Math.min(20, total + week);
    if (active.has(d)) total++;
  }
  return total;
}
