import { levelProgress, milestone, xpLabel } from './rewards.js';
import { fx, voiceGuide } from './audio.js';
import { t } from './i18n.js';
import { quiet } from './pull.js';

// Both payouts call this with the same running total they put on screen.
// Crossing several levels still earns just one chime and announcement.
export function levelMeter(host, reward) {
  host.innerHTML = `<div class="rw-lv-row">
    <span class="rw-lv"></span>
    <div class="rw-bar"><i></i></div>
    <span class="rw-lv next"></span>
  </div>
  <div class="rw-progress"><strong role="status"></strong><span class="rw-xp"></span></div>`;
  const current = host.querySelector('.rw-lv');
  const next = host.querySelector('.next');
  const fill = host.querySelector('i');
  const xp = host.querySelector('.rw-xp');
  const status = host.querySelector('strong');
  // An older chest still shows the original payout, but later progress
  // must not rewind the meter or replay an earlier level-up.
  const older = reward.currentXp != null && reward.currentXp !== reward.xpAfter;
  let level;
  function update(earned, skipped = false) {
    const p = levelProgress(older ? reward.currentXp : reward.xpBefore + Math.round(earned));
    fill.style.transform = `scaleX(${p.frac})`;
    const text = xpLabel(p);
    if (xp.textContent !== text) xp.textContent = text;
    if (level === p.level) return;
    level = p.level;
    current.textContent = t('lv', { n: level });
    next.textContent = t('lv', { n: level + 1 });
    if (older || level === reward.levelBefore || level !== reward.levelAfter) return;
    const special = milestone(reward.levelBefore, level);
    if (special === 2) {
      current.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 20 18"><path fill="currentColor" d="M1 4l5 4 4-7 4 7 5-4-2 10H3zm2 11h14v2H3z"/></svg>');
    } else if (special === 1) {
      current.insertAdjacentHTML('afterbegin', '<span aria-hidden="true" class="ms filled">star</span>');
    }
    status.textContent = t('levelUp');
    host.classList.add('levelup');
    if (skipped) return;
    if (!quiet()) host.classList.add('celebrate');
    fx.star(1 + special);
    voiceGuide.say(t('say.levelUp', { n: level }), { interrupt: false, alt: t('say.levelUpAny') });
  }
  update(0);
  return update;
}
