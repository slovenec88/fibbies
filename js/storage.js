// One place for everything the app saves on the device (localStorage).
//
// - Progress lives under "limber." keys. Those keys are what backup codes carry,
//   except DEVICE_KEYS (settings, a one-time notice), which stay on each phone.
// - A value that can't be read is copied to "fibbies.rescue.<key>" before the app falls back to
//   an empty value, so the next save never destroys the only copy.
// - Failed writes (storage full, private mode) are reported once, so progress is never lost silently.

import { ROUTINES } from './data.js';
import { CATCH_LIMIT, FIBBIES, species, parseKey, keyOf } from './fibbies.js';

const PREFIX = 'limber.';
export const DEVICE_KEYS = new Set(['limber.settings', 'limber.levels-v2']);
const RESCUE = 'fibbies.rescue.';

let onFail = null;
let failReported = false;
export const onSaveFail = (fn) => { onFail = fn; };

// Keep the exact original, even when it parses but one of the fields is malformed.
// If the copy cannot fit, refuse an automatic save that would destroy the original.
const unrescued = new Map();
// A read exception gives us no original to rescue. Require a fresh read before saving.
const unreadable = new Set();
function rescue(key, raw) {
  try {
    let name = RESCUE + key;
    for (let i = 1; ; i++) {
      const existing = localStorage.getItem(name);
      if (existing === raw) break;
      if (existing === null) {
        localStorage.setItem(name, raw);
        break;
      }
      name = RESCUE + key + '.' + i;
    }
    unrescued.delete(key);
  } catch {
    unrescued.set(key, raw);
  }
}
function ensureRescued(key) {
  if (unreadable.has(key)) throw new Error('Cannot overwrite unread progress');
  if (unrescued.has(key)) {
    const raw = unrescued.get(key);
    if (localStorage.getItem(key) === raw) rescue(key, raw);
    else unrescued.delete(key);
    if (unrescued.has(key)) throw new Error('Cannot preserve damaged progress');
  }
}

/** Parsed JSON for `key`. Local repair keeps usable fields without changing the saved record. */
export function readJSON(key, fallback, schema) {
  let raw;
  try { raw = localStorage.getItem(key); } catch {
    unreadable.add(key);
    return fallback;
  }
  unreadable.delete(key);
  if (raw == null) return fallback;
  let value;
  try { value = JSON.parse(raw); } catch {
    rescue(key, raw);
    return fallback;
  }
  if (!schema || schema.valid(value)) return value;
  rescue(key, raw);
  return schema.recover(value);
}

/** Saves `value` as JSON. Returns false (and tells listeners once) when the write fails. */
export function writeJSON(key, value) {
  return writeRaw(key, JSON.stringify(value));
}
function writeRaw(key, str) {
  try {
    ensureRescued(key);
    localStorage.setItem(key, str);
    return true;
  } catch (e) {
    if (!failReported) { failReported = true; onFail?.(e); }
    return false;
  }
}

let pendingWrites = 0;
export const savingProfile = () => pendingWrites > 0;

// A merge, a practice and a saved chest all read and rewrite limber.profile.
// Keep their short read/change/save steps together across tabs and the installed app.
export async function withProfileLock(update) {
  // The packaged app has a single WebView. Write before Android can suspend it.
  if (globalThis.Capacitor?.isNativePlatform?.()) return update();
  let entered = false;
  pendingWrites++;
  try {
    if (globalThis.navigator?.locks) {
      return await navigator.locks.request('fibbies-profile', async () => {
        entered = true;
        const result = update();
        // Firefox publishes localStorage changes at the end of the task.
        await new Promise(resolve => setTimeout(resolve, 0));
        return result;
      });
    }
  } catch (error) {
    // Embedded browsers can expose locks but deny access. Never retry a write.
    if (entered) throw error;
  } finally {
    pendingWrites--;
  }
  return update();
}

// Record the session and its reward together. Never consume a daily chest on a failed save.
export function saveSession(history, profile) {
  const key = 'limber.history';
  try {
    // A rescue must not consume space freed by a shorter history: rollback needs it.
    ensureRescued(key);
    if (profile) ensureRescued('limber.profile');
    const before = localStorage.getItem(key);
    localStorage.setItem(key, JSON.stringify(history));
    if (profile) {
      try { localStorage.setItem('limber.profile', JSON.stringify(profile)); }
      catch {
        if (before === null) localStorage.removeItem(key);
        else localStorage.setItem(key, before);
        return false;
      }
    }
    return true;
  } catch { return false; }
}

const synced = (k) => k && k.startsWith(PREFIX) && !DEVICE_KEYS.has(k);

/** All progress keys as raw strings (what backup codes carry). */
export function snapshotProgress() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (synced(k)) data[k] = localStorage.getItem(k);
  }
  return data;
}

/** Replace progress, keeping device settings. Return false if the progress the user
 *  confirmed has changed. A write failure rolls back the replacement and throws. */
export function replaceProgress(data, expected) {
  if (progressState(data) !== 'valid') throw new Error('Invalid progress');
  const before = snapshotProgress();
  if (expected && (Object.keys(expected).length !== Object.keys(before).length ||
      Object.keys(expected).some(k => expected[k] !== before[k]))) return false;
  // Release space first. A smaller backup should fit even when the device is full.
  const keys = new Set([...Object.keys(before), ...Object.keys(data)]);
  const grows = k => !(k in before) || (k in data && data[k].length > before[k].length);
  const written = [];
  try {
    for (const k of [...keys].sort((a, b) => grows(a) - grows(b))) {
      if (!synced(k) || data[k] === before[k]) continue;
      if (k in data) localStorage.setItem(k, data[k]);
      else localStorage.removeItem(k);
      written.push(k);
    }
  } catch (e) {
    // Retrace only successful changes, in reverse. Each intermediate state already
    // fit the quota on the way in, even if a large profile became a small one.
    for (const k of written.reverse()) {
      if (k in before) localStorage.setItem(k, before[k]);
      else localStorage.removeItem(k);
    }
    throw e;
  }
  return true;
}

/** XP stored in a progress snapshot (0 when missing or unreadable). */
export function xpOf(data) {
  // Restore also previews the local snapshot, which may be damaged.
  try {
    const xp = JSON.parse(data['limber.profile']).xp;
    return count(xp) ? xp : 0;
  } catch { return 0; }
}

/** Asks the browser not to evict the site's storage under pressure (web only; harmless elsewhere). */
export function requestPersistence() {
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* ignore */ }
}

// ---------- Backup codes ----------
// "FIBBIES1:" + base64 of UTF-8 JSON { v: 1, at, data: { "limber.x": "<raw string>" } }.
const TAG = 'FIBBIES1:';
const toB64 = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromB64 = (b64) => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

const record = v => v && typeof v === 'object' && !Array.isArray(v);
const count = n => Number.isSafeInteger(n) && n >= 0;
const tier = n => count(n) && n < 4;
const dated = e => record(e) && typeof e.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.day)
  && new Date(e.day).toJSON()?.slice(0, 10) === e.day;
export { species };
export const validTrail = trail => Array.isArray(trail) && trail.length < 4 && trail.every(tier);
function validKey(key) {
  if (typeof key !== 'string') return false;
  const { sp, stage } = parseKey(key);
  return species(sp) && key === keyOf(sp, stage);
}

const validFib = f => record(f) && validKey(f.k) && (!('at' in f) || count(f.at));
const validSleep = f => !('sleeping' in f) || f.sleeping === false || (f.sleeping === true && parseKey(f.k).stage > 1);
const validCatch = f => validFib(f) && count(f.at) && parseKey(f.k).stage === 1;
const validDiscovery = ([k, at]) => validKey(k) && count(at);
// Legacy saves expand each count into individual Fibbies during migration.
const validLegacy = ([id, f]) => species(id) && record(f) && count(f.count) && f.count <= 100000;
// Bound total expansion across all families, including Originals.
function legacyEntries(map) {
  let remaining = 100000;
  return Object.entries(map).filter(entry => {
    if (!validLegacy(entry)) return false;
    const [, f] = entry;
    const copies = Math.max(1, f.count);
    if (copies > remaining) return false;
    remaining -= copies;
    return true;
  });
}
const validBuddy = id => id == null || validKey(id) || species(id);

const habitats = new Set(FIBBIES.map(f => f.habitat));
function validPending(c) {
  if (!record(c) || typeof c.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(c.id)
    || !count(c.earnedNumber) || !c.earnedNumber || !tier(c.tier) || !habitats.has(c.habitat) || !species(c.sp)
    || typeof c.ranAway !== 'boolean' || typeof c.returning !== 'boolean' || (c.ranAway && (c.returning || c.tier >= 2))
    || !count(c.base) || !count(c.xpBefore)) return false;
  const b = c.bonuses;
  return record(b) && count(b.streak) && count(b.regular) && [1, 1.25, 1.5, 1.75, 2, 2.25].includes(b.daily)
    && [b.firstToday, b.flex, b.perfect, b.lucky].every(v => typeof v === 'boolean');
}

function pendingChests(list) {
  const ids = new Set();
  return list.filter(c => {
    if (!validPending(c) || ids.has(c.id)) return false;
    ids.add(c.id);
    return true;
  });
}

function validProfile(p) {
  return record(p) && count(p.xp) && validBuddy(p.buddy)
    && (!('fibers' in p) || count(p.fibers)) && (!('chests' in p) || count(p.chests))
    && (p.escaped == null || species(p.escaped))
    && (!('chestTrail' in p) || validTrail(p.chestTrail))
    && (!('pendingChests' in p) || (Array.isArray(p.pendingChests) && pendingChests(p.pendingChests).length === p.pendingChests.length))
    && (!('fibs' in p) || (Array.isArray(p.fibs) && p.fibs.every(f => validFib(f) && validSleep(f))))
    && (!('catches' in p) || (Array.isArray(p.catches) && p.catches.length <= CATCH_LIMIT && p.catches.every(validCatch)))
    && (!('dex' in p) || (record(p.dex) && Object.entries(p.dex).every(validDiscovery)))
    && (!('fibbies' in p) || (record(p.fibbies) && legacyEntries(p.fibbies).length === Object.keys(p.fibbies).length));
}

// Only repair an on-device profile. Backup import and export remain strict.
function recoverProfile(p) {
  if (!record(p)) return {};
  for (const k of ['xp', 'fibers', 'chests']) if (!count(p[k])) delete p[k];
  if (!validBuddy(p.buddy)) delete p.buddy;
  if (!species(p.escaped)) delete p.escaped;
  if (!validTrail(p.chestTrail)) delete p.chestTrail;
  p.pendingChests = Array.isArray(p.pendingChests) ? pendingChests(p.pendingChests) : [];
  p.fibs = Array.isArray(p.fibs) ? p.fibs.filter(validFib) : [];
  for (const f of p.fibs) if (!validSleep(f)) delete f.sleeping;
  if (Array.isArray(p.catches)) p.catches = p.catches.filter(validCatch).slice(0, CATCH_LIMIT);
  if (!p.catches?.length || !Array.isArray(p.catches)) delete p.catches;
  p.dex = record(p.dex) ? Object.fromEntries(Object.entries(p.dex).filter(validDiscovery)) : {};
  if (record(p.fibbies)) p.fibbies = Object.fromEntries(legacyEntries(p.fibbies));
  else delete p.fibbies;
  return p;
}

export const profileSchema = { valid: validProfile, recover: recoverProfile };

const level = v => count(v) && v <= 4;
function validFlex(e) {
  if (!dated(e) || !record(e.r) || !['toe', 'quad', 'squat', 'shoulder'].every(k => level(e.r[k]))) return false;
  return !('s' in e) || (record(e.s) && Object.values(e.s).every(pair =>
    Array.isArray(pair) && pair.length === 2 && pair.every(level)));
}

function listSchema(validEntry, recoverable = validEntry) {
  return {
    valid: list => Array.isArray(list) && list.every(validEntry),
    recover: list => (Array.isArray(list) ? list : [list]).filter(recoverable),
  };
}
export const favoritesSchema = listSchema(id => typeof id === 'string' && id.length > 0);
export const historySchema = listSchema(e => dated(e) && ('secs' in e || 'ratio' in e)
  // Each new completion has exactly one recorded chest. Older formats omit the marker.
  && (!('completed' in e) || e.completed === ('chestTier' in e))
  && (!('chestTier' in e) || tier(e.chestTier))
  && (!('ratio' in e) || (Number.isFinite(e.ratio) && e.ratio >= 0 && e.ratio <= 1))
  && (!('secs' in e) || count(e.secs)) && (!('cat' in e) || typeof e.cat === 'string'));
// loadFlex cleans individual answers, including earlier formats for left and right.
export const flexSchema = listSchema(validFlex, e => dated(e) && record(e.r));

// A profile is optional before the first reward. Check every section before replacing anything.
// Empty and damaged saves both block restore but need different export messages.
function progressState(data) {
  try {
    if (!record(data) || Object.values(data).some(v => typeof v !== 'string')) return 'invalid';
    const history = JSON.parse(data['limber.history'] ?? '[]');
    const flex = JSON.parse(data['limber.flex'] ?? '[]');
    const favorites = JSON.parse(data['limber.favorites'] ?? '[]');
    if (!favoritesSchema.valid(favorites) || !historySchema.valid(history) || !flexSchema.valid(flex)) return 'invalid';
    if ('limber.profile' in data) return validProfile(JSON.parse(data['limber.profile'])) ? 'valid' : 'invalid';
    if (history.length || flex.length) return 'valid';
    // Older backups may contain retired routines. At least one favorite must still be usable here.
    return ROUTINES.some(r => favorites.includes(r.id)) ? 'valid' : 'empty';
  } catch { return 'invalid'; }
}

export function makeBackupCode() {
  const data = snapshotProgress();
  const state = progressState(data);
  if (state === 'empty') return null;
  if (state === 'invalid') throw new SyntaxError('Invalid progress');
  return TAG + toB64(JSON.stringify({ v: 1, at: Date.now(), data }));
}

/** Parses a backup code. Returns { at, data } or null if it isn't a valid Fibbies backup. */
export function readBackupCode(text) {
  try {
    const s = String(text || '').replace(/\s+/g, '');
    const i = s.indexOf(TAG);
    if (i < 0) return null;
    const obj = JSON.parse(fromB64(s.slice(i + TAG.length)));
    if (obj?.v !== 1 || !record(obj.data)) return null;
    const data = {};
    for (const [k, v] of Object.entries(obj.data)) {
      if (!synced(k)) continue;
      if (typeof v !== 'string') return null;
      data[k] = v;
    }
    return progressState(data) === 'valid' ? { at: Number(obj.at) || 0, data } : null;
  } catch { return null; }
}
