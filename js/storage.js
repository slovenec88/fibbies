// One place for everything the app saves on the device (localStorage).
//
// - Progress lives under "limber." keys. Those keys are what backup codes carry,
//   except DEVICE_KEYS (settings, a one-time notice), which stay on each phone.
// - A value that can't be read is copied to "fibbies.rescue.<key>" before the app falls back to
//   an empty value, so the next save never destroys the only copy.
// - Failed writes (storage full, private mode) are reported once, so progress is never lost silently.

import { ROUTINES } from './data.js';
import { CATCH_LIMIT, FIBBIES, parseKey, keyOf } from './fibbies.js';

const PREFIX = 'limber.';
export const DEVICE_KEYS = new Set(['limber.settings', 'limber.levels-v2']);
const RESCUE = 'fibbies.rescue.';

let onFail = null;
let failReported = false;
export const onSaveFail = (fn) => { onFail = fn; };

/** Parsed JSON for `key`, or `fallback` when missing. Unreadable data is rescued, never dropped. */
export function readJSON(key, fallback) {
  let raw = null;
  try { raw = localStorage.getItem(key); } catch { return fallback; }
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch (e) {
    try { if (!localStorage.getItem(RESCUE + key)) localStorage.setItem(RESCUE + key, raw); } catch { /* ignore */ }
    console.warn(`Unreadable saved data in ${key}; a copy was kept in ${RESCUE + key}.`, e);
    return fallback;
  }
}

/** Saves `value` as JSON. Returns false (and tells listeners once) when the write fails. */
export function writeJSON(key, value) {
  return writeRaw(key, JSON.stringify(value));
}
function writeRaw(key, str) {
  try {
    localStorage.setItem(key, str);
    return true;
  } catch (e) {
    if (!failReported) { failReported = true; onFail?.(e); }
    return false;
  }
}

// Record the session and its reward together. Never consume a daily chest on a failed save.
export function saveSession(history, profile) {
  const key = 'limber.history';
  try {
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

/** Replaces all progress keys with `data` (device keys are left alone). All or nothing: if a write
 *  fails, the previous progress is put back and the error is rethrown. */
export function replaceProgress(data) {
  if (progressState(data) !== 'valid') throw new Error('Invalid progress');
  const before = snapshotProgress();
  try {
    for (const [k, v] of Object.entries(data)) if (synced(k) && typeof v === 'string') localStorage.setItem(k, v);
    for (const k of Object.keys(before)) if (!(k in data)) localStorage.removeItem(k);
  } catch (e) {
    for (const k of Object.keys(snapshotProgress())) if (!(k in before)) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(before)) writeRaw(k, v);
    throw e;
  }
}

/** XP stored in a progress snapshot (0 when missing or unreadable). */
export const xpOf = (data) => { try { return JSON.parse(data['limber.profile']).xp || 0; } catch { return 0; } };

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
const fromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));

const record = v => v && typeof v === 'object' && !Array.isArray(v);
const count = n => Number.isSafeInteger(n) && n >= 0;
const tier = n => count(n) && n < 4;
const dated = e => record(e) && typeof e.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.day)
  && new Date(e.day).toISOString().slice(0, 10) === e.day;
export const species = id => typeof id === 'string' && (FIBBIES.some(f => f.id === id) || /^(?:g_?|w_)[0-9a-z]{1,7}$/.test(id));
export const validTrail = trail => Array.isArray(trail) && trail.length < 4 && trail.every(tier);
function validKey(key) {
  if (typeof key !== 'string') return false;
  const { sp, stage } = parseKey(key);
  return species(sp) && key === keyOf(sp, stage);
}

function validProfile(p) {
  if (!record(p) || !count(p.xp)) return false;
  if (['fibers', 'chests'].some(k => k in p && !count(p[k]))) return false;
  if (p.escaped != null && !species(p.escaped)) return false;
  if ('chestTrail' in p && !validTrail(p.chestTrail)) return false;
  if (p.buddy != null && !validKey(p.buddy) && !species(p.buddy)) return false;
  if ('fibs' in p && (!Array.isArray(p.fibs) || !p.fibs.every(f => record(f) && validKey(f.k) && (!('at' in f) || count(f.at))))) return false;
  if ('catches' in p && (!Array.isArray(p.catches) || p.catches.length > CATCH_LIMIT ||
    !p.catches.every(f => record(f) && validKey(f.k) && parseKey(f.k).stage === 1 && count(f.at)))) return false;
  if ('dex' in p && (!record(p.dex) || !Object.entries(p.dex).every(([k, at]) => validKey(k) && count(at)))) return false;
  // Legacy saves expand each count into individual Fibbies during migration.
  if ('fibbies' in p && (!record(p.fibbies) || !Object.entries(p.fibbies).every(([id, f]) =>
    species(id) && record(f) && count(f.count) && f.count <= 100000))) return false;
  return true;
}

const level = v => count(v) && v <= 4;
function validFlex(e) {
  if (!dated(e) || !record(e.r) || !['toe', 'quad', 'squat', 'shoulder'].every(k => level(e.r[k]))) return false;
  return !('s' in e) || (record(e.s) && Object.values(e.s).every(pair =>
    Array.isArray(pair) && pair.length === 2 && pair.every(level)));
}

// A profile is optional before the first reward. Check every section before replacing anything.
// Empty and damaged saves both block restore but need different export messages.
function progressState(data) {
  try {
    if (!record(data) || Object.values(data).some(v => typeof v !== 'string')) return 'invalid';
    const history = JSON.parse(data['limber.history'] ?? '[]');
    const flex = JSON.parse(data['limber.flex'] ?? '[]');
    const favorites = JSON.parse(data['limber.favorites'] ?? '[]');
    if (!Array.isArray(favorites) || !favorites.every(id => typeof id === 'string' && id.length > 0)) return 'invalid';
    if (!Array.isArray(history) || !history.every(e => dated(e) && ('secs' in e || 'ratio' in e)
      && (!('chestTier' in e) || tier(e.chestTier))
      && (!('ratio' in e) || (Number.isFinite(e.ratio) && e.ratio >= 0 && e.ratio <= 1))
      && (!('secs' in e) || count(e.secs)) && (!('cat' in e) || typeof e.cat === 'string'))) return 'invalid';
    if (!Array.isArray(flex) || !flex.every(validFlex)) return 'invalid';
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
