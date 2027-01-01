// Timer engine. Time-based (not tick-counting) so it stays accurate when throttled.
import { buildTimeline, sideLabel } from './data.js';
import { sfx, voiceGuide, haptics } from './audio.js';
import { t } from './i18n.js';

const moveName = (m) => `${m.stretch.name}${m.side ? ', ' + sideLabel(m) : ''}`;

const now = () => performance.now();
// In HIIT, about one interval in three gets encouragement or thanks at halfway instead of a form cue.
const CHEER_CHANCE = 0.35;

// Apply the same allowance to movement and standalone practice time. Compare
// raw seconds before rounding for display, and only on a natural timer finish.
export function qualifies(finished, planned, covered) {
  return finished === true && planned > 0 && covered >= planned - Math.min(30, planned / 10);
}

export class Session {
  constructor(routine, { scale = 1, calmMode = () => false, onStep, onTick, onDone } = {}) {
    this.routine = routine;
    const { steps, moves, total } = buildTimeline(routine, scale);
    this.steps = steps;
    this.moves = moves;
    this.total = total;
    this.calmMode = calmMode;
    this.onStep = onStep;
    this.onTick = onTick;
    this.onDone = onDone;
    this.i = 0;
    this.paused = true;
    this.awaitingStart = false;
    this.elapsedBefore = 0; // ms elapsed in current step before last resume
    this.resumedAt = 0;
    this.lastWhole = null;
    this.halfDone = false;
    this.finished = false;
    this.qualified = false;
    this.coverageMs = new Float64Array(moves.length);
    this.timer = null;
    this.activeMs = 0; // real time spent un-paused
    this.skips = 0;
    this.scale = scale;
  }

  get step() { return this.steps[this.i]; }

  stepElapsed(at = now()) {
    return this.elapsedBefore + (this.paused ? 0 : at - this.resumedAt);
  }

  remaining() {
    return Math.max(0, this.step.secs - this.stepElapsed() / 1000);
  }

  /** real seconds spent in the session (excluding pauses) */
  activeSeconds() {
    return (this.activeMs + (this.paused || this.finished ? 0 : now() - this.resumedWall)) / 1000;
  }

  // Every side and repeat has its own index. Replaying a move can finish it,
  // but cannot make up time skipped on a different move.
  rememberStep(at) {
    const step = this.step;
    if (step.kind !== 'hold') return;
    const ms = Math.min(step.secs * 1000, this.stepElapsed(at));
    this.coverageMs[step.index] = Math.max(this.coverageMs[step.index], ms);
  }

  coveredSeconds() {
    return this.coverageMs.reduce((sum, ms) => sum + ms, 0) / 1000;
  }

  // Lay out the first pose for the camera without spending any preparation time.
  // If the reveal is interrupted, the first manual resume still owes the cue.
  previewStart() {
    this.awaitingStart = true;
    this.onStep?.(this);
  }

  start() {
    this.enter(0);
    this.resume();
  }

  resume() {
    if (!this.paused || this.finished) return;
    if (this.awaitingStart) return this.start();
    this.paused = false;
    this.resumedAt = this.resumedWall = now();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 100);
    this.tick();
  }

  pause() {
    if (this.paused || this.finished) return;
    const at = now();
    this.elapsedBefore += at - this.resumedAt;
    this.activeMs += at - this.resumedWall;
    this.paused = true;
    clearInterval(this.timer);
    voiceGuide.stop();
    haptics.stop();
    this.onTick?.(this);
  }

  toggle() { if (!this.finished) (this.paused ? this.resume() : this.pause()); }

  destroy() {
    clearInterval(this.timer);
    this.paused = true;
    this.finished = true;
    voiceGuide.stop();
    haptics.stop();
  }

  /** Jump to step index, resetting its clock. */
  enter(i, { silent = false, startedAt = now() } = {}) {
    this.rememberStep(startedAt);
    this.awaitingStart = false;
    this.i = i;
    this.elapsedBefore = 0;
    this.resumedAt = startedAt;
    this.lastWhole = Math.ceil(this.step.secs);
    this.halfDone = false;
    this.formCuePending = !silent && this.step.kind === 'hold';
    if (!silent) this.announce();
    this.onStep?.(this);
  }

  announce() {
    const st = this.step;
    if (st.kind === 'prep') {
      const m = st.next;
      voiceGuide.say(t('say.prep', { name: moveName(m) }));
    } else if (st.kind === 'rest') {
      const m = st.next;
      if (st.switchSides) {
        sfx.switchSides();
        voiceGuide.say(t('say.switch', { side: sideLabel(m) }));
      } else {
        if (st.breather) voiceGuide.say(t('say.rest', { s: st.secs }));
        voiceGuide.say(t('say.next', { name: moveName(m) }), { interrupt: !st.breather });
      }
      haptics.buzz([40, 60, 40]);
    } else {
      // The countdown has expired. Cancel even a still-loading prep or rest prompt.
      voiceGuide.stop();
      sfx.go();
      haptics.buzz(90);
    }
  }

  tick() {
    if (this.paused || this.finished) return;
    let rem = this.remaining();
    // Catch up if the page was throttled for a long time.
    let guard = 0;
    while (rem <= 0 && guard++ < 200) {
      // Anchor automatic transitions to the previous step's deadline.
      // Announcing and painting a new pose must not extend every interval.
      const boundary = this.resumedAt + this.step.secs * 1000 - this.elapsedBefore;
      if (this.i >= this.steps.length - 1) {
        // A late timer callback must not add time past the last move,
        // especially when the session ends exactly at the 18-minute mark.
        this.complete(true, boundary);
        return;
      }
      const big = now() - boundary > 1500;
      if (big) {
        if (this.step.kind === 'hold') this.skips++; // time passed unseen (throttled page)
        voiceGuide.stop();
      }
      if (this.step.kind === 'hold' && !big) sfx.holdEnd();
      this.enter(this.i + 1, { silent: big, startedAt: boundary });
      rem = this.remaining();
    }
    const whole = Math.ceil(rem);
    if (whole !== this.lastWhole) {
      this.lastWhole = whole;
      if (whole <= 3 && whole >= 1 && !(this.quietFinish && this.i === this.steps.length - 1)) {
        sfx.tick();
        haptics.buzz(25);
      }
    }
    const st = this.step;
    // Let the start tone finish. Only active time counts, and the language
    // may have changed while Settings was open. Drop late cues after a stall.
    if (this.formCuePending && this.stepElapsed() >= 450) {
      this.formCuePending = false;
      if (this.stepElapsed() <= 1500) voiceGuide.say(st.move.stretch.cues[0], { interrupt: false });
    }
    if (st.kind === 'hold' && !this.halfDone && st.secs >= 20 && rem <= st.secs / 2) {
      this.halfDone = true;
      if (st.secs / 2 - rem <= 1.5) {
        sfx.half();
        const cues = st.move.stretch.cues;
        voiceGuide.say((st.move.rest != null && Math.random() < CHEER_CHANCE && this.cheer()) || cues[1] || t('say.half'), { interrupt: false });
      }
    }
    this.onTick?.(this);
  }

  /** A kind word for halfway through a HIIT interval, never the same one twice in a row. */
  cheer() {
    const lines = t('hiitCheer').filter((l) => l !== this.lastCheer);
    this.lastCheer = lines[Math.floor(Math.random() * lines.length)];
    return this.lastCheer;
  }

  next() {
    if (this.finished) return;
    voiceGuide.stop();
    if (this.step.kind === 'hold') this.skips++;
    // jump to next hold
    let j = this.i + 1;
    while (j < this.steps.length && this.steps[j].kind !== 'hold') j++;
    if (j >= this.steps.length) {
      this.complete();
      return;
    }
    this.enter(j, { silent: this.paused });
    this.onTick?.(this);
  }

  prev() {
    if (this.finished) return;
    voiceGuide.stop();
    const cur = this.step;
    if (cur.kind === 'hold' && this.stepElapsed() > 3000) {
      this.enter(this.i, { silent: this.paused });
    } else {
      let j = this.i - 1;
      while (j > 0 && this.steps[j].kind !== 'hold') j--;
      this.enter(Math.max(0, j), { silent: this.paused });
    }
    this.onTick?.(this);
  }

  complete(natural = false, at = now()) {
    if (this.finished) return;
    if (!this.paused) this.activeMs += at - this.resumedWall;
    this.rememberStep(at);
    const planned = this.moves.reduce((sum, m) => sum + m.secs, 0);
    this.qualified = qualifies(natural, planned, this.coveredSeconds());
    this.finished = true;
    clearInterval(this.timer);
    if (!this.qualified || this.quietFinish || this.calmMode()) haptics.stop();
    else {
      sfx.complete();
      haptics.buzz([80, 80, 80, 80, 200]);
    }
    voiceGuide.stop();
    this.onDone?.(this);
  }
}
