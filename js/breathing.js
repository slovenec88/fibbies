import { settle, clearScene, onPracticeClose } from './settle.js';
import { lengths, practice, defaultPace, ending, currentBreath } from './breath-patterns.js';
import { t } from './i18n.js';
import { petalGuide, warmMinuteBell, unlockAudio, voiceGuide, ringMinuteBell, stopBreathNotes } from './audio.js';
import { critterSVG } from './critter.js';
import { fibbie } from './fibbies.js';
import { quiet } from './pull.js';
import { wakeLock } from './wakelock.js';
import { practiceHeader } from './practice-header.js';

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

// Zenny rests on a flower. Only the petals and the surrounding breath ring
// expand, so the character stays at the same scale throughout the cycle.
function restingFlower(cool) {
  const edge = cool ? '#89dcd3' : '#f3a5a9';
  const face = cool ? '#d4fff2' : '#ffded1';
  return `<svg viewBox="0 0 200 68" aria-hidden="true">
    <ellipse cx="100" cy="55" rx="83" ry="9" fill="#153c4840"/>
    <path d="M100 54Q19 68 3 26Q47 15 100 48Q155 15 197 26Q181 68 100 54" fill="#51a58b"/>
    <path d="M7 27Q52 32 91 51M193 27Q148 32 109 51" fill="none" stroke="#adf3ba" stroke-width="2"/>
    ${[1,-1].map(side => `<g transform="translate(100 0) scale(${side} 1)">
      <path d="M0 54Q-61 61 -75 6Q-25 7 0 54" fill="${edge}"/>
      <path d="M0 55Q-46 66 -62 22Q-24 13 0 55" fill="${face}"/>
      <path d="M0 55Q-39 63 -43 34Q-20 27 0 55" fill="#fff5da"/>
    </g>`).join('')}
    <ellipse cx="100" cy="41" rx="32" ry="9" fill="#ffdd91"/>
    <ellipse cx="100" cy="39" rx="26" ry="5" fill="#ffefbb"/>
  </svg>`;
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

function guidance(settings, focus, hum) {
  if (hum) return settings.breathHum ?? 'petal';
  if (focus) return settings.focusGuidance ?? 'pings';
  return settings.breathGuidance ?? 'petal';
}

export function guidancePicker(host, settings, save, focus = false, change = () => {}, hum = false) {
  host.innerHTML = `<label class="br-switch ripple">${t(focus ? 'brMinuteBell' : 'brGuideSound')}<input class="switch" type="checkbox" role="switch"></label>
    <small role="alert" hidden>${t('settingsFailed')}</small>`;
  const input = host.querySelector('input');
  input.checked = guidance(settings, focus, hum) !== 'silent';
  input.onchange = () => {
    const key = hum ? 'breathHum' : focus ? 'focusGuidance' : 'breathGuidance';
    const saved = save(key, input.checked ? (focus ? 'pings' : 'petal') : 'silent');
    host.querySelector('small').hidden = saved;
    input.checked = guidance(settings, focus, hum) !== 'silent';
    if (saved) change();
  };
}

function phaseLabel(hum, key) {
  return t(hum && key === 'exhale' ? 'humSoftly' : key);
}

function cardMeta(id, phases) {
  return id === 'focus' ? t('ownRhythm') : id === 'box' ? '4 × ' + secondsLabel(phases[0].seconds)
    : phases.map(p => phaseLabel(id === 'hum', p.key) + ' ' + secondsLabel(p.seconds)).join(' · ');
}

export function breathingInfo(id, settings) {
  const { phases, duration, title } = practice(id, lengths[0].scale, settings.breathPace?.[id]);
  return { id, title: t(title), duration, meta: cardMeta(id, phases) };
}

export function breathingThumb(id) {
  const art = id === 'box' ? square() : id === 'focus' ? '' : lotus(id === 'long');
  return art + critterSVG(fibbie('zenny', 1));
}

export function startBreathing(id, currentHabitat, settings, save, updateCard) {
  if (guidance(settings, id === 'focus', id === 'hum') !== 'silent') unlockAudio();
  openBreathing({ id, currentHabitat, settings, save, updateCard });
}

export function breathCues(settings, exercise = ending) {
  const mode = guidance(settings, !exercise.phases.length, exercise.title === 'humming');
  if (mode === 'petal') return petalGuide(exercise);
  if (mode === 'pings') {
    warmMinuteBell();
    return ringMinuteBell;
  }
  return null;
}

// Workout callers save before opening and decide where to go after dismissal.
export function openBreathing({ id, zone, currentHabitat = () => zone, settings: shared, save: persist, onClose, reward, cues, workoutTitle, updateCard }) {
  if (dialog.open || dialog.onclose) return;
  // Another tab can change defaults. Keep the open player's timing and audio together.
  const settings = { ...shared };
  function save(key, value) {
    if (!persist(key, value)) return false;
    settings[key] = value;
    return true;
  }
  const closing = !!onClose, focus = id === 'focus', box = id === 'box', hum = id === 'hum';
  const adjustable = !closing && !focus;
  let scale = lengths[0].scale, paceChanged = false;
  const patternAt = value => practice(id, value, settings.breathPace?.[id]);
  let exercise = closing ? ending : patternAt(scale);
  const { title } = exercise;
  let playCue, lastCue, frame, mode, startedAt, elapsed = 0, repeated = 0;
  let soundFailed = false, showReward = false;
  dialog.dataset.hue = '';
  dialog.toggleAttribute('data-end', closing);
  dialog.removeAttribute('data-dim');
  dialog.innerHTML = `<div class="br-scene"><div class="br-title"><span id="br-phase"></span><h2 id="br-action" aria-live="polite"></h2></div>
<div class="br-orbit">${box ? square() : ''}
<div class="br-halo"></div><div id="br-flower">${restingFlower(id === 'long')}</div>${critterSVG(fibbie('zenny', 1))}</div>
<div id="br-guide"></div></div>
<div class="br-controls">
<div class="br-steps"></div>
<div class="lengths" role="group" aria-label="${t('thisLength')}">${closing ? '' : lengths.map((l, i) =>
  `<button data-length="${i}">${t(l.label)}<b></b></button>`).join('')}</div>
<div class="br-pace br-modes" role="group" aria-label="${t('brPace')}">
  <button data-pace="steady">${t('brSteady')}</button><button data-pace="slower">${t(hum ? 'brRelaxed' : 'brSlower')}</button>
</div>
<div class="br-tools"><div class="br-picker"></div>
<button class="br-dim" aria-pressed="false">${t('brDim')}</button></div>
<small class="br-error" role="alert" hidden>${t('settingsFailed')}</small>
<button class="br-go"></button><button class="br-skip"></button></div>`;
  const find = s => dialog.querySelector(s);
  const description = t(hum ? 'humGuide' : focus ? 'ownRhythm' : box ? 'boxGuide' : 'breathGuide');
  const header = practiceHeader(dialog, currentHabitat, t(title), description);
  const count = header.count, phase = find('#br-phase'), action = find('#br-action'),
    guide = find('#br-guide'), bud = find('#br-flower'), halo = find('.br-halo'), track = find('.br-track'),
    steps = find('.br-steps'), primary = find('.br-go'), secondary = find('.br-skip'),
    picker = find('.br-picker'), sizes = find('.lengths');
  const scene = find('.br-scene'), pace = find('.br-pace'),
    error = find('.br-error'), shape = find('.br-square') ?? halo;
  const sound = () => guidance(settings, focus, hum);
  function setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }
  function state(next) {
    // Keep Zenny in place when the phase controls disappear at the end.
    if (next === 'done' && mode === 'play') scene.style.maxHeight = scene.offsetHeight + 'px';
    else scene.style.maxHeight = '';
    if (next === 'setup' || !mode) steps.innerHTML = exercise.phases.map(p =>
      `<span>${phaseLabel(hum, p.key)}<b>${secondsLabel(p.seconds)}</b></span>`).join('');
    mode = next;
    header.state(mode);
    sizes.hidden = mode !== 'setup';
    steps.hidden = !adjustable || mode === 'done' || mode === 'setup';
    pace.hidden = !adjustable || mode !== 'setup';
    secondary.hidden = mode === 'setup' || (mode === 'done' && closing && !reward);
    find('.br-tools').hidden = mode === 'done';
    picker.hidden = mode !== 'setup' && mode !== 'pause';
    error.hidden = true;
    dialog.scrollTop = 0;
  }
  function resetShape() {
    bud.style.transform = shape.style.transform = '';
    shape.style.removeProperty('--breath-light');
    track?.setAttribute('stroke-dashoffset', '4');
  }
  function unavailable() {
    soundFailed = true;
    guide.textContent = t('brSoundError');
  }
  function stopAudio() {
    soundFailed = false;
    stopBreathNotes();
    voiceGuide.stop();
  }
  guidancePicker(picker, settings, save, focus, () => {
    stopAudio();
    if (sound() !== 'silent') unlockAudio();
    playCue = breathCues(settings, exercise);
    hint();
  }, hum);
  function hint() {
    if (mode === 'setup') {
      header.facts(focus ? (sound() === 'silent' ? [] : [t('bellMinute')]) :
        exercise.phases.map(p => phaseLabel(hum, p.key) + ' ' + secondsLabel(p.seconds)));
    } else if (mode === 'pause') guide.textContent = t(focus ? 'naturalBreath' : 'brResumeHint');
  }
  find('.br-dim').onclick = e => {
    const dim = dialog.toggleAttribute('data-dim');
    e.currentTarget.setAttribute('aria-pressed', dim);
    e.currentTarget.lastChild.textContent = t(dim ? 'brBright' : 'brDim');
  };
  function rest(now = performance.now()) {
    if (mode === 'play') elapsed = Math.min(exercise.duration * 1000, Math.max(elapsed, now - startedAt));
    cancelAnimationFrame(frame);
    stopAudio();
    wakeLock.off();
    if (!focus) lastCue = undefined;
    steps.querySelector('[aria-current]')?.removeAttribute('aria-current');
    resetShape();
  }
  sizes.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    scale = lengths[button.dataset.length].scale;
    exercise = patternAt(scale);
    setup();
  };
  pace.onclick = e => {
    const value = e.target.dataset.pace;
    if (!value) return;
    error.hidden = save('breathPace', { ...shared.breathPace, [id]: value });
    if (!error.hidden) return;
    exercise = patternAt(scale);
    playCue = breathCues(settings, exercise);
    paceChanged = true;
    setup();
  };
  function setup() {
    rest();
    clearScene(dialog);
    state('setup');
    elapsed = repeated = 0;
    lastCue = undefined;
    for (const b of pace.querySelectorAll('button'))
      b.setAttribute('aria-pressed', b.dataset.pace === (settings.breathPace?.[id] ?? defaultPace(id)));
    for (const b of sizes.children) {
      const value = lengths[b.dataset.length].scale;
      b.setAttribute('aria-pressed', value === scale);
      b.querySelector('b').textContent = clock(patternAt(value).duration);
    }
    count.textContent = clock(exercise.duration);
    phase.textContent = '';
    action.textContent = guide.textContent = '';
    hint();
    primary.textContent = t('start') + ' · ' + clock(exercise.duration);
    secondary.hidden = true;
  }
  function begin() {
    stopAudio();
    state('play');
    startedAt = performance.now() - elapsed;
    primary.textContent = t('pause');
    secondary.hidden = false;
    secondary.textContent = t(closing ? 'skip' : 'end');
    if (document.hidden) return pause();
    wakeLock.on();
    if (focus) {
      phase.textContent = '';
      action.textContent = t('ownRhythm');
      guide.textContent = '';
    }
    tick(performance.now());
  }
  function pause() {
    rest();
    state('pause');
    if (!focus) {
      // Always rejoin at an inhale, even halfway through closing breaths.
      const partial = elapsed % (exercise.cycle * 1000);
      repeated += partial;
      elapsed -= partial;
    }
    count.textContent = clock(Math.ceil(exercise.duration - elapsed / 1000));
    phase.textContent = '';
    action.textContent = t('paused');
    hint();
    primary.textContent = t('resume');
  }
  function activeSeconds() {
    return Math.min(exercise.duration, (repeated + elapsed) / 1000);
  }
  function record(natural = false) {
    if (!closing) settle(dialog, { id, habitat: header.habitat, total: exercise.duration, skips: 0,
      natural, active: activeSeconds() });
  }
  function complete(natural = false) {
    rest();
    state('done');
    primary.focus({ preventScroll: true });
    if (natural && sound() === 'pings') ringMinuteBell(true);
    count.textContent = closing ? '' : clock(Math.round(activeSeconds()));
    phase.textContent = '';
    action.textContent = t('brRest');
    guide.textContent = t('naturalBreath');
    primary.textContent = t('done');
    secondary.hidden = closing && !reward;
    secondary.textContent = t(closing ? 'brReward' : 'again');
    record(natural);
  }
  function tick(now) {
    if (!dialog.open || mode !== 'play') return;
    // The first queued frame can predate Resume. Don't jump back to the
    // preceding exhale or hold after restarting on an inhale.
    elapsed = Math.max(elapsed, now - startedAt);
    const s = elapsed / 1000;
    if (s >= exercise.duration) return complete(true);
    setText(count, clock(Math.ceil(exercise.duration - s)));
    if (focus) {
      const minute = Math.floor(s / 60);
      if (minute && minute !== lastCue && s % 60 < .15 && playCue?.()) lastCue = minute;
    } else {
      paced(s);
    }
    frame = requestAnimationFrame(tick);
  }
  function stepHint({ key, index }) {
    if (key === 'holdBreath') return t(index === 1 ? 'brNextOut' : 'brNextIn');
    if (key === 'inhale') return t('noseIn');
    return t(hum ? 'humRelease' : 'mouthOut');
  }
  function drawBreath({ size, index, fraction, key }) {
    if (!quiet()) {
      bud.style.transform = 'scale(' + (0.73 + 0.27 * size) + ')';
      shape.style.transform = 'scale(' + (0.72 + 0.28 * size) + ')';
      shape.style.setProperty('--breath-light', .33 + .6 * size);
      track?.setAttribute('stroke-dashoffset', 4 - 4 * (index + fraction) / exercise.phases.length);
    }
    setText(action, phaseLabel(hum, key));
  }
  function paced(s) {
    const breath = currentBreath(exercise, s);
    const { index, round, remaining, key, age } = breath;
    drawBreath(breath);
    setText(phase, t('breathCount') + ' ' + (round + 1) + ' / ' + exercise.rounds + ' · ' + secondsLabel(remaining));
    if (!steps.children[index].hasAttribute('aria-current')) {
      steps.querySelector('[aria-current]')?.removeAttribute('aria-current');
      steps.children[index].setAttribute('aria-current', 'step');
    }
    if (key === 'inhale' && round !== lastCue && age < .15) {
      lastCue = round;
      soundFailed = false;
      if (playCue && !playCue(unavailable, startedAt + round * exercise.cycle * 1000)) unavailable();
    }
    setText(guide, soundFailed ? t('brSoundError') : stepHint(breath));
  }
  function visibility() {
    if (!document.hidden) return;
    if (mode === 'play') pause();
    else {
      stopAudio();
      if (mode !== 'done') hint();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  onPracticeClose(dialog, now => {
    rest(now);
    if (mode === 'play' || mode === 'pause') record();
    document.removeEventListener('visibilitychange', visibility);
    clearScene(dialog);
    dialog.replaceChildren();
    if (paceChanged) updateCard();
    onClose?.(showReward);
  });
  primary.onclick = () => {
    if (mode === 'done') {
      dialog.close();
      if (dialog.dataset.gift && !dialog.hasAttribute('data-end')) document.dispatchEvent(new Event('quiet-home'));
    }
    else if (mode === 'play') pause();
    else {
      if (sound() !== 'silent') unlockAudio();
      begin();
    }
  };
  secondary.onclick = () => {
    if (mode !== 'done') complete();
    else if (!closing) setup();
    else {
      showReward = true;
      dialog.close();
    }
  };
  dialog.showModal();
  // A quiet finish can also open directly on the rest screen, without closing breaths.
  if (closing && cues === undefined) {
    find('#br-heading').textContent = workoutTitle;
    return complete();
  }
  playCue = closing ? cues : breathCues(settings, exercise);
  if (closing) begin();
  else setup();
}
