import { critterSVG, bodyColor } from './critter.js';
import { setupFriendPlay } from './friends-ui.js';
import { t } from './i18n.js';
import { flower } from './garden.js';
import { MAX_STAGE } from './fibbies.js';
import { snuggle, fallAsleep, wakeUp } from './nap.js';

export function friendScene(sheet, canPlay) {
  const stage = sheet.querySelector('.fs-stage');
  const bed = stage.querySelector('.fs-fx');
  const hint = stage.querySelector('.fs-wake-hint');
  let hintTimer, hintScroll, nextThought = 0;
  function hideHint() {
    clearTimeout(hintTimer);
    hint.textContent = '';
  }
  function showThought(button) {
    clearTimeout(hintTimer);
    hint.dataset.from = button.classList.contains('fs-mate') ? 'left'
      : stage.classList.contains('paired') && button.classList.contains('fs-critter') ? 'right' : 'center';
    const thoughts = t('sleepyThoughts');
    hint.textContent = thoughts[nextThought];
    nextThought = (nextThought + 1) % thoughts.length;
    // Anchor to the steady tap target while the Fibbie rolls over inside it.
    const x = button.offsetLeft + button.offsetWidth / 2;
    const left = Math.max(12, Math.min(x - hint.offsetWidth / 2, stage.clientWidth - hint.offsetWidth - 12));
    const y = Math.min(button.offsetTop + button.offsetHeight * .06, stage.clientHeight * .4);
    hint.style.left = left + 'px';
    const top = Math.max(21, y - hint.offsetHeight);
    hint.style.top = top + 'px';
    hint.style.setProperty('--tail', (x - left) + 'px');
    // A short, scrolled sheet can leave only the bottom of the scene visible.
    if (sheet.scrollTop > top - 8) sheet.scrollTop = top - 8;
    hintScroll = sheet.scrollTop;
    hintTimer = setTimeout(hideHint, 4200);
  }
  hint.addEventListener('click', hideHint);
  sheet.addEventListener('pointerdown', e => {
    if (hint.textContent && !hint.contains(e.target) && !e.target.closest('.asleep')) hideHint();
  });
  sheet.addEventListener('scroll', () => {
    if (sheet.scrollTop !== hintScroll) hideHint();
  });
  document.addEventListener('visibilitychange', hideHint);
  window.addEventListener('resize', hideHint);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const actors = [...stage.querySelectorAll('button')].map(button => {
    const active = () => sheet.open && canPlay() && !button.hidden;
    const play = setupFriendPlay(button, motion, () => active() && !button.classList.contains('asleep'));
    let cancel;
    button.addEventListener('click', () => {
      if (!active()) return;
      if (!button.classList.contains('asleep')) return hideHint();
      cancel = snuggle(button.firstElementChild);
      showThought(button);
    });
    return {
      idle: play.idle,
      stop() {
        cancel?.();
        cancel = null;
        play.reset();
      },
      show(f, sleeping, born, waking) {
        button.hidden = !f;
        button.classList.toggle('asleep', sleeping);
        button.innerHTML = f ? critterSVG(f, { sleeping }) : '';
        if (!f) return;
        const label = [f.name, waking && t('friendAwake'), t(sleeping ? 'snuggle' : 'friendPlay')];
        button.setAttribute('aria-label', label.filter(Boolean).join(' · '));
        if (born && sleeping) cancel = fallAsleep(button.firstElementChild);
        if (waking) cancel = wakeUp(button.firstElementChild);
        play.idle();
      },
    };
  });

  function stop() {
    hideHint();
    actors.forEach(a => a.stop());
  }
  function show(f, { n, awake, born, waking }) {
    stop();
    nextThought = 0;
    // Two awake copies can still play together while another naps nearby.
    stage.classList.toggle('paired', n >= 2);
    const resting = n > awake;
    if (resting) hint.style.setProperty('--coat', bodyColor(f));
    actors[0].show(f, resting && awake < 2, born, waking);
    actors[1].show(n >= 2 && f, n >= 2 && !awake, false, waking > 1);
    actors[2].show(resting && awake >= 2 && f, resting && awake >= 2, born, false);
    bed.innerHTML = f.stage === MAX_STAGE && resting ? ['#fff8d5', '#ffaaab', '#ffd459', '#fff8d5'].map(
      (c,i) => `<svg viewBox="0 0 120 120">${flower(60,60,.93,21*i,c,6)}</svg>`
    ).join('') : '';
  }
  function clear() {
    stop();
    for (const actor of actors) actor.show(null, false);
    bed.replaceChildren();
  }
  return { show, stop, clear, idle: delay => actors.forEach((a,i) => a.idle(delay ? delay + i * 720 : undefined)) };
}
