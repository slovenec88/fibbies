// Exercise the timer itself with a deterministic clock and no sound hardware.
import assert from 'node:assert/strict';
import { ROUTINES, routineLengths } from '../js/data.js';

globalThis.window = {};
globalThis.document = {addEventListener() {}};
const { Session, qualifies } = await import('../js/session.js');
const { voiceGuide, sfx } = await import('../js/audio.js');
voiceGuide.enabled = false;
let finishes = 0;
sfx.complete = () => finishes++;
let ms = 0;
Object.defineProperty(performance, 'now', { value: () => ms, configurable: true });

function run(id, exercise, scale = 1) {
  let results = 0;
  const s = new Session(ROUTINES.find(r => r.id === id), { scale, onDone() { results++; } });
  const start = finishes;
  try {
    s.start();
    exercise(s);
    assert.ok(s.finished);
    s.next();
    s.complete(true);
    assert.equal(results, 1, 'Commit only once');
    assert.equal(finishes - start, s.qualified ? 1 : 0, 'Only qualifying workouts celebrate');
  } finally { s.destroy(); }
}

let lengths = 0;
for (const routine of ROUTINES) {
  for (const { scale } of routineLengths(routine)) {
    run(routine.id, s => {
      const planned = s.moves.reduce((sum, move) => sum + move.secs, 0);
      const boundary = planned - Math.min(30, planned / 10);
      assert.ok(qualifies(true, planned, boundary));
      assert.ok(!qualifies(true, planned, boundary - .001));
      assert.ok(!qualifies(true, planned, planned / 2));
      assert.ok(!qualifies(false, planned, planned));
      // Skip every prep, side change and rest, complete every actual movement.
      while (!s.finished) {
        if (s.step.kind !== 'hold') s.next();
        else {
          ms += s.step.secs * 1000;
          s.tick();
        }
      }
      assert.equal(s.skips, 0);
      assert.equal(s.activeSeconds(), planned);
      assert.equal(s.coveredSeconds(), planned);
      assert.ok(s.qualified);
    }, scale);
    lengths++;
  }
}

// Two Minutes has 84 s of movement. A missed 8.400 s is OK, 8.401 s is not.
for (const first of [6600, 6599]) run('two-minute', s => {
  s.next();
  ms += first;
  s.pause();
  ms += 90000;
  s.next();
  s.resume();
  ms += s.step.secs * 1000 + s.step.after * 1000;
  s.tick();
  assert.equal(s.qualified, first === 6600);
  assert.equal(s.coveredSeconds(), (69000 + first) / 1000);
  assert.equal(s.activeSeconds(), (91000 + first) / 1000);
});

// Repeating the left side does not count for the right side, even when total
// practice time is longer than planned. Completing that side on replay does.
for (const replay of [false, true]) run('tight-hips', s => {
  s.next();
  ms += 34000;
  s.prev();
  ms += 34000;
  s.next();
  ms += 5000;
  if (replay) {
    s.prev();
    ms += 35000;
  }
  s.next();
  ms += s.total * 1000;
  s.tick();
  assert.equal(s.coveredSeconds(), replay ? 269 : 239);
  assert.equal(s.qualified, replay);
});

// Next on the final second cannot stand in for a timer finish, even if the
// clock reaches zero while paused or a queued final tick runs afterwards.
for (const paused of [false, true]) run('two-minute', s => {
  ms += s.total * 1000 - 1;
  s.tick();
  if (paused) s.pause();
  ms++;
  s.next();
  s.tick();
  assert.equal(s.qualified, false);
});
run('hiit-classic', s => {
  s.next();
  ms += 1140000;
  while (!s.finished) s.next();
  assert.equal(s.qualified, false);
  assert.equal(s.coveredSeconds(), 30);
});
assert.ok(qualifies(true, 380, 350));
assert.ok(!qualifies(true, 380, 349.999));
assert.ok(!qualifies(false, 64, 64));
console.log('Passed', lengths, 'workout lengths, skips, replays, precise boundaries and practice rules');
