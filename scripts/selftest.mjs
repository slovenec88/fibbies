// Self-test for the code that can lose someone's progress: saving, backup codes, restore,
// No dependencies: `node scripts/selftest.mjs` (exit code 1 on failure).
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';

// ---- In-memory browser bits: localStorage (with a "storage full" switch) ----
const mem = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { if (full) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
  key: (i) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
console.warn = () => {};

const root = new URL('../js/', pathToFileURL(process.argv[1]));
const S = await import(new URL('storage.js', root));

let failed = 0;
async function test(name, fn) {
  try { await fn(); console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '\n     ', e.message); }
}
const profile = (xp) => JSON.stringify({ xp, fibers: xp, chests: 1, fibs: [], dex: {} });
const reset = (data) => { mem.clear(); for (const [k, v] of Object.entries(data)) mem.set(k, v); };

await test('shaking: stage boundaries, stable supports and stillness', async () => {
  const { shakeSequence, stageAt, shakeDuration, shakePose } = await import(new URL('shake-motion.js', root));
  const sample = index => Array.from({ length: 600 }, (_, i) => shakePose(index, i / 30, 40, false));
  const shaking = sample(1);
  const heights = shaking.map(p => p.h[1]);
  assert.ok(Math.max(...heights) - Math.min(...heights) > 8);
  assert.ok(shaking.some(p => p.hN[0] < p.h[0]));
  assert.ok(sample(3).some(p => Math.max(p.hN[1], p.hF[1]) < 38));
  assert.equal(shakeDuration, 380);
  assert.deepEqual(shakeSequence, [8, 240, 38, 80, 14]);
  let time = 0;
  for (const [index, duration] of shakeSequence.entries()) {
    assert.equal(stageAt(time).index, index);
    assert.equal(stageAt(time + duration - .001).index, index);
    time += duration;
    for (const seated of [true, false]) {
      const at = seconds => shakePose(index, seconds, duration, seated);
      const initial = at(0);
      assert.deepEqual(at(duration), initial);
      for (let frame = 1; frame <= 180; frame++) {
        const pose = at(frame / 30);
        assert.deepEqual(pose.fN, initial.fN);
        assert.deepEqual(pose.fF, initial.fF);
        if (seated) assert.deepEqual(pose.h, initial.h);
        if ([0, 2, 4].includes(index)) assert.deepEqual(pose, initial);
      }
    }
  }
  assert.equal(stageAt(time), null);
});

await test('shaking: room for speech, real stillness and music-led movement', async () => {
  const { shakeSequence, stageAt, cuesFor, shakePose } = await import(new URL('shake-motion.js', root));
  const { t, getLang, setLang } = await import(new URL('i18n.js', root));
  const previous = getLang();
  setLang('en');
  const copy = t('shaking');
  setLang(previous);
  assert.deepEqual([0, 8, 248, 286, 366].map(s => stageAt(s).index), [0, 1, 2, 3, 4]);
  for (const [index, duration] of shakeSequence.entries()) {
    for (const seated of [true, false]) {
      const cues = cuesFor(index, copy, seated);
      assert.equal(cues[0].at, 0);
      for (const [i, cue] of cues.entries()) {
        const gap = (cues[i + 1]?.at ?? duration) - cue.at;
        assert.ok(gap > 1 + .43 * cue.text.split(' ').length, cue.text);
      }
      if (index === 1) assert.equal(cues.at(-1).at, duration - 10);
      if (index === 2) assert.deepEqual(cues.map(c => c.at), [0, 6, 32]);
      if (index === 3) assert.ok(cues[1].at > duration / 2);
    }
  }
  const demo = Array.from({ length: 210 }, (_, i) => shakePose(3, i / 30, 7, false));
  assert.ok(demo.some(p => Math.max(p.hN[1], p.hF[1]) < 38));
});

await test('movement: every language guides both postures in its own words', async () => {
  const { LANGS, getLang, setLang, t } = await import(new URL('i18n.js', root));
  const { cuesFor, shakeSequence } = await import(new URL('shake-motion.js', root));
  const before = getLang();
  setLang('en');
  const english = t('shaking');
  try {
    for (const { id } of LANGS) {
      setLang(id);
      const copy = t('shaking');
      assert.equal(copy.titles.length, 5);
      if (id !== 'en') assert.notEqual(copy.invitation, english.invitation);
      for (const seated of [true, false]) for (const phase of shakeSequence.keys()) {
        const cues = cuesFor(phase, copy, seated);
        assert.equal(cues.length, [1, 10, 3, 3, 2][phase]);
        assert.ok(cues.every(cue => typeof cue.text === 'string' && cue.text.trim()));
      }
    }
  } finally { setLang(before); }
});

await test('breathing: slower pace preserves session minutes or whole box rounds', async () => {
  const { practice, lengths, currentBreath } = await import(new URL('breath-patterns.js', root));
  assert.deepEqual(lengths.map(l => l.label), ['standard', 'long', 'flex60']);
  assert.deepEqual(practice('box', .8), practice('box', 1));
  for (const { scale, boxes, minutes } of lengths) {
    for (const [id, times] of [['slow', [5, 5]], ['long', [6, 9]], ['box', [6, 6, 6, 6]]]) {
      const p = practice(id, scale, 'slower');
      assert.deepEqual(p.phases.map(x => x.seconds), times);
      assert.equal(p.duration, id === 'box' ? boxes * 24 : minutes * 60);
      assert.equal(p.duration % p.cycle, 0);
      assert.deepEqual(practice(id, scale, 'steady'), practice(id, scale));
      if (id === 'box') {
        assert.equal(currentBreath(p, 8).size, 1);
        assert.equal(currentBreath(p, 21).size, 0);
      }
    }
  }
});

await test('breathing: exact phase boundaries, whole breaths and total time', async () => {
  const { currentBreath, practice, ending } = await import(new URL('breath-patterns.js', root));
  const cases = [[ending, 24, [4, 4]]];
  for (const [scale, seconds, boxSeconds] of [[1, 300, 64], [1.25, 600, 128], ['flex', 900, 192]]) {
    cases.push([practice('hum', scale), seconds, [5, 7]], [practice('hum', scale, 'steady'), seconds, [4, 6]]);
    cases.push([practice('slow', scale), seconds, [3, 3]], [practice('long', scale), seconds, [4, 6]],
      [practice('box', scale), boxSeconds, [4, 4, 4, 4]]);
    const focus = practice('focus', scale);
    assert.equal(focus.duration, seconds);
    assert.deepEqual(focus.phases, []);
  }
  for (const [pattern, duration, times] of cases) {
    assert.equal(pattern.duration, duration);
    let second = 0;
    for (let round = 0; second < duration; round++) {
      for (const [index, time] of times.entries()) {
        const a = currentBreath(pattern, second);
        const b = currentBreath(pattern, second + time - 0.001);
        assert.equal(a.round, round);
        assert.equal(a.age, 0);
        assert.equal(a.remaining, time);
        assert.equal(a.index, index);
        assert.equal(b.index, index);
        assert.equal(b.remaining, 1);
        assert.equal(a.key, !index ? 'inhale' : times.length === 4 && index % 2 ? 'holdBreath' : 'exhale');
        if (a.key === 'holdBreath') {
          assert.equal(a.size, index === 1 ? 1 : 0);
          assert.equal(a.size, b.size);
        } else {
          assert.ok(Math.abs(currentBreath(pattern, second + time / 2).size - 0.5) < 1e-8);
          assert.equal(a.size, a.key === 'inhale' ? 0 : 1);
        }
        second += time;
      }
    }
    assert.equal(second, duration);
    assert.equal(currentBreath(pattern, duration), null);
  }
});

await test('Workouts has a complete catalog and routine captions in every language', async () => {
  const { LANGS, t, setLang, getLang } = await import(new URL('i18n.js', root));
  const { QUESTS } = await import(new URL('rewards.js', root));
  const { ROUTINES } = await import(new URL('data.js', root));
  const original = getLang();
  setLang('en');
  const keys = Object.keys(t('workouts'));
  for (const { id } of ROUTINES) assert.ok(keys.includes(id), id);
  for (const { id } of LANGS) {
    setLang(id);
    const copy = id === 'en' ? t('workouts') : (await import(new URL(`lang/${id}.js`, root))).UI.workouts;
    for (const key of keys) assert.ok(copy[key]?.trim(), `${id}: ${key}`);
    assert.ok(copy.upTo.includes('{n}'));
    assert.equal(t('bonusProgress').length, QUESTS.length, id);
  }
  setLang(original);
});

await test('every routine exercise has a guide and play button in every supported language', async () => {
  const { ROUTINES } = await import(new URL('data.js', root));
  const { LANGS, setLang, t } = await import(new URL('i18n.js', root));
  const { exerciseGuide } = await import(new URL('localize.js', root));
  const ids = new Set(ROUTINES.flatMap(({ items }) => items.map(([id]) => id)));
  for (const { id: lang } of LANGS) {
    setLang(lang);
    for (const id of ids) {
      const guide = exerciseGuide(id);
      assert.ok(guide.trim(), `${lang}: ${id}`);
      if (lang !== 'en') assert.notEqual(guide, exerciseGuide(id, 'en'), `${lang}: ${id}`);
    }
    assert.notEqual(t('playAnimation'), 'playAnimation', lang);
  }
  setLang('en');
});

// ---- storage ----
await test('favorites survive a backup before the first workout and malformed lists are rejected', () => {
  reset({ 'limber.favorites': '["top5-before"]' });
  const saved = S.readBackupCode(S.makeBackupCode());
  reset({});
  S.replaceProgress(saved.data);
  assert.deepEqual(S.readJSON('limber.favorites', []), ['top5-before']);
  assert.throws(() => S.replaceProgress({ 'limber.favorites': '[null]' }), /Invalid progress/);
  assert.deepEqual(S.snapshotProgress(), saved.data);
});
await test('unknown favorites alone cannot replace progress, but old IDs do not block usable backups', () => {
  const saved = { 'limber.profile': profile(2500000) };
  reset(saved);
  const data = { 'limber.favorites': '["no-such-id"]' };
  assert.equal(S.readBackupCode('FIBBIES1:' + btoa(JSON.stringify({ v: 1, data }))), null);
  assert.throws(() => S.replaceProgress(data), /Invalid progress/);
  assert.deepEqual(S.snapshotProgress(), saved);
  S.replaceProgress({ ...data, ...saved });
  assert.deepEqual(S.snapshotProgress(), { ...data, ...saved });
  S.replaceProgress({ 'limber.favorites': '["no-such-id","top5-before"]' });
  assert.deepEqual(S.readJSON('limber.favorites', []), ['no-such-id', 'top5-before']);
});
await test('unreadable data is rescued, not dropped', () => {
  reset({ 'limber.profile': '{"xp": 1' });
  assert.equal(S.readJSON('limber.profile', 'fallback'), 'fallback');
  assert.equal(mem.get('fibbies.rescue.limber.profile'), '{"xp": 1');
});
await test('a transient read failure cannot replace progress with defaults on the next write', async () => {
  const { loadProfile } = await import(new URL('rewards.js', root));
  const old = { 'limber.history': '[{"day":"2026-01-02","secs":30}]', 'limber.profile': profile(500) };
  const get = localStorage.getItem;
  for (const failedKey of Object.keys(old)) {
    reset(old);
    localStorage.getItem = key => { if (key === failedKey) throw Error('unavailable'); return get(key); };
    let history, p;
    try {
      history = S.readJSON('limber.history', [], S.historySchema);
      p = loadProfile(history);
    } finally { localStorage.getItem = get; }
    assert.equal(S.saveSession(history, p), false);
    assert.deepEqual(S.snapshotProgress(), old);
    const retry = S.readJSON('limber.history', [], S.historySchema);
    assert.ok(S.saveSession(retry, loadProfile(retry)));
    assert.equal(S.readJSON('limber.profile').xp, 500);
    assert.equal(retry.length, 1);
  }
});
await test('restore only calculates levels from valid local XP', () => {
  for (const raw of ['{"xp":1e400}', '{"xp":"Infinity"}', '{"xp":-1}', '{"xp":1.5}', 'null', '{']) {
    assert.equal(S.xpOf({ 'limber.profile': raw }), 0);
  }
  assert.equal(S.xpOf({ 'limber.profile': '{"xp":9000000}' }), 9000000);
});
await test('damaged local profile keeps usable progress and a raw copy before migration', async () => {
  const { loadProfile, saveProfile } = await import(new URL('rewards.js', root));
  const raw = JSON.stringify({
    xp: 456, fibers: 250, buddy: 1, fibs: [null, {}, { k: 'octi@1', at: 5 }],
    catches: [null, { k: 'octi@1', at: 5 }], dex: { garbage: 1, 'octi@1': 5 },
    fibbies: { quaddy: { count: 2 }, hippy: { count: 100001 } }, chestTrail: [0, 1],
  });
  reset({ 'limber.profile': raw });
  const result = loadProfile([]);
  assert.deepEqual(result.fibs.map(f => f.k), ['octi@1', 'quaddy@1', 'quaddy@1']);
  assert.deepEqual(result.catches, [{ k: 'octi@1', at: 5 }]);
  assert.deepEqual(result.dex, { 'octi@1': 5, 'quaddy@1': 1 });
  assert.deepEqual([result.xp, result.fibers, result.buddy, result.chestTrail], [456, 250, null, [0, 1]]);
  assert.equal(mem.get('limber.profile'), raw);
  assert.equal(mem.get('fibbies.rescue.limber.profile'), raw);
  assert.throws(() => S.makeBackupCode(), /Invalid progress/);
  assert.equal(saveProfile(result), true);
  assert.equal(mem.get('fibbies.rescue.limber.profile'), raw);
  assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
  for (const value of [null, [], { xp: 'Infinity' }, { xp: 456, fibs: [null] }, { xp: 456, buddy: 1 }]) {
    const raw = JSON.stringify(value);
    reset({ 'limber.profile': raw });
    const recovered = loadProfile([]);
    assert.equal(recovered.xp, value?.xp === 456 ? 456 : 0);
    assert.deepEqual(recovered.fibs, []);
    assert.equal(mem.get('fibbies.rescue.limber.profile'), raw);
    S.replaceProgress({ 'limber.profile': profile(10) });
    assert.equal(loadProfile([]).xp, 10);
  }
});
await test('when recovery storage is full a reward cannot destroy the only profile copy', async () => {
  const { loadProfile, saveProfile } = await import(new URL('rewards.js', root));
  const raw = '{"xp":456,"fibs":[null]}';
  reset({ 'limber.profile': raw, 'fibbies.rescue.limber.profile': 'older' });
  const set = localStorage.setItem;
  localStorage.setItem = (k, v) => { if (k.startsWith('fibbies.rescue.')) throw Error('full'); set(k, v); };
  let recovered;
  try {
    recovered = loadProfile([]);
    assert.equal(recovered.xp, 456);
    assert.equal(saveProfile(recovered), false);
    assert.equal(S.saveSession([], recovered), false);
    assert.deepEqual(S.snapshotProgress(), { 'limber.profile': raw });
  } finally { localStorage.setItem = set; }
  assert.equal(saveProfile(recovered), true);
  assert.equal(mem.get('fibbies.rescue.limber.profile'), 'older');
  assert.equal(mem.get('fibbies.rescue.limber.profile.1'), raw);
});
await test('a failed write reports false', () => {
  full = true;
  try { assert.equal(S.writeJSON('limber.history', []), false); } finally { full = false; }
});
await test('backup code round trip keeps progress and leaves device settings out', () => {
  reset({ 'limber.profile': profile(500), 'limber.history': '[{"day":"2026-11-20","secs":60,"note":"Šč 😀"}]', 'limber.settings': '{"lang":"sl"}' });
  const back = S.readBackupCode('text around it\n' + S.makeBackupCode() + '\n');
  assert.deepEqual(back.data, S.snapshotProgress());
  assert.ok(!('limber.settings' in back.data));
  assert.equal(S.readBackupCode('not a code'), null);
});
await test('backup before the first reward restores flexibility and session history', async () => {
  const { saveFlex, loadFlex } = await import(new URL('flex.js', root));
  reset({});
  saveFlex('2026-12-26', { toe: 3, quad: [1, 2], squat: 4, shoulder: [3, 2] });
  const before = loadFlex();
  const code = S.makeBackupCode();
  reset({ 'limber.settings': '{"lang":"sl"}' });
  S.replaceProgress(S.readBackupCode(code).data);
  assert.deepEqual(loadFlex(), before);
  assert.equal(mem.get('limber.settings'), '{"lang":"sl"}');
  reset({ 'limber.history': '[{"day":"2026-12-26","ratio":0.496}]' });
  assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
});
await test('a date alone cannot replace an existing profile', () => {
  const saved = { 'limber.profile': profile(2500000) };
  reset(saved);
  const data = { 'limber.history': '[{"day":"2026-12-26"}]' };
  assert.equal(S.readBackupCode('FIBBIES1:' + btoa(JSON.stringify({ v: 1, data }))), null);
  assert.throws(() => S.replaceProgress(data), /Invalid progress/);
  assert.deepEqual(S.snapshotProgress(), saved);
});
await test('export distinguishes damaged progress from an empty device', () => {
  for (const data of [{}, { 'limber.flex': '[]' }, { 'limber.history': '[]' }]) {
    reset(data);
    assert.equal(S.makeBackupCode(), null);
  }
  for (const data of [{ 'limber.history': '[{}]' }, { 'limber.profile': 'null' },
    { 'limber.profile': profile(500), 'limber.flex': '{' }, { 'limber.profile': '{', 'limber.flex': '[{"day":"2026-12-26","r":{}}]' }]) {
    reset(data);
    assert.throws(() => S.makeBackupCode(), /Invalid progress/);
    assert.deepEqual(S.snapshotProgress(), data);
  }
});
await test('invalid fields are rejected even alongside valid progress', () => {
  const valid = { 'limber.profile': profile(42) };
  for (const data of [
    { ...valid, 'limber.history': '{' }, { ...valid, 'limber.flex': '[{"day":"2026-12-26","r":{}}]' },
    { ...valid, 'limber.history': '[{"day":"2026-12-26","ratio":1.1}]' },
    { 'limber.flex': '[{"day":"2026-12-26","r":{}}]' },
    ...[{}, { xp: '5' }, { xp: 5, fibs: [null] }, { xp: 5, fibs: [{ k: 3 }] },
      { xp: 5, buddy: {} }, { xp: 5, dex: [] }].map(p => ({ 'limber.profile': JSON.stringify(p) })),
  ]) {
    const code = 'FIBBIES1:' + btoa(JSON.stringify({ v: 1, data }));
    reset(valid);
    assert.equal(S.readBackupCode(code), null, JSON.stringify(data));
    assert.throws(() => S.replaceProgress(data), /Invalid progress/);
    assert.deepEqual(S.snapshotProgress(), valid);
  }
});
await test('invalid UTF-8 bytes cannot silently corrupt a restored favorite', () => {
  const data = { 'limber.favorites': JSON.stringify(['top5-before', 'damaged-\xff']) };
  // btoa encodes the literal byte FF, which cannot occur in UTF-8.
  assert.equal(S.readBackupCode('FIBBIES1:' + btoa(JSON.stringify({ v: 1, data }))), null);
});
await test('no empty backup export on a phone with only settings', () => {
  reset({ 'limber.settings': '{}', 'limber.levels-v2': '1' });
  assert.equal(S.makeBackupCode(), null);
});
await test('legacy and evolved collections survive a backup', () => {
  for (const p of [{ xp: 42, fibbies: { quaddy: { count: 2 } }, buddy: 'quaddy' },
    { xp: 42, fibs: [{ k: 'g_a1@2', u: 'a', at: 1 }], dex: { 'g_a1@2': 1 }, buddy: 'g_a1@2' }]) {
    reset({ 'limber.profile': JSON.stringify(p) });
    assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
  }
});
await test('merging the last pair after restore keeps discoveries absent from an older album index', async () => {
  const { loadProfile, saveProfile } = await import(new URL('rewards.js', root));
  const { mergeFibbies } = await import(new URL('fibbies.js', root));
  const p = { xp: 42, fibs: [{ k: 'octi@1', at: 5 }, { k: 'octi@1', at: 6 }],
    catches: [{ k: 'quaddy@1', at: 7 }, { k: 'octi@1', at: 6 },
      { k: 'octi@1', at: 5 }, { k: 'octi@1', at: 3 }] };
  reset({ 'limber.profile': JSON.stringify(p) });
  const saved = S.readBackupCode(S.makeBackupCode());
  reset({});
  S.replaceProgress(saved.data);
  const loaded = loadProfile([]);
  assert.ok(mergeFibbies(loaded, 'octi@1'));
  assert.ok(saveProfile(loaded));
  const again = loadProfile([]);
  assert.deepEqual(again.fibs.map(f => f.k), ['octi@2']);
  assert.equal(again.dex['octi@1'], 3);
  assert.equal(again.dex['quaddy@1'], 7);
  assert.deepEqual(again.catches, p.catches);
});
await test('a reset device clock does not invalidate a new catch or merge', async () => {
  const { loadProfile, saveProfile } = await import(new URL('rewards.js', root));
  const { addFibbie, mergeFibbies } = await import(new URL('fibbies.js', root));
  reset({});
  const now = Date.now;
  try {
    Date.now = () => -3600000;
    const p = loadProfile([]);
    addFibbie(p, 'octi@1');
    addFibbie(p, 'octi@1');
    assert.ok(saveProfile(p));
    const loaded = loadProfile([]);
    assert.ok(mergeFibbies(loaded, 'octi@1'));
    assert.ok(saveProfile(loaded));
  } finally { Date.now = now; }
  const again = loadProfile([]);
  assert.deepEqual(again.fibs.map(f => f.k), ['octi@2']);
  assert.equal(again.catches.length, 2);
  assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
});
await test('generated legacy copies, discoveries and buddy survive migration without duplication', async () => {
  const { loadProfile, saveProfile } = await import(new URL('rewards.js', root));
  const p = { xp: 42, fibbies: { g_abc: { count: 2 }, g123: { count: 1 }, w_abc: { count: 1 } },
    fibs: [{ k: 'g_abc@1', at: 0 }], buddy: 'g_abc' };
  reset({ 'limber.profile': JSON.stringify(p) });
  const backup = S.readBackupCode(S.makeBackupCode());
  reset({});
  S.replaceProgress(backup.data);
  const loaded = loadProfile([]);
  assert.deepEqual(loaded.fibs.map(f => f.k), ['g_abc@1', 'g_abc@1', 'g123@1', 'w_abc@1']);
  assert.deepEqual(loaded.dex, { 'g_abc@1': 1, 'g123@1': 1, 'w_abc@1': 1 });
  assert.equal(loaded.buddy, 'g_abc@1');
  assert.ok(saveProfile(loaded));
  assert.deepEqual(loadProfile([]), loaded);
  assert.throws(() => S.replaceProgress({ 'limber.profile': JSON.stringify({
    xp: 42, fibbies: { g_abc: { count: 99999 }, w_abc: { count: 2 } },
  }) }), /Invalid progress/);
});
await test('local lists rescue malformed originals and retain usable entries, including legacy answers', async () => {
  const { loadFlex, saveFlex } = await import(new URL('flex.js', root));
  const day = '2026-01-02';
  const history = [{ day, secs: 45 }, { day, ratio: 0.6 }];
  const answers = { toe: 1, quad: 2, squat: 3, shoulder: 4 };
  const raw = {
    'limber.history': JSON.stringify([...history, null, { day: '2026-13-40', secs: 42 }, { day, ratio: 2 }]),
    'limber.favorites': '[null,"top5-before","",3]',
    'limber.flex': JSON.stringify([{ day, r: answers }, null, { day: '2026-02-30', r: answers },
      { day: '2026-01-03', r: { ...answers, quad: [1, 3], toe: { toString: null }, squat: 8 } }]),
  };
  reset(raw);
  assert.deepEqual(S.readJSON('limber.history', [], S.historySchema), history);
  assert.deepEqual(S.readJSON('limber.favorites', [], S.favoritesSchema), ['top5-before']);
  assert.deepEqual(loadFlex(), [
    { day, r: { ...answers, quad: [2, 2], shoulder: [4, 4] } },
    { day: '2026-01-03', r: { toe: 0, quad: [1, 3], squat: 4, shoulder: [4, 4] } },
  ]);
  assert.deepEqual(S.snapshotProgress(), raw);
  assert.throws(() => S.makeBackupCode(), /Invalid progress/);
  assert.ok(S.saveSession(history));
  assert.ok(S.writeJSON('limber.favorites', ['top5-before']));
  assert.ok(saveFlex('2026-01-04', answers));
  for (const [k, v] of Object.entries(raw)) assert.equal(mem.get('fibbies.rescue.' + k), v);
  assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
  const single = JSON.stringify(history[0]);
  reset({ 'limber.history': single });
  assert.deepEqual(S.readJSON('limber.history', [], S.historySchema), [history[0]]);
  assert.equal(mem.get('fibbies.rescue.limber.history'), single);
});
await test('a rejected session write leaves history and profile together, then retries once', () => {
  const set = localStorage.setItem;
  for (const failedKey of ['limber.history', 'limber.profile']) {
    for (const old of [{}, { 'limber.profile': profile(5), 'limber.history': '[]' }]) {
      reset(old);
      const log = [{ day: '2026-12-26', cat: 'before', ratio: 1 }];
      localStorage.setItem = (k, v) => { if (k === failedKey) throw Error('full'); set(k, v); };
      try { assert.equal(S.saveSession(log, JSON.parse(profile(10))), false); }
      finally { localStorage.setItem = set; }
      assert.deepEqual(S.snapshotProgress(), old);
      assert.equal(S.saveSession(log, JSON.parse(profile(10))), true);
      assert.equal(mem.get('limber.profile'), profile(10));
      assert.deepEqual(JSON.parse(mem.get('limber.history')), log);
    }
  }
});
await test('flexibility and evolution report write failure to the UI', async () => {
  const { saveFlex } = await import(new URL('flex.js', root));
  const { saveProfile } = await import(new URL('rewards.js', root));
  reset({});
  full = true;
  try {
    assert.equal(saveProfile(JSON.parse(profile(5))), false);
    assert.equal(saveFlex('2026-12-26', { toe: 1, quad: 2, squat: 3, shoulder: 4 }), false);
  } finally { full = false; }
  assert.equal(mem.size, 0);
});

await test('restore replaces progress but keeps device settings', () => {
  reset({ 'limber.profile': profile(5), 'limber.flex': '[]', 'limber.settings': '{"lang":"sl"}' });
  S.replaceProgress({ 'limber.profile': profile(9) });
  assert.equal(JSON.parse(mem.get('limber.profile')).xp, 9);
  assert.ok(!mem.has('limber.flex'), 'stale progress key removed');
  assert.equal(mem.get('limber.settings'), '{"lang":"sl"}');
});
await test('a restore that fails half way leaves the old progress untouched', () => {
  reset({ 'limber.profile': profile(5), 'limber.history': '["old"]' });
  let writes = 0;
  const set = localStorage.setItem;
  localStorage.setItem = (k, v) => { if (++writes === 2) throw new Error('full'); set(k, v); };
  try {
    assert.throws(() => S.replaceProgress({ 'limber.history': '[{"day":"2026-12-26","secs":30}]', 'limber.profile': profile(9), 'limber.flex': '[]' }), /full/);
  } finally { localStorage.setItem = set; }
  assert.equal(JSON.parse(mem.get('limber.profile')).xp, 5);
  assert.equal(mem.get('limber.history'), '["old"]');
  assert.ok(!mem.has('limber.flex'));
});

function withFullStorage(run) {
  const size = () => [...mem.values()].reduce((sum, v) => sum + v.length, 0);
  const limit = size(), set = localStorage.setItem;
  const rejected = [];
  localStorage.setItem = (k, v) => {
    if (size() - (mem.get(k)?.length || 0) + v.length > limit) {
      rejected.push(k);
      throw new Error('full');
    }
    set(k, v);
  };
  try { run(); } finally { localStorage.setItem = set; }
  return rejected;
}

await test('profile rescue cannot consume space needed to roll back a shorter history', async () => {
  const { loadProfile } = await import(new URL('rewards.js', root));
  const old = {
    'limber.history': JSON.stringify([{ day: '2026-01-02', secs: 3, id: 'x'.repeat(100) }]),
    'limber.profile': '{"xp":1,"buddy":3}',
  };
  reset(old);
  const next = [{ day: '2026-01-03', secs: 1, ratio: 1, chestTier: 0 }];
  let recovered;
  withFullStorage(() => {
    recovered = loadProfile([]);
    recovered.fibs.push({ k: 'octi@1', at: 1 });
    assert.equal(S.saveSession(next, recovered), false);
    assert.deepEqual(S.snapshotProgress(), old);
  });
  assert.equal(S.saveSession(next, recovered), true);
  assert.equal(mem.get('fibbies.rescue.limber.profile'), old['limber.profile']);
  assert.deepEqual(S.readJSON('limber.history'), next);
});

await test('restore under a persistent quota rolls back all keys including a shrunken profile', () => {
  const old = {
    'limber.profile': JSON.stringify({ xp: 456, fibs: Array(10).fill({ k: 'octi@1', at: 1 }) }),
    'limber.history': '[]', 'limber.flex': '[]',
  };
  reset(old);
  const rejected = withFullStorage(() => {
    assert.throws(() => S.replaceProgress({
      'limber.profile': '{"xp":1}',
      'limber.history': JSON.stringify(Array(6).fill({ day: '2026-12-26', secs: 45 })),
      'limber.flex': JSON.stringify(Array(2).fill({ day: '2026-12-26', r: { toe: 1, quad: 2, squat: 3, shoulder: 4 } })),
    }), /full/);
  });
  assert.deepEqual(rejected, ['limber.flex']);
  assert.deepEqual(S.snapshotProgress(), old);
});

await test('a smaller backup can reuse space from absent keys, and failed restores put those keys back', () => {
  const old = {
    'limber.history': JSON.stringify(Array(10).fill({day: '2026-01-02', secs: 45})),
    'limber.profile': '{"xp":5}',
  };
  const data = { 'limber.profile': JSON.stringify({xp: 456, fibs: Array(8).fill({k: 'octi@1', at: 1})}) };
  reset(old);
  withFullStorage(() => {
    const tooBig = { ...data, 'limber.favorites': JSON.stringify(Array(25).fill('top5-before')) };
    assert.throws(() => S.replaceProgress(tooBig), /full/);
    assert.deepEqual(S.snapshotProgress(), old);
    assert.ok(S.replaceProgress(data));
    assert.deepEqual(S.snapshotProgress(), data);
  });
});

await test('the legacy copy bound applies to mixed families, even Originals', () => {
  const fibbies = { hippy: {count: 60000}, zenny: {count: 39999}, g_8: {count: 1} };
  assert.ok(S.profileSchema.valid({xp: 0, fibbies}));
  fibbies.zenny.count++;
  assert.equal(S.profileSchema.valid({xp: 0, fibbies}), false);
});

await test('all three workout lengths increase work and preserve the length of each break', async () => {
  const { ROUTINES, routineLengths, buildTimeline } = await import(new URL('data.js', root));
  const intervals = {
    'hiit-starter': [40, 30, 4, [3, 4, 5]],
    'hiit-classic': [45, 15, 5, [3, 4, 5]],
    'hiit-tabata': [20, 10, 8, [4, 5, 6]],
  };
  for (const r of ROUTINES) {
    const choices = routineLengths(r);
    assert.deepEqual(choices.map(c => c.scale), [1, 1.25, 'flex'], r.id);
    const standard = buildTimeline(r).steps;
    for (const [i, { scale, seconds }] of choices.entries()) {
      const { steps, total } = buildTimeline(r, scale);
      assert.equal(seconds, total, r.id);
      if (i) assert.ok(seconds > choices[i - 1].seconds, r.id);
      if (!r.hiit) {
        const expected = standard.map(step => step.kind === 'hold'
          ? Math.round(step.secs * [1, 1.25, 1.5][i]) : step.secs);
        assert.deepEqual(steps.map(step => step.secs), expected, r.id);
        continue;
      }
      const [work, rest, moves, counts] = intervals[r.id];
      const firstRest = steps.findIndex(step => step.breather);
      const lastRest = steps.findLastIndex(step => step.breather);
      const timings = list => list.map(s => s.secs);
      assert.deepEqual(timings(steps.slice(0, firstRest - 1)), timings(standard.slice(0, standard.findIndex(s => s.breather) - 1)));
      assert.deepEqual(timings(steps.slice(lastRest + 1)), timings(standard.slice(standard.findLastIndex(s => s.breather) + 1)));
      const expected = Array.from({ length: counts[i] * moves }, (_, j) =>
        [work, (j + 1) % moves === 0 ? 60 : rest]).flat();
      assert.deepEqual(timings(steps.slice(firstRest - 1, lastRest + 1)), expected, r.id);
    }
  }
});
await test('remaining time covers every hold, side switch and rest at each duration', async () => {
  const { ROUTINES, routineSeconds, buildTimeline } = await import(new URL('data.js', root));
  for (const r of ROUTINES) for (const scale of [1, 1.25, 'flex']) {
    const { steps } = buildTimeline(r, scale);
    let left = steps.reduce((sum, step) => sum + step.secs, 0);
    assert.equal(routineSeconds(r, scale), left, r.id);
    for (const step of steps) {
      left -= step.secs;
      assert.equal(step.after, left, r.id);
    }
  }
});
await test('skaters alternate landings with both feet airborne in between', async () => {
  const { Figure } = await import(new URL('figure.js', root));
  const { STRETCHES } = await import(new URL('data.js', root));
  globalThis.document = { createElementNS: () => ({
    dataset: {}, appendChild() {}, setAttribute(k, v) { this[k] = v; },
  }) };
  try {
    const f = new Figure(STRETCHES.skaters);
    const grounded = (phase) => {
      f.animate(phase * f.stretch.period);
      // Each leg path runs through hip, knee, ankle and toe.
      return [f.legN, f.legF].map(leg => Number(leg.d.split('L')[2].split(' ')[1]) >= 176);
    };
    assert.deepEqual([0, .25, .5, .75, 1].map(grounded),
      [[true, false], [false, false], [false, true], [false, false], [true, false]]);
  } finally { delete globalThis.document; }
});

await test('level celebrations use the highest milestone crossed', async () => {
  const { milestone } = await import(new URL('rewards.js', root));
  for (const [a, b, expected] of [[1,2,0],[4,5,1],[9,10,2],[14,15,1],[18,21,2],[21,21,0]]) {
    assert.equal(milestone(a, b), expected);
  }
});

await test('regularity counts active days once and never stacks with a daily streak', async () => {
  const { regularDays, computeReward } = await import(new URL('rewards.js', root));
  const history = ['01','03','03','05'].map(n => ({ day: '2026-03-' + n, ratio: 1 }));
  history.push({ day: '2026-03-04', ratio: .3 });
  assert.equal(regularDays(history, '2026-03-05'), 3);
  assert.equal(regularDays(history, '2026-03-08'), 0);
  const daily = Array.from({length: 28}, (_, i) => ({day: '2026-03-' + String(i+1).padStart(2,'0')}));
  assert.equal(regularDays(daily, '2026-03-28'), 20);
  const reward = (streak, regular) => computeReward({ routine: { cat: 'quick' }, holdSecs: 120, ratio: 1,
    skips: 0, priorToday: new Set(), streak, regular, profile: JSON.parse(profile(0)) }, () => .9);
  assert.equal(reward(1, 3).total, reward(3).total);
  assert.equal(reward(4, 3).total, reward(4).total);
  assert.equal(reward(3, 20).total, reward(20).total);
});

// ---- chests come with today's bonus ----
{
  const { applyReward, computeReward, dailyHabitat, loadProfile, saveProfile, todaysCats, todaysChests,
    bankChest, peekBankedChest, openBankedChest } = await import(new URL('rewards.js', root));
  await test('legacy chests: replay old daily rewards without granting extra chests for repeats', () => {
    const row = (cat, secs = 300, ratio = 1, day = 'today') => ({ day, cat, secs, ratio });
    const rows = [row('before', 1200, 1, 'yesterday'), row('before', 20, .1),
      row('after', 1081), row('after', 1080), row('before'), row('quick')];
    assert.deepEqual(todaysChests(rows, 'today'), [0, 1, 0, 1]);
    rows.push(row('strength'), row('evening'), row('evening', 1081), row('quick', 1400));
    assert.deepEqual(todaysChests(rows, 'today'), [0, 1, 1, 4]);
    assert.deepEqual(todaysChests([row('before', 1081, .4), row('before')], 'today'), [1, 0, 0, 1]);
    // A little over 18 minutes rounds down in history, but the earned chest is explicit.
    const rounded = { ...row('before', 1080, .4), chestTier: 3 };
    assert.deepEqual(todaysChests([rounded, row('before')], 'today'), [1, 0, 0, 1]);
    // Mindfulness must not create an extra inferred chest or shift the old four tiers.
    const legacy = ['breath', 'before', 'strength', 'after', 'evening'].map(cat => row(cat));
    assert.deepEqual(todaysChests(legacy, 'today'), [1, 1, 1, 1]);
  });
  await test('history-only restore preserves old awards and never promotes an incomplete long attempt', async () => {
    const { counts, dailyBonus, regularDays } = await import(new URL('rewards.js', root));
    const day = '2026-12-29';
    const old = { day: '2026-12-28', cat: 'before', secs: 150, ratio: .5 };
    const skipped = { day, cat: 'strength', secs: 1140, ratio: .99, completed: false };
    // No recorded tiers yet. A later incomplete day must not replace the old trail.
    reset({});
    assert.deepEqual(loadProfile([old, skipped]).chestTrail, [0]);
    assert.deepEqual(todaysChests([skipped], day), [0, 0, 0, 0]);
    const history = [
      old, skipped,
      { day, cat: 'before', secs: 1080, ratio: .4, chestTier: 3 }, // old duration upgrade, no streak
      { day, cat: 'after', secs: 100, ratio: .45, completed: true, chestTier: 2 },
    ];
    reset({ 'limber.history': JSON.stringify(history) });
    const backup = S.readBackupCode(S.makeBackupCode());
    reset({});
    S.replaceProgress(backup.data);
    const rows = S.readJSON('limber.history', [], S.historySchema);
    assert.deepEqual(rows, history);
    assert.deepEqual(rows.map(counts), [true, false, false, true]);
    assert.deepEqual(todaysChests(rows, day), [0, 0, 1, 1]);
    assert.deepEqual(todaysCats(rows, day), new Set(['after']));
    assert.equal(dailyBonus(todaysCats(rows, day)), 1.25);
    assert.deepEqual(loadProfile(rows).chestTrail, [0, 3, 2]);
    const nextDay = '2026-12-30';
    assert.equal(regularDays([...rows, { ...skipped, day: nextDay }], nextDay), 0);
    assert.equal(regularDays([...rows, { ...rows.at(-1), day: nextDay }], nextDay), 3);
    for (const bad of [{ ...skipped, completed: 'false' }, { ...skipped, chestTier: 3 },
      { ...skipped, completed: true }, { ...rows.at(-1), completed: null }]) {
      assert.throws(() => S.replaceProgress({ 'limber.history': JSON.stringify([bad]) }), /Invalid progress/);
    }
    assert.deepEqual(S.snapshotProgress(), backup.data);
  });
  const prof = () => ({ xp: 0, fibers: 0, chests: 5, fibs: [], dex: {}, chestTrail: [] });
  const run = (cat, prior, profile = prof(), roll = .99, secs = 300) => computeReward({
    routine: { cat }, holdSecs: 300, ratio: 1, secs, skips: 0, scale: 1, priorToday: new Set(prior),
    firstToday: !prior.length, streak: 1, profile,
  }, () => roll);
  await test('Mindfulness is a single daily group and the full five-group payout survives restore', async () => {
    const { dailyBonus } = await import(new URL('rewards.js', root));
    const day = '2027-01-02';
    const log = [{ day, id: 'box', cat: 'breath', completed: false, secs: 32 }];
    const bonus = () => dailyBonus(todaysCats(log, day));
    assert.equal(bonus(), 1);
    for (const id of ['slow', 'hum', 'shake']) {
      log.push({ day, id, cat: 'breath', completed: true, secs: 300, chestTier: 0 });
      assert.equal(bonus(), 1.25);
    }
    for (const cat of ['before', 'strength', 'after', 'evening']) {
      log.push({ day, cat, completed: true, secs: 300, chestTier: 1 });
    }
    assert.equal(bonus(), 2.25);
    assert.equal(dailyBonus(todaysCats(log, '2027-01-03')), 1);
    const p = prof();
    const reward = run('breath', [...todaysCats(log, day)], p);
    const chest = bankChest(p, reward, 'reef');
    assert.equal(chest.bonuses.daily, 2.25);
    assert.equal(reward.total, Math.round(Math.round(reward.base * 2.25) * 1.25));
    reset({ 'limber.profile': JSON.stringify(p) });
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    const restored = loadProfile([]);
    assert.equal(openBankedChest(restored, chest.id).total, reward.total);
    assert.equal(restored.xp, reward.total);
  });
  await test('evolutions: one practice wakes all families, opening a saved chest never does', async () => {
    const { awakeCount, countOf, groups, mergeFibbies } = await import(new URL('fibbies.js', root));
    const keys = ['hippy@1', 'hippy@1', 'hippy@2', 'hippy@3', 'zenny@1', 'zenny@1'];
    reset({ 'limber.profile': JSON.stringify({ ...prof(), fibs: keys.map(k => ({ k })) }) });
    const p = loadProfile([]);
    assert.deepEqual(mergeFibbies(p, 'hippy@1'), { key: 'hippy@2', isNew: false });
    assert.equal(countOf(p, 'hippy@2'), 2);
    assert.equal(awakeCount(p, 'hippy@2'), 1);
    assert.equal(groups(p).find(g => g.key === 'hippy@2').canMerge, false);
    assert.equal(mergeFibbies(p, 'hippy@2'), null);
    assert.ok(mergeFibbies(p, 'zenny@1'));
    assert.ok(saveProfile(p));
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    const restored = loadProfile([]);
    assert.deepEqual(restored, p);
    applyReward(restored, { total: 0, chest: false });
    const reward = run('breath', [], restored);
    assert.equal(mergeFibbies(restored, 'hippy@2'), null);
    assert.equal(awakeCount(restored, 'zenny@2'), 0);

    const saved = bankChest(restored, reward, 'reef');
    assert.equal(awakeCount(restored, 'zenny@2'), 1);
    assert.equal(groups(restored).find(g => g.key === 'hippy@2').canMerge, true);
    assert.ok(mergeFibbies(restored, 'hippy@2'));
    assert.equal(mergeFibbies(restored, 'hippy@3'), null);
    assert.ok(openBankedChest(restored, saved.id));
    assert.equal(mergeFibbies(restored, 'hippy@3'), null);
    applyReward(restored, run('strength', [], restored));
    assert.deepEqual(mergeFibbies(restored, 'hippy@3'), { key: 'hippy@4', isNew: true });
    assert.equal(awakeCount(restored, 'hippy@4'), 0);
    applyReward(restored, run('after', [], restored));
    assert.equal(awakeCount(restored, 'hippy@4'), 1);
    assert.equal(groups(restored).find(g => g.key === 'hippy@4').canMerge, false);
  });
  await test('evolutions: a resting copy survives a merge of two awake copies of its form', async () => {
    const { awakeCount, mergeFibbies } = await import(new URL('fibbies.js', root));
    const p = prof();
    const resting = { k: 'g_8@2', sleeping: true };
    p.fibs.push(resting, { k: 'g_8@2' }, { k: 'g_8@2' });
    assert.equal(awakeCount(p, 'g_8@2'), 2);
    assert.ok(mergeFibbies(p, 'g_8@2'));
    assert.equal(p.fibs[0], resting);
    assert.deepEqual(p.fibs.map(f => [f.k, f.sleeping]), [['g_8@2', true], ['g_8@3', true]]);
  });
  await test('album: two awake copies take priority over a sleeping third copy', async () => {
    const { albumHTML, formsHTML } = await import(new URL('friends-ui.js', root));
    const { t } = await import(new URL('i18n.js', root));
    const p = prof();
    p.fibs.push({ k:'hippy@2' }, { k:'hippy@2' }, { k:'hippy@2', sleeping:true });
    for (const filter of ['original','all','pairs']) {
      const tiles = albumHTML(p, filter, 'glade').results;
      assert.ok(tiles.includes('data-fib="hippy@2"'));
      assert.ok(!tiles.includes(t('friendSleeping')));
      if (filter === 'original') assert.match(tiles, /×2</);
    }
    assert.ok(!formsHTML(p, 'hippy', 2).includes(t('friendSleeping')));
    p.fibs.shift();
    assert.ok(albumHTML(p, 'original', 'glade').results.includes(t('friendSleeping')));
    assert.doesNotMatch(albumHTML(p, 'pairs', 'glade').results, /data-fib=/);
  });
  await test('album: a fresh catch gets the highlight while its evolved form sleeps', async () => {
    const { albumHTML } = await import(new URL('friends-ui.js', root));
    const p = { ...prof(), catches: [{ k: 'hippy@1', at: 5 }] };
    p.fibs.push({ k:'hippy@2', sleeping:true }, { k:'hippy@2' }, { k:'hippy@1' });
    assert.match(albumHTML(p, 'all', 'glade', 'hippy').results, /data-fib="hippy@1"/);
    assert.match(albumHTML(p, 'all', 'glade').results, /data-fib="hippy@2"/);
    assert.doesNotMatch(albumHTML(p, 'pairs', 'glade').results, /data-fib=/);
    p.fibs.push({ k:'hippy@1' });
    assert.match(albumHTML(p, 'pairs', 'glade').results, /data-fib="hippy@1"/);
  });
  await test('evolutions: reject invalid sleep in backups and rescue owned copies on device', () => {
    const p = { ...prof(), fibs: [{ k: 'hippy@1', sleeping: true }, { k: 'hippy@2', sleeping: 'no' }] };
    reset({ 'limber.profile': JSON.stringify(p) });
    assert.throws(() => S.makeBackupCode(), /Invalid progress/);
    assert.deepEqual(loadProfile([]).fibs, [{ k: 'hippy@1' }, { k: 'hippy@2' }]);
  });
  await test('rewards: Max earns for extra time with no extra multiplier, even from an older caller', () => {
    const earn = (seconds, scale) => computeReward({ holdSecs: seconds, secs: seconds, ratio: 1, skips: 0,
      scale, priorToday: new Set(), profile: prof() }, () => .5);
    assert.deepEqual(earn(300, 'flex'), earn(300, 1));
    const max = earn(900, 'flex');
    assert.equal(max.total, 3 * earn(300, 1).total);
    assert.equal(max.xpAfter - max.xpBefore, max.total);
    assert.equal(max.tier, 0);
    assert.equal(earn(360, 'flex').total, 1.5 * earn(240, 1).total);
  });
  await test('saved chests: a legacy Max roll keeps its original total through backup and opening', () => {
    const p = prof();
    const chest = bankChest(p, run('breath', [], p), 'reef');
    // A completed 15-minute practice credited before the Max bonus was retired.
    chest.base = 1203300;
    chest.bonuses = { firstToday: false, streak: 1, regular: 0, daily: 1, flex: true, perfect: true, lucky: false };
    p.xp = p.fibers = 2256188;
    reset({ 'limber.profile': JSON.stringify(p) });
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    const restored = loadProfile([]);
    const opened = openBankedChest(restored, chest.id);
    assert.deepEqual(opened.steps, [1203300, 1804950, 2256188]);
    assert.deepEqual([restored.xp, restored.fibers], [p.xp, p.fibers]);
    assert.equal(openBankedChest(restored, chest.id), null);
  });
  await test('saved chests: XP and trail now, catch once after restore in the current language', async () => {
    const { getLang, setLang } = await import(new URL('i18n.js', root));
    const lang = getLang();
    reset({ 'limber.profile': profile(100) });
    const p = loadProfile([]);
    assert.deepEqual(p.pendingChests, []);
    const r = run('mindful', [], p, .01);
    const chest = bankChest(p, r, 'reef');
    assert.deepEqual([p.xp, p.fibers, p.chests, p.chestTrail], [100 + r.total, 100 + r.total, 2, [0]]);
    assert.deepEqual([p.fibs, p.dex, p.catches, p.buddy], [[], {}, undefined, null]);
    assert.equal(chest.earnedNumber, 2);
    assert.ok(saveProfile(p));
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    const restored = loadProfile([]);
    assert.deepEqual(restored.pendingChests, [chest]);
    const before = JSON.stringify(restored);
    try {
      setLang(lang === 'en' ? 'sl' : 'en');
      const peek = peekBankedChest(restored, chest.id);
      assert.equal(JSON.stringify(restored), before);
      assert.equal(peek.fibbie.key, r.fibbie.key);
      assert.equal(peek.habitat, 'reef');
      assert.deepEqual(peek.steps, r.steps);
      assert.notEqual(peek.mults[0].label, r.mults[0].label);
      assert.deepEqual(openBankedChest(restored, chest.id), peek);
    } finally { setLang(lang); }
    assert.equal(openBankedChest(restored, chest.id), null);
    assert.equal(peekBankedChest(restored, chest.id), null);
    assert.deepEqual([restored.fibs.length, restored.catches.length, restored.buddy], [1, 1, r.fibbie.key]);
    assert.deepEqual([restored.xp, restored.fibers, restored.chests, restored.chestTrail], [p.xp, p.fibers, 2, [0]]);
    full = true;
    try { assert.equal(saveProfile(restored), false); } finally { full = false; }
    const retry = loadProfile([]);
    assert.equal(openBankedChest(retry, chest.id).fibbie.key, r.fibbie.key);
    assert.ok(saveProfile(retry));
    assert.equal(openBankedChest(loadProfile([]), chest.id), null);
  });
  await test('saved chests: outstanding Originals inform new drops while openings use current copy counts', () => {
    const p = { ...prof(), chestTrail: [0, 1] };
    const earn = (roll = () => 0) => computeReward({ holdSecs: 120, ratio: 1, skips: 0, priorToday: new Set(),
      profile: p, habitat: 'reef' }, roll);
    const first = bankChest(p, earn(), 'reef');
    const second = bankChest(p, earn(), 'reef');
    assert.notEqual(first.id, second.id);
    assert.notEqual(first.sp, second.sp);
    assert.deepEqual([p.fibs, p.dex, p.chestTrail], [[], {}, []]);
    const rolls = [.9, .1, 0, .9]; // Ordinary workout pairs with the first saved Original.
    const regular = earn(() => rolls.shift());
    assert.equal(regular.ranAway, false);
    assert.equal(regular.fibbie.sp, first.sp);
    applyReward(p, regular);
    const xp = p.xp;
    assert.equal(openBankedChest(p, second.id).isNew, true);
    assert.deepEqual(p.pendingChests, [first]);
    const opened = openBankedChest(p, first.id);
    assert.deepEqual([opened.isNew, opened.copies, p.fibs.length, p.xp, p.chestTrail], [false, 2, 3, xp, [0]]);
  });
  await test('saved chests: a sealed escape and its eventual return each reserve the visitor once', () => {
    const p = prof();
    const escape = bankChest(p, run('mindful', [], p, .1), 'glade');
    assert.equal(escape.ranAway, true);
    assert.equal(p.escaped, undefined);
    const next = run('before', [], p, .1);
    assert.deepEqual([next.ranAway, next.returning], [false, false]);
    applyReward(p, next);
    openBankedChest(p, escape.id);
    assert.equal(p.escaped, escape.sp);
    const reunion = bankChest(p, run('mindful', [], p, .1), 'glade');
    assert.equal(reunion.returning, true);
    assert.equal(run('before', [], p, .1).returning, false);
    assert.equal(openBankedChest(p, reunion.id).fibbie.sp, escape.sp);
    assert.deepEqual([p.escaped, p.fibs.length], [null, 2]);
  });
  await test('saved chests: reject malformed backups and rescue valid entries on device', () => {
    const p = prof();
    const first = bankChest(p, run('mindful', [], p), 'reef');
    const next = bankChest(p, run('mindful', [], p), 'reef');
    p.pendingChests.push(first, { ...next, id: 'bad', sp: 'unknown' }, { ...next, id: 'bad2', bonuses: null });
    reset({ 'limber.profile': JSON.stringify(p) });
    assert.throws(() => S.makeBackupCode());
    const repaired = loadProfile([]);
    assert.deepEqual(repaired.pendingChests, [first, next]);
    assert.equal(repaired.xp, p.xp);
  });
  await test('chests: the trail wraps every four chests independently of daily bonuses', () => {
    const p = prof();
    for (const [cat, prior, tier, daily] of [
      ['before', [], 0, 1], ['after', ['before'], 1, 1.25], ['before', [], 2, 1],
      ['before', [], 3, 1], ['after', ['before'], 0, 1.25],
    ]) {
      const rw = run(cat, prior, p);
      assert.deepEqual([rw.chest, rw.tier, rw.daily], [true, tier, daily]);
      applyReward(p, rw);
      assert.equal(p.chestTrail.length, (tier + 1) % 4);
    }
    applyReward(p, run('after', ['before', 'after'], p));
    assert.deepEqual(p.chestTrail, [0, 1]);
    applyReward(p, run('after', ['before', 'after'], p, .99, 1081));
    assert.deepEqual(p.chestTrail, [0, 1, 3]);
    assert.equal(p.chests, 12);
    assert.deepEqual(todaysChests([{ day: 'd', cat: 'before', chestTier: 2 },
      { day: 'd', cat: 'before', chestTier: 3 }, { day: 'd', cat: 'before' }], 'd'), [0, 0, 1, 1]);
  });
  await test('chests: escaped friends survive restore, return on a repeat and enter the album once', () => {
    const p = prof();
    const first = run('before', [], p, .1);
    assert.equal(first.ranAway, true);
    applyReward(p, first);
    assert.deepEqual(p.fibs, []);
    assert.equal(p.escaped, first.fibbie.sp);
    reset({ 'limber.profile': JSON.stringify(p) });
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    const saved = loadProfile([]);
    const next = run('before', ['before'], saved, 0);
    assert.equal(next.fibbie.key, first.fibbie.key);
    assert.deepEqual([next.ranAway, next.returning, next.tier], [false, true, 1]);
    applyReward(saved, next);
    assert.equal(saved.escaped, null);
    assert.equal(saved.catches.length, 1);
    assert.equal(saved.fibs.length, 1);
    const third = run('before', ['before'], saved);
    assert.deepEqual([third.chest, third.returning, third.tier], [true, false, 2]);
  });
  await test('guaranteed Originals survive upgrades, all base forms and a waiting wild visitor', async () => {
    const { FIBBIES, addFibbie } = await import(new URL('fibbies.js', root));
    const p = { ...prof(), escaped: 'w_8', chestTrail: [0, 1] };
    for (const f of FIBBIES) addFibbie(p, f.id + '@1');
    addFibbie(p, 'g_8@1');
    const award = (profile, secs, roll) => computeReward({ holdSecs: secs, secs, ratio: 1, skips: 0,
      priorToday: new Set(), profile, habitat: 'reef' }, () => roll);
    for (const [tier, secs, roll] of [[2, 60, 0], [3, 60, .99], [3, 1081, .9]]) {
      const reward = award(p, secs, roll);
      assert.deepEqual([reward.tier, reward.fibbie.classic, reward.fibbie.habitat, reward.ranAway, reward.returning],
        [tier, true, 'reef', false, false]);
      applyReward(p, reward);
      assert.equal(p.escaped, 'w_8');
      assert.equal(p.catches[0].k, reward.fibbie.key);
    }
    reset({ 'limber.profile': JSON.stringify(p) });
    const restored = JSON.parse(S.readBackupCode(S.makeBackupCode()).data['limber.profile']);
    const next = award(restored, 60, 0);
    assert.deepEqual([next.tier, next.returning, next.fibbie.sp, next.ranAway], [1, true, 'w_8', false]);
    applyReward(restored, next);
    assert.equal(restored.escaped, null);
    assert.equal(restored.fibs.filter(f => f.k === 'w_8@1').length, 1);
  });
  await test('epic and legendary chests switch to wild only after the last local evolution', async () => {
    const { FIBBIES, MAX_STAGE, addFibbie, keyOf, mergeFibbies, rng } = await import(new URL('fibbies.js', root));
    const { habitats } = await import(new URL('rewards.js', root));
    const rand = rng(42);
    for (const habitat of habitats) {
      const p = prof();
      const locals = FIBBIES.filter(f => f.habitat === habitat);
      const last = locals.at(-1).id;
      for (const { id } of locals) {
        for (let stage = 1; stage <= MAX_STAGE; stage++) {
          if (id !== last || stage !== MAX_STAGE) p.dex[keyOf(id, stage)] = 1;
        }
        addFibbie(p, keyOf(id, 1));
      }
      const draw = (profile, zone = habitat, secs = 60) => computeReward({
        holdSecs: secs, secs, ratio: 1, skips: 0, priorToday: new Set(), profile, habitat: zone,
      }, rand);
      p.chestTrail = [0, 1];
      assert.equal(draw(p).fibbie.sp, last);
      assert.equal(draw(p, habitat, 1081).fibbie.sp, last);
      const pair = keyOf(last, MAX_STAGE - 1);
      addFibbie(p, pair);
      addFibbie(p, pair);
      mergeFibbies(p, pair);
      assert.ok(!p.fibs.some(f => f.k === pair));
      assert.equal(draw(p, habitats.find(id => id !== habitat)).fibbie.classic, true);
      assert.equal(draw(p).fibbie.classic, false);
      addFibbie(p, 'w_8@1');
      for (let stage = 1; stage <= MAX_STAGE; stage++) addFibbie(p, keyOf('w_7', stage));
      for (const [trail, secs, tier] of [[[0,1], 60, 2], [[0,1,2], 60, 3], [[], 1081, 3]]) {
        p.chestTrail = trail;
        for (let i = 0; i < 30; i++) {
          const r = draw(p, habitat, secs);
          assert.deepEqual([r.tier, r.fibbie.classic, r.ranAway], [tier, false, false]);
          assert.notEqual(r.fibbie.sp, 'w_7');
          if (tier === 3) assert.ok(r.fibbie.rarity >= 2);
        }
      }
      p.chestTrail = [0, 1];
      p.escaped = 'w_8';
      const visitor = draw(p);
      assert.ok(visitor.returning && visitor.fibbie.sp === 'w_8');
      applyReward(p, visitor);
      assert.equal(p.escaped, null);
      p.escaped = last;
      const legendary = draw(p);
      assert.ok(!legendary.returning && !legendary.fibbie.classic);
      applyReward(p, legendary);
      assert.equal(p.escaped, last);
      assert.equal(draw(p).fibbie.sp, last);
    }
  });
  await test('chests: old history carries its last active day across midnight and rejects corrupt backup fields', () => {
    const old = [{ day: '2026-12-23', cat: 'after', secs: 1100 }, { day: '2026-12-23', cat: 'before', secs: 100 },
      { day: '2026-12-24', cat: 'after', secs: 5, ratio: .1 }];
    reset({ 'limber.profile': profile(77) });
    assert.deepEqual(loadProfile(old).chestTrail, [3, 1]);
    assert.equal(run('after', [], loadProfile(old)).tier, 2);
    for (const invalid of [{ chestTrail: [0, 1, 2, 3] }, { chestTrail: [4] }, { escaped: {} }, { escaped: 'fake' }]) {
      const raw = { 'limber.profile': JSON.stringify({ xp: 77, ...invalid }) };
      reset(raw);
      assert.throws(() => S.replaceProgress(raw), /Invalid progress/);
      const restored = loadProfile(old);
      assert.deepEqual([restored.xp, restored.chestTrail, restored.escaped], [77, [3, 1], undefined]);
    }
    assert.throws(() => S.replaceProgress({ 'limber.history': JSON.stringify([{ ...old[0], chestTier: 7 }]) }), /Invalid progress/);
  });
  await test('habitats: all originals and their repeats stay local, wild visitors can come from elsewhere', async () => {
    const { FIBBIES, speciesOf, dropFibbie, rng, addFibbie } = await import(new URL('fibbies.js', root));
    const cycle = Array.from({ length: 8 }, (_, i) => dailyHabitat('2026-12-' + (24 + i)));
    assert.equal(new Set(cycle).size, 8);
    assert.equal(dailyHabitat('2027-01-01'), cycle[0]);
    assert.equal(FIBBIES.length, 56);
    assert.equal(new Set(FIBBIES.map(f => f.id)).size, FIBBIES.length);
    const complete = prof(), rand = rng(27);
    for (const f of FIBBIES) addFibbie(complete, f.id + '@1');
    for (const habitat of cycle) {
      const locals = FIBBIES.filter(f => f.habitat === habitat);
      assert.equal(locals.length, 7, habitat);
      assert.deepEqual(new Set(locals.map(f => f.rarity)), new Set([0, 1, 2, 3]));
      for (const profile of [prof(), complete]) {
        const seen = new Set();
        let visitors = 0;
        for (let i = 0; i < 2000; i++) {
          const tier = i % 4;
          const f = speciesOf(dropFibbie(tier, profile, rand, habitat));
          if (f.classic) {
            assert.equal(f.habitat, habitat, f.sp);
            assert.ok(f.rarity <= (profile === complete && tier < 2 ? 1 : tier + 1));
            seen.add(f.sp);
          } else {
            assert.ok(tier < 2, f.sp);
            if (f.habitat !== habitat) visitors++;
            assert.ok(f.rarity <= tier + 1 && (tier !== 3 || f.rarity > 0));
          }
        }
        assert.deepEqual(seen, new Set(locals.map(f => f.id)));
        assert.ok(visitors > 0, habitat);
      }
    }
  });

  await test('legendary prioritizes discoveries, then pairs, then remaining forms even with many wilds', async () => {
    const { FIBBIES, addFibbie, dropFibbie, rng, mergeFibbies } = await import(new URL('fibbies.js', root));
    const p = prof(), rand = rng(58);
    for (let i = 1; i <= 200; i++) addFibbie(p, 'w_' + i.toString(36) + '@1');
    const [missing, pair, evolved, ...done] = FIBBIES.filter(f => f.habitat === 'moon').map(f => f.id);
    for (const id of done) for (let n = 1; n <= 4; n++) addFibbie(p, id + '@' + n);
    addFibbie(p, pair + '@1');
    addFibbie(p, evolved + '@1');
    addFibbie(p, evolved + '@1');
    mergeFibbies(p, evolved + '@1');
    const draw = tier => dropFibbie(tier, p, rand, 'moon');
    for (let i = 0; i < 50; i++) assert.equal(draw(3), missing);
    for (let n = 1; n <= 4; n++) addFibbie(p, missing + '@' + n);
    for (let i = 0; i < 50; i++) assert.equal(draw(3), pair);
    const epic = Array.from({ length: 500 }, () => draw(2));
    assert.deepEqual(new Set(epic), new Set([pair, evolved]));
    assert.ok(epic.filter(sp => sp === pair).length > 290);
    for (let n = 2; n <= 4; n++) addFibbie(p, pair + '@' + n);
    assert.equal(draw(3), evolved);
    p.escaped = pair;
    assert.equal(draw(2), evolved);
    assert.equal(draw(3), evolved);
  });

  await test('completed habitats favor wild pairs and only give epic or legendary wilds in legendary chests', async () => {
    const { FIBBIES, addFibbie, dropFibbie, rng, speciesOf } = await import(new URL('fibbies.js', root));
    const p = prof(), rand = rng(37);
    for (const f of FIBBIES.filter(f => f.habitat === 'reef')) {
      for (let n = 1; n <= 4; n++) p.dex[f.id + '@' + n] = 1;
    }
    addFibbie(p, 'w_8@1');
    addFibbie(p, 'w_3@1');
    addFibbie(p, 'w_3@1');
    const draws = Array.from({ length: 500 }, () => dropFibbie(2, p, rand, 'reef'));
    assert.ok(draws.filter(sp => sp === 'w_8').length > 350);
    p.escaped = 'w_8';
    assert.equal(dropFibbie(3, p, () => 0, 'reef'), 'w_3');
    for (let n = 2; n <= 4; n++) p.dex['w_3@' + n] = 1;
    for (let n = 1; n <= 4; n++) p.dex['g3@' + n] = 1;
    addFibbie(p, 'g3@4');
    const rolls = [0.6, 0.5, 3 / 4294967296];
    assert.notEqual(dropFibbie(3, p, () => rolls.shift(), 'reef'), 'g_3');
    addFibbie(p, 'g_3@1');
    assert.notEqual(dropFibbie(3, p, () => 0, 'reef'), 'g_3');
    for (const roll of [0, .1, .9, .999]) {
      const id = dropFibbie(3, p, () => roll, 'reef');
      assert.ok(speciesOf(id).rarity >= 2 && !p.dex[id + '@1']);
    }
  });

  await test('a returning friend crosses habitats exactly once, including after a backup', () => {
    const p = { ...prof(), escaped: 'jurcek', lastRanAway: true };
    reset({ 'limber.profile': JSON.stringify(p) });
    const data = S.readBackupCode(S.makeBackupCode()).data;
    const restored = JSON.parse(data['limber.profile']);
    const run = () => computeReward({ holdSecs: 120, ratio: 1, skips: 0, scale: 1, priorToday: new Set(),
      firstToday: false, streak: 1, profile: restored, habitat: 'reef' }, () => 0.1);
    const first = run();
    assert.ok(first.returning && !first.ranAway);
    assert.equal(first.fibbie.sp, 'jurcek');
    applyReward(restored, first);
    assert.equal(restored.escaped, null);
    assert.equal(run().fibbie.habitat, 'reef');
  });

  await test('habitats: all eight macro and workout scenes have self-contained gradients offline', async () => {
    const { macro } = await import(new URL('garden.js', root));
    const skies = new Set();
    for (let i = 0; i < 8; i++) {
      const habitat = dailyHabitat('2026-12-' + (24 + i));
      const home = macro(habitat, 'home');
      const player = macro(habitat, 'stage', true);
      const planes = scene => Array.from(scene.matchAll(/src="data:image\/svg\+xml;base64,([^"]+)"/g), m => atob(m[1]));
      const art = planes(home);
      assert.ok(art.length, habitat);
      skies.add(art[0]);
      assert.deepEqual(planes(player), art, 'the camera should reuse the daily landscape');
      // Each static image has its own namespace. Animated accents share the page.
      for (const svg of [home + player, ...art]) {
        assert.doesNotMatch(svg, /NaN|undefined|Infinity/, habitat);
        const ids = Array.from(svg.matchAll(/ id="([^"]+)"/g), m => m[1]);
        assert.equal(new Set(ids).size, ids.length, habitat + ' duplicate gradient');
        for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), habitat + ' missing ' + id);
      }
    }
    assert.equal(skies.size, 8);
  });
  await test('chests: more than 18 minutes upgrades a completed workout to legendary', async () => {
    const long = (cat, prior, secs) => computeReward({ routine: { cat, items: [] }, holdSecs: 300, ratio: 1, secs, skips: 0, scale: 1, priorToday: new Set(prior), firstToday: false, streak: 1, profile: prof() }, () => 0.99);
    const all = ['before', 'after', 'evening', 'strength'];
    assert.equal(long('strength', all, 18 * 60).tier, 0);
    assert.equal(long('strength', all, 18 * 60 + 1).chest, true);
    for (const r of [long('before', [], 18 * 60 + 1), long('quick', [], 1200), long('strength', all, 1500)]) assert.deepEqual([r.chest, r.tier, r.ranAway], [true, 3, false]);
    assert.deepEqual([long('before', [], 18 * 60).tier, long('quick', [], 18 * 60).tier], [0, 0]);
  });
  await test('chests: repeated and Quick workouts advance the trail, only distinct kinds boost fibers', () => {
    reset({});
    let log = [];
    const today = '2026-12-24', tomorrow = '2026-12-25';
    const finish = (day, cat, tier, daily) => {
      const p = loadProfile(log);
      const rw = run(cat, [...todaysCats(log, day)], p);
      assert.deepEqual([rw.chest, rw.tier, rw.daily], [true, tier, daily]);
      assert.ok(rw.fibbie && rw.total > 0);
      applyReward(p, rw);
      log.push({ day, cat, secs: 300, ratio: 1, completed: true, chestTier: rw.tier });
      assert.equal(S.saveSession(log, p), true);
    };
    for (let i = 0; i < 5; i++) finish(today, 'before', i % 4, i ? 1.25 : 1);
    finish(today, 'quick', 1, 1.25);
    finish(today, 'after', 2, 1.25);
    finish(today, 'strength', 3, 1.5);
    finish(today, 'evening', 0, 1.75);
    finish(today, 'before', 1, 2);
    const backup = S.makeBackupCode();
    reset({});
    S.replaceProgress(S.readBackupCode(backup).data);
    log = S.readJSON('limber.history', []);
    assert.deepEqual(todaysChests(log, today), [3, 3, 2, 2]);
    finish(tomorrow, 'quick', 2, 1);
    assert.equal(loadProfile(log).chests, 11);
    assert.deepEqual(loadProfile(log).chestTrail, [0, 1, 2]);
    reset({});
    S.replaceProgress({ 'limber.history': JSON.stringify(log) });
    assert.deepEqual(loadProfile(S.readJSON('limber.history', [])).chestTrail, [0, 1, 2]);
  });
  await test('chests: Fibbies run off 35/25/0/0% by tier, never from the first two chests', async () => {
    const roll = (cat, prior, x, chests = 5) => run(cat, prior, { ...prof(), chests, chestTrail: prior.map((_, i) => i) }, x).ranAway;
    assert.equal(roll('before', [], 0.34), true);
    assert.equal(roll('before', [], 0.36), false);
    assert.equal(roll('after', ['before'], 0.24), true);
    assert.equal(roll('after', ['before'], 0.26), false);
    assert.equal(roll('evening', ['before', 'after'], 0), false);
    assert.equal(roll('evening', ['before', 'after'], 0.13), false);
    assert.equal(roll('strength', ['before', 'after', 'evening'], 0), false);
    assert.equal(roll('before', [], 0, 0), false);
    assert.equal(roll('before', [], 0, 1), false);
    assert.equal(roll('before', [], 0, 2), true);
  });
}

// ---- Collections, chest history and repeat drops ----
{
  const { countOf, dropFibbie, isClassic, keyOf, mergeFibbies, migrateProfile, recentCatches } = await import(new URL('fibbies.js', root));
  const { applyReward, computeReward } = await import(new URL('rewards.js', root));
  const empty = () => migrateProfile({ xp: 0, fibers: 0, chests: 0 });
  const catchOne = (p, sp, ranAway = false) => applyReward(p, { total: 1, chest: true, fibbie: { sp }, ranAway });

  await test('cave: seven families grow distinct crystals and remain collectible after the first catch', async () => {
    const { FIBBIES, fibbie, rng } = await import(new URL('fibbies.js', root));
    const { critterSVG } = await import(new URL('critter.js', root));
    const ids = ['methi', 'rozi', 'bistri', 'citra', 'iskra', 'zmajcek', 'ritma'];
    assert.deepEqual(FIBBIES.filter(f => f.habitat === 'cave').map(f => f.id).sort(), [...ids].sort());
    const p = empty(), random = rng(27);
    const drops = new Set(Array.from({ length: 240 }, (_, i) => dropFibbie(i % 4, p, random, 'cave')));
    for (const id of ids) {
      assert.ok(drops.has(id), id);
      catchOne(p, id);
      const forms = Array.from({ length: 4 }, (_, i) => critterSVG(fibbie(id, i + 1)).replace(/fb\d+/g, 'fb'));
      assert.ok(forms.every(svg => svg.includes('class="twink"')), id);
      assert.equal(new Set(forms).size, 4, id);
    }
    // Wild seeds cannot generate cave residents. Don't spin searching for a match.
    let calls = 0;
    const counted = () => { calls++; return random(); };
    for (let i = 0; i < 100; i++) dropFibbie(i % 4, p, counted, 'cave');
    assert.ok(calls < 3000, calls);
  });

  await test('wild wings: one illustrated progression per seed, including legacy names and sleeping poses', async () => {
    const { fibbie, FIBBIES, seedToSp, wildWingStyle } = await import(new URL('fibbies.js', root));
    const { critterSVG } = await import(new URL('critter.js', root));
    const { ornament } = await import(new URL('ornaments.js', root));
    const samples = new Map();
    for (let seed = 0; seed < 512; seed++) {
      const suffix = seed.toString(36);
      assert.equal(wildWingStyle(fibbie('g' + suffix)), wildWingStyle(fibbie(seedToSp(seed))));
      for (const sp of [seedToSp(seed), 'w_' + suffix]) {
        const style = wildWingStyle(fibbie(sp, 3));
        assert.equal(wildWingStyle(fibbie(sp, 4)), style);
        samples.set(style, sp);
      }
    }
    const sources = FIBBIES.filter(({ id }) => fibbie(id, 3).genome.wing).map(({ id }) => id);
    assert.deepEqual(new Set(samples.keys()), new Set(sources));
    for (const [style, sp] of samples) for (const sleeping of [false, true]) {
      const forms = [3, 4].map(n => {
        const { wings, back } = ornament(style, n, sleeping);
        const fragment = wings || back;
        assert.ok(fragment && critterSVG(fibbie(sp, n), { sleeping }).includes(fragment), sp);
        assert.ok(critterSVG(fibbie(style, n), { sleeping }).includes(back), style);
        assert.ok(!critterSVG(fibbie(sp, 2), { sleeping }).includes(fragment), sp);
        return fragment;
      });
      assert.notEqual(forms[0], forms[1], style);
    }
  });

  await test('habitats: all forms, mixed wild catches, backups and original seeds', async () => {
    const { FIBBIES, fibbie, rng } = await import(new URL('fibbies.js', root));
    const { habitatSVG } = await import(new URL('habitats.js', root));
    const { critterSVG } = await import(new URL('critter.js', root));
    const p = empty(), random = rng(73), drops = new Set();
    for (let i = 0; i < 800; i++) drops.add(dropFibbie(i % 4, p, random));
    const mixed = [...drops].filter(id => id.startsWith('w_'));
    for (const habitat of ['reef', 'jungle']) {
      // The mixed head traits keep their five original slots per habitat.
      const traits = FIBBIES.filter(f => f.habitat === habitat && f.head);
      assert.equal(traits.length, 5);
      for (const f of traits) {
        assert.ok(drops.has(f.id));
        assert.ok(mixed.some(id => fibbie(id).genome.head === f.head));
      }
    }
    assert.equal(fibbie('g_hvoj').name, 'Psoawee');
    assert.equal(fibbie('g_hvoj').habitat, 'glade');
    assert.deepEqual(fibbie('g8').genome, fibbie('g_8').genome);
    for (const sp of [...FIBBIES.map(f => f.id), ...mixed.slice(0, 20)]) {
      catchOne(p, sp);
      const { habitat } = fibbie(sp);
      const forms = new Set();
      assert.doesNotMatch(habitatSVG(habitat), /undefined|NaN/);
      for (let stage = 1; stage <= 4; stage++) {
        const f = fibbie(sp, stage);
        assert.equal(f.habitat, habitat);
        const art = critterSVG(f);
        assert.doesNotMatch(art, /undefined|NaN/);
        forms.add(art.replace(/fb\d+/g, 'fb'));
      }
      if (fibbie(sp).genome.ornament) assert.equal(forms.size, 4, sp);
    }
    reset({ 'limber.profile': JSON.stringify(p) });
    assert.deepEqual(S.readBackupCode(S.makeBackupCode()).data, S.snapshotProgress());
  });

  await test('chests: a species with only evolved copies stays eligible through all four stages', async () => {
    const { FIBBIES } = await import(new URL('fibbies.js', root));
    for (const sp of ['hippy', 'g_8', 'w_3', 'w_7', 'shelly', 'kivi', 'w_8', 'methi', 'rozi', 'bistri', 'citra', 'iskra']) {
      const p = empty();
      catchOne(p, sp);
      if (isClassic(sp)) {
        for (const f of FIBBIES) if (f.id !== sp) {
          for (let n = 1; n <= 4; n++) p.dex[keyOf(f.id, n)] = 1;
        }
      }
      for (let i = 1; i < 8; i++) {
        p.chestTrail = [0];
        const secs = isClassic(sp) ? 1200 : 300;
        const reward = computeReward({ routine: { cat: 'strength' }, holdSecs: secs, ratio: 1, secs,
          skips: 0, scale: 1, priorToday: new Set(), firstToday: false, streak: 1, profile: p }, () => 0.3);
        assert.equal(reward.fibbie.key, keyOf(sp, 1));
        assert.equal(reward.isNew, false);
        applyReward(p, reward);
        for (let stage = 1; stage <= 3; stage++) mergeFibbies(p, keyOf(sp, stage));
      }
      // Eight catches still suffice. The last two merges happen after
      // practices that earn a different friend, regardless of habitat.
      for (const stage of [2, 3]) {
        assert.equal(mergeFibbies(p, keyOf(sp, stage)), null);
        catchOne(p, 'quaddy');
        assert.ok(mergeFibbies(p, keyOf(sp, stage)));
      }
      assert.equal(countOf(p, keyOf(sp, 4)), 1);
      assert.equal(countOf(p, 'quaddy@1'), 2);
      assert.equal(p.fibs.length, 3);
    }
  });

  await test('chests: repeat drops still respect tier, pair preference and the new species branch', () => {
    const p = empty();
    for (const sp of ['goldie', 'goldie', 'hippy', 'hippy']) catchOne(p, sp);
    mergeFibbies(p, 'goldie@1');
    mergeFibbies(p, 'hippy@1');
    catchOne(p, 'quaddy');
    assert.equal(dropFibbie(0, p, () => 0.1), 'hippy');
    assert.ok(!p.dex[keyOf(dropFibbie(3, p, () => 0.1), 1)]);
    assert.equal(dropFibbie(0, p, () => 0.4), 'quaddy');
    const rolls = [0.5, 0, 0, 0];
    assert.ok(!p.dex[keyOf(dropFibbie(0, p, () => rolls.shift()), 1)]);
  });

  await test('recent catches: grow to four, keep duplicates, ignore escapes, no-chest sessions and merges', () => {
    const p = empty();
    const keys = () => recentCatches(p).map(f => f.k);
    assert.deepEqual(keys(), []);
    catchOne(p, 'hippy');
    assert.deepEqual(keys(), ['hippy@1']);
    for (const sp of ['quaddy', 'achi', 'hippy', 'hippy']) catchOne(p, sp);
    const expected = ['hippy@1', 'hippy@1', 'achi@1', 'quaddy@1'];
    assert.deepEqual(keys(), expected);
    catchOne(p, 'zenny', true);
    applyReward(p, { total: 1, chest: false });
    mergeFibbies(p, 'hippy@1');
    assert.deepEqual(keys(), expected);
    reset({ 'limber.profile': JSON.stringify(p) });
    const backup = S.readBackupCode(S.makeBackupCode());
    reset({});
    S.replaceProgress(backup.data);
    assert.deepEqual(recentCatches(S.readJSON('limber.profile')), recentCatches(p));
  });

  await test('recent catches: preserve old saves before the first merge and reject damaged backup entries', () => {
    const p = migrateProfile({ xp: 23, fibbies: { quaddy: { count: 2 } } });
    p.fibs.push({ k: 'g_8@1', at: 35 }, { k: 'hippy@2', at: 50 }, { k: 'calfy@1', at: 30 });
    mergeFibbies(p, 'quaddy@1');
    assert.deepEqual(recentCatches(p), [
      { k: 'g_8@1', at: 35 }, { k: 'calfy@1', at: 30 }, { k: 'quaddy@1', at: 0 }, { k: 'quaddy@1', at: 0 },
    ]);
    for (const catches of [[null], [{ k: 'hippy@2', at: 20 }], [{ k: 'g_8@1', at: -1 }], [...p.catches, p.catches[0]]]) {
      assert.throws(() => S.replaceProgress({ 'limber.profile': JSON.stringify({ ...p, catches }) }), /Invalid progress/);
    }
  });
}

await test('each locale supplies its own catch and evolution copy without English fallbacks', async () => {
  const { FIBBIES, MAX_STAGE, fibbie } = await import(new URL('fibbies.js', root));
  const { LANGS, setLang } = await import(new URL('i18n.js', root));
  const { localizeContent } = await import(new URL('localize.js', root));
  setLang('en');
  localizeContent('en');
  const english = FIBBIES.map(({ id }) =>
    Array.from({ length: MAX_STAGE }, (_, i) => fibbie(id, i + 1).blurb));
  try {
    for (const { id } of LANGS) {
      if (id === 'en') continue;
      const { CONTENT, UI } = await import(new URL(`lang/${id}.js`, root));
      setLang(id);
      localizeContent(id);
      assert.equal(new Set(FIBBIES.map(f => f.name)).size, FIBBIES.length, id);
      FIBBIES.forEach(({ id: sp }, index) => {
        const lines = [CONTENT.fibbies[sp]?.[1], ...(UI.evoBlurbs?.[sp] ?? [])];
        assert.equal(lines.length, MAX_STAGE, id + ' ' + sp);
        lines.forEach((line, i) => {
          const label = `${id} ${sp} stage ${i + 1}`;
          assert.ok(line?.trim(), label);
          assert.notEqual(line, english[index][i], label);
          assert.equal(fibbie(sp, i + 1).blurb, line, label);
        });
      });
    }
  } finally {
    setLang('en');
    localizeContent('en');
  }
});

await test('each classic and generated trait has a distinct story at every stage in every language', async () => {
  const { FIBBIES, MAX_STAGE, fibbie } = await import(new URL('fibbies.js', root));
  const { LANGS, setLang, t } = await import(new URL('i18n.js', root));
  const examples = new Map();
  for (let i = 1; i <= 256; i++) {
    const sp = 'g_' + i.toString(36);
    examples.set(fibbie(sp).genome.quirk, sp);
  }
  for (const { id } of LANGS) {
    setLang(id);
    if (id === 'sl') {
      assert.equal(t('say.copy', fibbie('iskra')), 'Še ena Iskra!');
      assert.equal(t('say.ranAwayAny', fibbie('iskra')), 'Oh ne, pobegnila je!');
      assert.equal(t('say.evolvedAny', fibbie('bistri')), 'Razvil se je!');
      assert.equal(t('say.copy', fibbie('bistri')), 'Še en Bistri!');
    }
    const ui = id === 'en' ? null : (await import(new URL(`lang/${id}.js`, root))).UI;
    assert.ok((ui?.habitats ?? t('habitats')).cave.trim());
    for (const { id: sp, feminine } of FIBBIES.filter(f => f.habitat === 'cave')) {
      assert.ok((ui ? ui.minerals : t('minerals'))[sp].trim(), id + ' ' + sp);
      const f = fibbie(sp, 4);
      assert.equal(f.rarityLabel, t(feminine ? 'rarityFemale' : 'rarity')[f.rarity]);
      if (id === 'sl' && sp === 'iskra') assert.deepEqual([f.name, f.rarityLabel], ['Mitska Iskra', 'Legendarna']);
    }
    assert.equal(examples.size, t('quirks').length);
    const seen = new Set();
    for (const [key, sp] of [...FIBBIES.map(f => [f.id, f.id]), ...examples]) {
      const story = t('evoBlurbs')[key];
      assert.equal(story.length, MAX_STAGE - 1);
      story.forEach((line, i) => {
        assert.ok(line.trim() && !seen.has(line), id + ' ' + sp);
        assert.ok(fibbie(sp, i + 2).blurb.includes(line));
        assert.notEqual(fibbie(sp).blurb, line);
        seen.add(line);
      });
    }
  }
  setLang('en');
});

// ---- a Fibbie never changes its favourite stretch when stretches are added ----
{
  const { fibbie } = await import(new URL('fibbies.js', root));
  await test('fibbies: favourite stretches stay what they were when people found them', () => {
    const fav = { g_1: 'lyingHam', g_16: 'catcow', g_ll: 'lungeReach', g_2n9c: 'bridge', g_1u5hvr4: 'swingSide' };
    for (const [sp, stretch] of Object.entries(fav)) assert.equal(fibbie(sp).genome.stretch, stretch, sp);
  });
}

// ---- voice picking ----
const { bestVoice } = await import(new URL('voice-pick.js', root));
const V = (pairs) => pairs.map(([name, lang]) => ({ name, lang }));
await test('voice: natural female over robotic and male voices', () => {
  assert.equal(bestVoice(V([['Microsoft David - English (United States)', 'en-US'], ['Microsoft Guy Online (Natural) - English (United States)', 'en-US'], ['Microsoft Aria Online (Natural) - English (United States)', 'en-US']]), 'en-US').voice.name, 'Microsoft Aria Online (Natural) - English (United States)');
  assert.equal(bestVoice(V([['en-us-x-iol-local', 'en-US'], ['en-us-x-tpf-local', 'en-US']]), 'en-US').voice.name, 'en-us-x-tpf-local');
});
await test('voice: right accent first, and engine default when no voice is known to be good', () => {
  assert.equal(bestVoice(V([['Joana (Enhanced)', 'pt-PT'], ['Luciana', 'pt-BR']]), 'pt-BR').voice.name, 'Luciana');
  assert.equal(bestVoice(V([['sl-si-x-aaa-local', 'sl-SI'], ['sl-si-x-bbb-local', 'sl-SI']]), 'sl-SI', { needSignal: true }), null);
});
await test('voice: never a voice for another language', () => {
  assert.equal(bestVoice(V([['Google US English', 'en-US'], ['Microsoft Zira', 'en-US']]), 'sl-SI'), null);
});

// ---- recorded voice: every spoken line has a recording (re-record after changing spoken text) ----
const { missingRecordings } = await import(new URL('../scripts/check-voice.mjs', root));
await test('voice: recorded languages have every spoken line', async () => {
  const missing = await missingRecordings();
  const summary = Object.entries(missing).map(([l, m]) => `${l}: ${m.length} (e.g. "${m[0]}")`).join('; ');
  assert.equal(summary, '', `run: node scripts/record-voice.mjs ${Object.keys(missing).join(' ')}`);
});

await test('version: Settings shows the same version as package.json and the Android build', async () => {
  const { readFileSync } = await import('node:fs');
  const { APP_VERSION } = await import(new URL('version.js', root));
  const pkg = JSON.parse(readFileSync(new URL('../package.json', root), 'utf8')).version;
  const gradle = readFileSync(new URL('../android/app/build.gradle', root), 'utf8').match(/versionName "([^"]+)"/)[1];
  assert.deepEqual([APP_VERSION, APP_VERSION], [pkg, gradle]);
});

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
