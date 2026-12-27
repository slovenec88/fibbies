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
const cycleCount = 3;
const endingPace = 4;
export const windDownSeconds = cycleCount * 2 * endingPace;

function lotus() {
  const layer = (r, w, h, fill, offset) =>
    Array.from(
      { length: 10 },
      (_, i) =>
        `<ellipse cy="-${r}" rx="${w}" ry="${h}" fill="${fill}" stroke="#fffae4" stroke-width="1.5" opacity=".92" transform="rotate(${i * 36 + offset})"/>`,
    ).join('');
  return `<svg viewBox="-70 -70 140 140" aria-hidden="true">${layer(36, 17, 31, '#f7a2a3', 0)}${layer(29, 16, 26, '#ffd89c', 18)}<circle r="32" fill="#fff7cd"/></svg>`;
}

export function setupBreathing() {
  const hub = document.createElement('button');
  hub.id = 'zen-hub';
  hub.className = 'ripple';
  hub.innerHTML =
    lotus() +
    '<span><b data-i18n="slowBreathing"></b><small>5 min</small></span><span class="ms" aria-hidden="true">chevron_right</span>';
  document.querySelector('#quick-starts').after(hub);
  hub.onclick = () => {
    if (voiceGuide.enabled) unlockAudio();
    openBreathing();
  };
}

export const breathCues = () => voiceGuide.prepareCues([t('inhale'), t('exhale')]);

// Separate from Session: breathing never changes the log, streak or reward.
// A completed workout is already saved when its optional closing exercise starts.
export function openBreathing(zone = 'breath', onClose, cues = breathCues()) {
  // close() queues its event. Let the previous run clean up before reusing this dialog.
  if (dialog.open || dialog.onclose) return;
  const ending = zone !== 'breath';
  let playCue, lastCue;
  cues.then(play => { playCue = play; });
  dialog.toggleAttribute('data-end', ending);
  dialog.innerHTML = `<div class="br-header"><button aria-label="${t('close')}" class="br-x ms">close</button><b id="br-heading">${t(ending ? 'threeBreaths' : 'slowBreathing')}</b><span id="br-count"></span></div>
<div class="br-scene"><div class="br-title"><span id="br-phase"></span><h2 id="br-action" aria-live="polite"></h2></div>
<div id="br-flower">${lotus()}<div>${critterSVG(fibbie('zenny', 1))}</div></div>
<div id="br-guide"></div></div>
<div class="br-controls">
<div class="br-tempo"><strong>${t('flowerPace')}</strong><small>${t('equalBreath')}</small></div>
<div class="br-speed" role="group" aria-label="${t('flowerPace')}">${[3, 4, 5].map((x) => `<button data-pace="${x}">${x}${t('sec')}</button>`).join('')}</div>
<button class="br-go"></button><button class="br-skip"></button></div>`;
  const find = (s) => dialog.querySelector(s);
  const count = find('#br-count'),
    phase = find('#br-phase'),
    action = find('#br-action'),
    guide = find('#br-guide'),
    bud = find('#br-flower');
  const primary = find('.br-go'),
    secondary = find('.br-skip');
  setLandscape(find('.br-scene'), zone);
  let frame,
    mode,
    startedAt,
    elapsed = 0,
    seconds = windDownSeconds,
    pace = endingPace;
  function setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }
  function controls(setup, label, other) {
    find('.br-tempo').hidden = find('.br-speed').hidden = !setup;
    primary.textContent = label;
    secondary.hidden = !other;
    secondary.textContent = other || '';
  }
  function setup(value) {
    mode = 'setup';
    lastCue = undefined;
    elapsed = 0;
    pace = value;
    // Round up to a whole breath, so a four-second pace finishes at 5:04.
    seconds = Math.ceil(300 / (2 * pace)) * 2 * pace;
    count.textContent = clock(seconds);
    phase.textContent = t('moonPond');
    action.textContent = t('timeForYou');
    guide.textContent = t('breathGuide');
    bud.style.transform = bud.firstElementChild.style.transform = '';
    controls(true, t('start') + ' · ' + clock(seconds));
    dialog.querySelectorAll('[data-pace]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.pace === pace));
  }
  function begin() {
    mode = 'play';
    startedAt = performance.now() - elapsed;
    controls(false, t('pause'), t(ending ? 'skip' : 'end'));
    // The app may have gone into the background during the workout's save or final delay.
    if (document.hidden) {
      count.textContent = clock(Math.ceil(seconds - elapsed / 1000));
      pause();
      return;
    }
    wakeLock.on();
    tick(performance.now());
  }
  function pause() {
    voiceGuide.stop();
    cancelAnimationFrame(frame);
    wakeLock.off();
    mode = 'pause';
    phase.textContent = t('paused');
    action.textContent = t('ownRhythm');
    guide.textContent = t('breathGuide');
    primary.textContent = t('resume');
  }
  function complete() {
    cancelAnimationFrame(frame);
    if (ending) {
      dialog.close();
      return;
    }
    wakeLock.off();
    voiceGuide.stop();
    mode = 'done';
    count.textContent = clock(Math.min(seconds, Math.floor(elapsed / 1000)));
    phase.textContent = t('slowBreathing');
    action.textContent = t('done');
    guide.textContent = t('ownRhythm');
    controls(false, t('done'), t('again'));
  }
  function tick(now) {
    if (!dialog.open) return;
    elapsed = Math.max(0, now - startedAt);
    const s = elapsed / 1000;
    if (s >= seconds) {
      complete();
      return;
    }
    const wave = (s / (2 * pace)) % 1,
      inward = wave < 0.5;
    if (!quiet()) {
      const f = (1 - Math.cos(wave * 2 * Math.PI)) / 2;
      bud.style.transform = 'translate(-50%,-50%) scale(' + (0.63 + 0.37 * f) + ')';
      bud.firstElementChild.style.transform = 'rotate(' + 18 * f + 'deg)';
    }
    setText(count, clock(Math.ceil(seconds - s)));
    setText(
      phase,
      ending ? t('breathCount') + ' ' + (Math.floor(s / (2 * pace)) + 1) + ' / ' + cycleCount : t('ownRhythm'),
    );
    setText(action, t(inward ? 'inhale' : 'exhale'));
    // Keep sound on the same clock as the flower, even after a pause or a slow download.
    const half = Math.floor(s / pace);
    if (half !== lastCue && s % pace < 0.15 && playCue?.(inward ? 0 : 1)) lastCue = half;
    setText(guide, t(inward ? 'noseIn' : 'mouthOut'));
    frame = requestAnimationFrame(tick);
  }
  function visibility() {
    if (document.hidden && mode === 'play') pause();
  }
  document.addEventListener('visibilitychange', visibility);
  dialog.onclose = () => {
    voiceGuide.stop();
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', visibility);
    wakeLock.off();
    dialog.onclose = null;
    dialog.replaceChildren();
    onClose?.();
  };
  find('.br-x').onclick = () => dialog.close();
  dialog.querySelectorAll('[data-pace]').forEach((b) => (b.onclick = () => setup(+b.dataset.pace)));
  primary.onclick = () => {
    if (mode === 'done') dialog.close();
    else if (mode === 'play') pause();
    else {
      if (voiceGuide.enabled) unlockAudio();
      begin();
    }
  };
  secondary.onclick = () => {
    if (ending) dialog.close();
    else if (mode === 'done') setup(pace);
    else complete();
  };
  dialog.showModal();
  if (ending) begin();
  else setup(5);
}
