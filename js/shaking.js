import { t } from './i18n.js';
import { Figure } from './figure.js';
import { critterSVG } from './critter.js';
import { fibbie } from './fibbies.js';
import { lengths } from './breath-patterns.js';
import { sequences, total, stageAt, shakePose, cuesFor } from './shake-motion.js';
import { setLandscape } from './landscape.js';
import { wakeLock } from './wakelock.js';
import { voiceGuide, unlockAudio, movementScore } from './audio.js';

const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

function instructor(seated) {
  const pose = shakePose(0, 0, 1, seated);
  return new Figure({ view: seated ? 'side' : 'front', a: pose, b: pose,
    props: seated ? [{ chair: [56, 103, 148] }] : [] });
}

export function shakingInfo(settings) {
  const copy = t('shaking');
  const length = lengths.findIndex(l => l.scale === settings.scale);
  return { id: 'shake', title: copy.name, meta: copy.summary, duration: total(sequences[length]), length };
}

export function shakingThumb() {
  const figure = instructor(false);
  figure.drawPose(shakePose(3, 3.5, 10, false), 'front');
  return figure.svg;
}

export function startShaking(zone, settings, save) {
  const dialog = document.querySelector('#breathe');
  const copy = t('shaking');
  let { length } = shakingInfo(settings);
  let seated = false;
  let guided = settings.shakeGuidance ? settings.shakeGuidance === 'voice' : settings.voice;
  let elapsed = 0, started, frame, lastCue, figure, state, lastStage;
  let dim = false, speakingUntil = 0, speechId = 0;
  let lines, demoFrame, movementAnnounced;
  const score = movementScore(() => {
    message(copy.noMusic);
    // If the score could not introduce free movement, the listener still needs a cue.
    const part = stageAt(row(), elapsed);
    if (state === 'play' && part?.index === 3) {
      title.textContent = copy.titles[3];
      if (guided && !movementAnnounced && part.age < 3) {
        movementAnnounced = true;
        read(copy.cues.move[0]);
      }
    }
  }, () => {
    if (state === 'play') pause();
    else stopDemo();
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const row = () => sequences[length];
  const duration = () => total(row());
  dialog.removeAttribute('data-end');
  dialog.removeAttribute('data-dim');
  dialog.dataset.hue = '';
  dialog.dataset.shaking = '';
  dialog.innerHTML = `<div class="br-header">
    <button class="ms br-x" aria-label="${t('close')}">close</button>
    <b id="br-heading">${copy.name}</b><span id="br-count"></span></div>
    <div class="br-scene">
      <div class="br-title"><span id="br-phase"></span><small role="alert" hidden></small><h2 id="br-action"></h2></div>
      <div class="shake-stage"></div>
      <button class="shake-demo">${t('previewMove')}</button>
      <div class="shake-friend">${critterSVG(fibbie('zenny', 1))}</div>
    </div>
    <div class="shake-caption" aria-live="polite" aria-atomic="true"></div>
    <div class="shake-progress" aria-hidden="true">${copy.titles.map(() => '<i></i>').join('')}</div>
    <div class="br-controls">
      <div class="lengths" role="group" aria-label="${t('thisLength')}">${lengths.map((l,i) =>
        `<button data-length="${i}">${t(l.label)}<b>${clock(total(sequences[i]))}</b></button>`).join('')}</div>
      <div class="br-modes shake-posture" role="group" aria-label="${copy.guide}">
        <button data-posture="stand">${copy.standing}</button><button data-posture="sit">${copy.seated}</button>
      </div>
      <div class="br-tools shake-tools">
        <label class="br-switch shake-voice">${t('brVoice')}<input type="checkbox" class="switch" role="switch"></label>
        <button class="shake-dim" aria-pressed="false">${t('brDim')}</button>
      </div>
      <button class="br-go"></button>
      <div class="shake-actions"><button class="shake-end">${copy.rest}</button><button class="shake-next">${copy.next}</button></div>
    </div>`;
  const find = s => dialog.querySelector(s);
  const count = find('#br-count'), title = find('#br-action'), phase = find('#br-phase');
  const caption = find('.shake-caption'), progress = find('.shake-progress'), primary = find('.br-go');
  const next = find('.shake-next'), end = find('.shake-end');
  const alert = find('small');
  const stage = find('.shake-stage'), demo = find('.shake-demo');
  setLandscape(find('.br-scene'), zone);
  function message(text) {
    phase.hidden = !!text;
    alert.hidden = !text;
    alert.textContent = text;
  }
  function choose(selector, value) {
    for (const b of dialog.querySelectorAll('[data-' + selector + ']'))
      b.setAttribute('aria-pressed', b.dataset[selector] === String(value));
  }
  function warmOpening() {
    if (guided && state === 'setup') voiceGuide.warmMovement(copy.cues.arrive[Number(seated)]);
  }
  const voice = find('.shake-voice input'), dimButton = find('.shake-dim');
  voice.checked = guided;
  voice.onchange = () => {
    if (!save('shakeGuidance', voice.checked ? 'voice' : 'music')) {
      voice.checked = guided;
      return message(t('settingsFailed'));
    }
    guided = voice.checked;
    warmOpening();
    message('');
  };
  function light() {
    dialog.toggleAttribute('data-dim', dim);
    dimButton.setAttribute('aria-pressed', dim);
    dimButton.lastChild.textContent = t(dim ? 'brBright' : 'brDim');
  }
  dimButton.onclick = () => { dim = !dim; light(); };
  function controls(mode) {
    if (mode === 'done') find('.br-scene').style.maxHeight = find('.br-scene').offsetHeight + 'px';
    if (mode === 'setup') find('.br-scene').style.maxHeight = '';
    state = dialog.dataset.state = mode;
    const editing = state === 'setup' || state === 'pause';
    demo.hidden = state !== 'setup' || reduced.matches;
    find('.lengths').hidden = state !== 'setup';
    find('.shake-posture').hidden = !editing;
    find('.shake-tools').hidden = state === 'done';
    find('.shake-voice').hidden = !editing;
    dialog.toggleAttribute('data-resting', state === 'done' || (state !== 'setup' && [2, 4].includes(lastStage)));
    progress.hidden = state !== 'play';
    find('.shake-actions').hidden = state === 'setup';
    next.hidden = state !== 'play' || lastStage === row().length - 1;
    end.textContent = state === 'done' ? t('again') : copy.rest;
    primary.textContent = state === 'setup' ? t('start') + ' · ' + clock(duration())
      : t(state === 'play' ? 'pause' : state === 'pause' ? 'resume' : 'done');
    choose('posture', seated ? 'sit' : 'stand');
    choose('length', length);
    dialog.scrollTop = 0;
  }
  function draw(index, age, seconds) {
    figure.drawPose(shakePose(index, age, seconds, seated), seated ? 'side' : 'front');
  }
  function stopDemo() {
    if (demoFrame != null) {
      stopSound();
      if (state === 'setup') draw(1, 4, 10);
    }
    cancelAnimationFrame(demoFrame);
    demoFrame = null;
    demo.textContent = t('previewMove');
  }
  demo.onclick = () => {
    if (demoFrame != null) return stopDemo();
    stopSound();
    unlockAudio();
    const start = performance.now();
    demo.textContent = t('pause');
    let previous;
    function sample(now) {
      const age = Math.max(0, (now - start) / 1000);
      if (state !== 'setup' || reduced.matches || age >= 15) return stopDemo();
      const index = age < 7 ? 1 : age < 8 ? 2 : 3;
      const local = index === 3 ? age - 8 : index === 2 ? 0 : age;
      draw(index, local, 7);
      if (index !== 2) soundtrack(index, local, 7, false);
      else if (previous !== index) score.pause();
      previous = index;
      demoFrame = requestAnimationFrame(sample);
    }
    sample(start);
  };
  function showInstructor() {
    stopDemo();
    figure = instructor(seated);
    stage.replaceChildren(figure.svg);
    if (state === 'setup') draw(1, 4, 10);
    warmOpening();
  }
  function stopSound() {
    speechId++;
    speakingUntil = 0;
    voiceGuide.stop();
    score.pause();
  }
  function stop() {
    stopDemo();
    cancelAnimationFrame(frame);
    stopSound();
    wakeLock.off();
  }
  function setup() {
    elapsed = 0;
    lastStage = lastCue = undefined;
    movementAnnounced = false;
    controls('setup');
    showInstructor();
    count.textContent = clock(duration());
    phase.textContent = '';
    title.textContent = copy.summary;
    caption.textContent = copy.warning;
  }
  function pause() {
    stop();
    controls('pause');
    phase.textContent = '';
    title.textContent = t('paused');
    caption.textContent = copy.warning;
  }
  function finish() {
    stop();
    controls('done');
    message('');
    phase.textContent = '';
    title.textContent = t('brRest');
    caption.textContent = copy.cues.rest[1];
    draw(4, 0, 1);
    count.textContent = clock(Math.floor(elapsed));
    primary.focus({ preventScroll: true });
  }
  function soundtrack(index, age, seconds, speaking) {
    const shake = index === 1;
    const fade = Math.min(1, age / (shake ? 1 : 3), (seconds - age) / (shake ? .65 : Math.min(7, seconds / 3)));
    const build = shake ? .72 + .28 * Math.min(1, age / (seconds * .65)) : 1;
    const gain = fade * build * (speaking ? .21 : .54);
    score.play(index, age, gain);
  }
  function read(text) {
    const id = ++speechId;
    // Device speech supplies an end event in browsers. Native speech gets a bounded estimate.
    speakingUntil = performance.now() + 550 + text.split(' ').length * 430;
    const ended = () => { if (id === speechId) speakingUntil = 0; };
    const unavailable = () => {
      if (id !== speechId) return;
      ended();
      message(copy.noSpeech);
    };
    voiceGuide.sayMovement(text, () => id === speechId, ended, unavailable);
  }
  function phaseTitle(index) {
    return index === 3 ? copy.invitation : copy.titles[index];
  }
  function tick(now) {
    if (!dialog.open || state !== 'play') return;
    // A queued frame can predate a skip or resume. Never replay the old phase.
    elapsed = Math.min(duration(), Math.max(elapsed, (now - started) / 1000));
    const part = stageAt(row(), elapsed);
    if (!part) return finish();
    const { index, age, duration: seconds } = part;
    const changed = index !== lastStage;
    if (changed) {
      stopSound();
      message('');
      lastStage = index;
      score.prepare(index);
      title.textContent = phaseTitle(index);
      lines = cuesFor(index, seconds, copy, seated);
      dialog.toggleAttribute('data-resting', index === 2 || index === 4);
      next.hidden = index === row().length - 1;
      for (const [i, bar] of Array.from(progress.children).entries()) bar.classList.toggle('filled', i <= index);
    }
    const remaining = Math.ceil(duration() - elapsed);
    if (changed || count.textContent !== clock(remaining)) {
      count.textContent = clock(remaining);
      phase.textContent = `${copy.phase} ${index + 1} / ${row().length} · ${clock(Math.ceil(seconds - age))}`;
    }
    const line = lines.findLast(cue => cue.at <= age);
    if (lastCue !== line) {
      const invitation = index === 2 && line === lines.at(-1) && score.ready;
      const text = invitation ? copy.invitation : line.text;
      caption.textContent = text;
      // Let the music lead. A pause must never replay an old instruction.
      if (guided && age - line.at < .75 && !(index === 3 && line.at === 0))
        read(text);
      lastCue = line;
    }
    if (index === 1 || index === 3) soundtrack(index, age, seconds, now < speakingUntil);
    if (reduced.matches) {
      if (changed) draw(index, 4, 10);
    } else if (changed || index === 1 || index === 3) draw(index, age, seconds);
    frame = requestAnimationFrame(tick);
  }
  function play() {
    cancelAnimationFrame(frame);
    stopDemo();
    stopSound();
    message('');
    unlockAudio();
    // Rebuild captions after a posture or sound switch, but never announce a
    // phase twice just because the user paused during its first second.
    const part = stageAt(row(), elapsed);
    if (state === 'pause' && part?.index === lastStage) {
      title.textContent = phaseTitle(lastStage);
      score.prepare(lastStage);
      lines = cuesFor(lastStage, part.duration, copy, seated);
      lastCue = lines.findLast(cue => cue.at <= part.age);
      caption.textContent = lastCue.text;
      if (reduced.matches) draw(lastStage, 4, 10);
    } else {
      lastCue = lastStage = undefined;
    }
    count.textContent = '';
    controls('play');
    started = performance.now() - elapsed * 1000;
    if (document.hidden) return pause();
    wakeLock.on();
    tick(performance.now());
  }
  primary.onclick = () => {
    if (state === 'done') dialog.close();
    else if (state === 'play') pause();
    else play();
  };
  end.onclick = () => state === 'done' ? setup() : finish();
  next.onclick = () => {
    const part = stageAt(row(), elapsed);
    if (!part || state !== 'play') return;
    elapsed = part.start + part.duration;
    play();
  };
  find('.br-x').onclick = () => dialog.close();
  find('.lengths').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    stopSound();
    length = Number(button.dataset.length);
    setup();
  };
  find('.shake-posture').onclick = e => {
    const posture = e.target.dataset.posture;
    if (!posture) return;
    stopSound();
    seated = posture === 'sit';
    showInstructor();
    controls(state);
  };
  function visibility() {
    if (!document.hidden) return;
    stopDemo();
    if (state === 'play') pause();
    else stopSound();
  }
  document.addEventListener('visibilitychange', visibility);
  function updateMotion() {
    stopDemo();
    demo.hidden = state !== 'setup' || reduced.matches;
    if (state === 'play' && reduced.matches) draw(lastStage, 4, 10);
  }
  reduced.addEventListener('change', updateMotion);
  dialog.onclose = () => {
    stop();
    reduced.removeEventListener('change', updateMotion);
    document.removeEventListener('visibilitychange', visibility);
    dialog.onclose = null;
    dialog.removeAttribute('data-shaking');
    dialog.removeAttribute('data-resting');
    dialog.removeAttribute('data-dim');
    dialog.replaceChildren();
  };
  unlockAudio();
  setup();
  dialog.showModal();
}
