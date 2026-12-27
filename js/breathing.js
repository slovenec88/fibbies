import { exercises, ending, currentBreath } from './breath-patterns.js';
import { t } from './i18n.js';
import { unlockAudio, voiceGuide } from './audio.js';
import { critterSVG } from './critter.js';
import { fibbie } from './fibbies.js';
import { quiet } from './pull.js';
import { wakeLock } from './wakelock.js';
import { setLandscape } from './landscape.js';

export const canWindDown = (r) => !r.hiit && ['after', 'evening'].includes(r.cat);
const dialog = document.querySelector('#breathe');
const clock = (seconds) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
export const windDownSeconds = ending.duration;

function lotus(cool = false) {
  const layer = (r, w, h, fill, offset) =>
    Array.from(
      { length: 10 },
      (_, i) =>
        `<ellipse cy="-${r}" rx="${w}" ry="${h}" fill="${fill}" stroke="#fffae4" stroke-width="1.5" opacity=".92" transform="rotate(${i * 36 + offset})"/>`,
    ).join('');
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">${layer(36, 17, 31, cool ? '#7bd5c3' : '#f7a2a3', 0)}${layer(29, 16, 26, cool ? '#c8f3ee' : '#ffd89c', 18)}<circle r="32" fill="#fff7cd"/></svg>`;
}

function square() {
  return `<svg class="br-square" viewBox="0 0 110 110" aria-hidden="true">
    <g fill="none" stroke="#fff9dc70" stroke-width="3">
      <rect x="5" y="5" width="100" height="100" rx="15"/>
      <rect class="br-track" x="5" y="5" width="100" height="100" rx="15" stroke="#ffdf91"
        pathLength="4" stroke-dasharray="4" stroke-dashoffset="4" stroke-linecap="round"/>
    </g></svg>`;
}

const secondsLabel = seconds => seconds + t('sec');

export function setupBreathing(currentHabitat) {
  const list = document.querySelector('#mindfulness-list');
  const hues = { slow: 292, long: 184, box: 42 };
  list.innerHTML = Object.entries(exercises).map(([id, exercise]) => {
    const { phases, duration, title } = exercise;
    const meta = id === 'box' ? '4 × ' + secondsLabel(4)
      : phases.map(p => t(p.key) + ' ' + secondsLabel(p.seconds)).join(' · ');
    return `<button ${id === 'slow' ? 'id="zen-hub"' : ''} class="routine-card ripple" data-breath="${id}"
        data-hue style="--h:${hues[id]}" aria-haspopup="dialog">
      <span class="rc-thumb" aria-hidden="true">${id === 'box' ? square() : lotus(id === 'long')}${critterSVG(fibbie('zenny', 1))}</span>
      <span><span class="rc-title">${t(title)}</span><span class="rc-meta">${meta}</span></span>
      <span class="rc-dur">${clock(duration)}</span>
    </button>`;
  }).join('');
  list.onclick = e => {
    const button = e.target.closest('[data-breath]');
    if (!button) return;
    if (voiceGuide.enabled) unlockAudio();
    const exercise = exercises[button.dataset.breath];
    openSession(exercise, currentHabitat(), null, breathCues(exercise));
  };
}

export function breathCues(exercise = ending) {
  const keys = [...new Set(exercise.phases.map(p => p.key))];
  return voiceGuide.prepareCues(keys.map(key => t(key))).then(play => play && (key => play(keys.indexOf(key))));
}

// A completed workout is already saved before its optional closing exercise starts.
export function openBreathing(zone, onClose, cues) {
  openSession(ending, zone, onClose, cues);
}

// Standalone breathing never changes the log, streak or reward.
function openSession(exercise, zone, onClose, cues) {
  // close() queues its event. Let the previous run clean up before reusing this dialog.
  if (dialog.open || dialog.onclose) return;
  const closing = exercise === ending;
  const box = exercise === exercises.box;
  const { phases, duration, title, rounds } = exercise;
  let playCue, lastCue;
  cues.then(play => { playCue = play; });
  dialog.toggleAttribute('data-end', closing);
  dialog.innerHTML = `<div class="br-header"><button aria-label="${t('close')}" class="br-x ms">close</button><b id="br-heading">${t(title)}</b><span id="br-count"></span></div>
<div class="br-scene"><div class="br-title"><span id="br-phase"></span><h2 id="br-action" aria-live="polite"></h2></div>
<div class="br-orbit">${box ? square() : ''}<div id="br-flower">${lotus(exercise === exercises.long)}<div>${critterSVG(fibbie('zenny', 1))}</div></div></div>
<div id="br-guide"></div></div>
<div class="br-controls">
<div class="br-steps" ${closing ? 'hidden' : ''}>${phases.map(p => `<span>${t(p.key)}<b>${secondsLabel(p.seconds)}</b></span>`).join('')}</div>
<button class="br-go"></button><button class="br-skip"></button></div>`;
  const find = s => dialog.querySelector(s);
  const count = find('#br-count'), phase = find('#br-phase'), action = find('#br-action'),
    guide = find('#br-guide'), bud = find('#br-flower'), track = find('.br-track'),
    steps = find('.br-steps'), primary = find('.br-go'), secondary = find('.br-skip');
  setLandscape(find('.br-scene'), zone);
  let frame, mode, startedAt, elapsed = 0, repeated = 0;
  function setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }
  function rest() {
    cancelAnimationFrame(frame);
    voiceGuide.stop();
    wakeLock.off();
    lastCue = undefined;
    steps.querySelector('[aria-current]')?.removeAttribute('aria-current');
    bud.style.transform = bud.firstElementChild.style.transform = '';
    track?.setAttribute('stroke-dashoffset', '4');
  }
  function setup() {
    mode = 'setup';
    elapsed = repeated = 0;
    count.textContent = clock(duration);
    phase.textContent = t('habitats')[zone];
    action.textContent = t('timeForYou');
    guide.textContent = t(box ? 'boxGuide' : 'breathGuide');
    steps.hidden = false;
    primary.textContent = t('start') + ' · ' + clock(duration);
    secondary.hidden = true;
  }
  function begin() {
    mode = 'play';
    startedAt = performance.now() - elapsed;
    primary.textContent = t('pause');
    secondary.hidden = false;
    secondary.textContent = t(closing ? 'skip' : 'end');
    // The app may have gone into the background during the workout's save or final delay.
    if (document.hidden) return pause();
    wakeLock.on();
    tick(performance.now());
  }
  function pause() {
    rest();
    mode = 'pause';
    // Resume standalone exercises on a fresh inhale, never halfway through a hold.
    if (!closing) {
      const partial = elapsed % (exercise.cycle * 1000);
      repeated += partial;
      elapsed -= partial;
    }
    count.textContent = clock(Math.ceil(duration - elapsed / 1000));
    phase.textContent = t(title);
    action.textContent = t('paused');
    guide.textContent = t('naturalBreath');
    primary.textContent = t('resume');
  }
  function complete() {
    if (closing) return dialog.close();
    rest();
    mode = 'done';
    count.textContent = clock(Math.floor((repeated + Math.min(elapsed, duration * 1000)) / 1000));
    phase.textContent = t(title);
    action.textContent = t('done');
    guide.textContent = t('naturalBreath');
    steps.hidden = true;
    primary.textContent = t('done');
    secondary.textContent = t('again');
  }
  function tick(now) {
    if (!dialog.open) return;
    elapsed = Math.max(0, now - startedAt);
    const s = elapsed / 1000;
    const current = currentBreath(exercise, s);
    if (!current) return complete();
    const { size, index, fraction, round, remaining, key, age } = current;
    if (!quiet()) {
      bud.style.transform = 'scale(' + (0.63 + 0.37 * size) + ')';
      bud.firstElementChild.style.transform = 'rotate(' + 18 * size + 'deg)';
      track?.setAttribute('stroke-dashoffset', 4 - index - fraction);
    }
    setText(count, clock(Math.ceil(duration - s)));
    setText(phase, t('breathCount') + ' ' + (round + 1) + ' / ' + rounds + ' · ' + secondsLabel(remaining));
    setText(action, t(key));
    if (!steps.children[index].hasAttribute('aria-current')) {
      steps.querySelector('[aria-current]')?.removeAttribute('aria-current');
      steps.children[index].setAttribute('aria-current', 'step');
    }
    // Never queue a late cue after a slow download or a stalled animation frame.
    const cue = round * phases.length + index;
    // If audio arrives mid-cycle, the first audible instruction must still be an inhale.
    if (cue !== lastCue && age < 0.15 && (key === 'inhale' || cue === lastCue + 1) && playCue?.(key)) lastCue = cue;
    setText(guide, t(key === 'inhale' ? 'noseIn' : key === 'exhale' ? 'mouthOut' : 'boxGuide'));
    frame = requestAnimationFrame(tick);
  }
  function visibility() {
    if (document.hidden && mode === 'play') pause();
  }
  document.addEventListener('visibilitychange', visibility);
  dialog.onclose = () => {
    rest();
    document.removeEventListener('visibilitychange', visibility);
    dialog.onclose = null;
    dialog.replaceChildren();
    onClose?.();
  };
  find('.br-x').onclick = () => dialog.close();
  primary.onclick = () => {
    if (mode === 'done') dialog.close();
    else if (mode === 'play') pause();
    else {
      if (voiceGuide.enabled) unlockAudio();
      begin();
    }
  };
  secondary.onclick = () => {
    if (mode === 'done') setup();
    else complete();
  };
  dialog.showModal();
  if (closing) begin();
  else setup();
}
