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
  const profile = migrateProfile({ xp: 0, fibers: 0, chests: 0, buddy: null, ...p });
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
export const QUESTS = [
  { cat: 'before', icon: 'bolt' },
  { cat: 'strength', icon: 'exercise' },
  { cat: 'after', icon: 'fitness_center' },
  { cat: 'evening', icon: 'self_improvement' },
];

/** Today's bonus: +25% fibers for each kind of routine (warm-up, cool-down, relax,
 *  strength) already done today, so it grows through the day: x1, x1.25, x1.5, x1.75, x2. */
export const DAILY_STEP = 0.25;
export const dailyBonus = (cats) => 1 + DAILY_STEP * QUESTS.filter((q) => cats.has(q.cat)).length;

/** Only sessions at least half completed count toward streaks, quests and bonuses. */
export const counts = (h) => (h.ratio ?? 1) >= 0.5;
/** Categories completed today, from the session log. */
export function todaysCats(log, day) {
  return new Set(log.filter((h) => h.day === day && h.cat && counts(h)).map((h) => h.cat));
}

// ---------- Reward computation ----------
// Chance a Fibbie runs off, by chest tier (wooden, rare, epic, legendary). Never twice in a row,
// so a wooden chest really loses about 1 in 4.
const RUN_AWAY = [0.35, 0.25, 0.12, 0];
/** More than this many seconds of real work opens a legendary chest. */
export const LONG_SECS = 18 * 60;
const recordedChest = h => Number.isInteger(h.chestTier) && !!TIERS[h.chestTier];

// Before tiers were logged, only the last active day's chests carried over.
// A history-only backup may also contain newer, explicitly awarded chests.
function legacyTrail(history) {
  const first = history.findIndex(recordedChest);
  const old = first < 0 ? history : history.slice(0, first);
  let tiers = [];
  for (let i = old.length - 1; i >= 0; i--) {
    const h = old[i];
    if (h.secs > LONG_SECS || (counts(h) && QUESTS.some(q => q.cat === h.cat))) {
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
    const complete = counts(h);
    // Recorded awards used the unrounded clock. Only infer eligibility for older entries.
    if (recordedChest(h)) tiers.push(h.chestTier);
    else if (h.secs > LONG_SECS) tiers.push(3);
    else if (complete && !prior.has(h.cat) && QUESTS.some(q => q.cat === h.cat)) {
      tiers.push(QUESTS.filter(q => prior.has(q.cat)).length);
    }
    if (complete) prior.add(h.cat);
  }
  return tiers;
}

export function todaysChests(history, day) {
  const totals = TIERS.map(() => 0);
  for (const tier of dayTiers(history, day)) totals[tier]++;
  return totals;
}

const round2 = (x) => Math.round(x * 100) / 100;

/**
 * @param o.holdSecs    planned seconds of stretching (sum of holds)
 * @param o.ratio       0..1 how much of the session was actually done
 * @param o.secs        seconds actually spent in the session
 * @param o.skips       number of skipped stretches
 * @param o.scale       session-length setting
 * @param o.priorToday  Set of categories already done today (before this session)
 * @param o.firstToday  true if this is the first session today
 * @param o.streak      streak in days, including today
 * @param o.profile     current profile (not mutated)
 */
export function computeReward(o, rand = Math.random) {
  const { holdSecs, ratio, skips, scale, priorToday, firstToday, streak, profile, secs = 0 } = o;
  const base = Math.max(1000, Math.round((holdSecs * FIBERS_PER_SEC * ratio) / 10) * 10);
  const perfect = skips === 0 && ratio >= 0.95;
  const daily = dailyBonus(priorToday);
  const lucky = rand() < 0.08;

  const mults = [];
  if (firstToday) mults.push({ icon: 'wb_sunny', label: t('m.first'), x: 1.2 });
  if (o.regular > Math.max(1, streak)) mults.push({ icon: 'verified', label: t('regularity'), x: round2(1 + .1 * Math.min(o.regular, 20)) });
  else if (streak >= 2) mults.push({ icon: 'local_fire_department', label: t('m.streak', { n: streak }), x: round2(1 + 0.1 * Math.min(streak, 20)) });
  if (daily > 1) mults.push({ icon: 'trending_up', label: t('todayBonus'), x: daily, hot: daily >= 1.5 });
  if (scale === 'flex') mults.push({ icon: 'self_improvement', label: t('m.flex'), x: 1.5 });
  if (perfect) mults.push({ icon: 'verified', label: t('m.perfect'), x: 1.25 });
  if (lucky) mults.push({ icon: 'casino', label: t('m.lucky'), x: 3, hot: true });

  let total = base;
  const steps = [base];
  for (const m of mults) {
    total = Math.round(total * m.x);
    steps.push(total);
  }

  const trail = profile.chestTrail ?? [];
  const returning = !!profile.escaped;
  // finish() has checked eligibility. Repeats and short routines advance the same trail.
  const tier = secs > LONG_SECS ? 3 : trail.length;
  const fib = fibbie(profile.escaped || dropFibbie(tier, profile, rand, o.habitat), 1);
  // Shy Fibbies run off: most often from a wooden chest, less from rare and epic, never from a
  // legendary. Someone's first two Fibbies always stay, and none run off twice in a row.
  const ranAway = profile.chests >= 2 && !returning && !profile.lastRanAway && rand() < RUN_AWAY[tier];
  const copies = countOf(profile, fib.key) + (ranAway ? 0 : 1);
  const before = levelProgress(profile.xp);
  const after = levelProgress(profile.xp + total);
  return {
    base, mults, steps, total, chest: true, tier, perfect, daily, lucky, ranAway, returning,
    chestTrail: trail.length === TIERS.length - 1 ? [] : [...trail, tier],
    fibbie: fib, isNew: !!fib && !profile.dex[fib.key], copies,
    xpBefore: profile.xp, xpAfter: profile.xp + total,
    levelBefore: before.level, levelAfter: after.level,
  };
}

export function applyReward(profile, r) {
  profile.xp += r.total;
  profile.fibers += r.total;
  if (!r.chest) return profile;
  profile.chests += 1;
  profile.chestTrail = r.chestTrail;
  profile.escaped = r.ranAway ? r.fibbie.sp : null;
  profile.lastRanAway = !!r.ranAway;
  if (!r.ranAway) addFibbie(profile, keyOf(r.fibbie.sp, 1));
  return profile;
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
