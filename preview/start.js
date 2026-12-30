import '../js/app.js';
import { calmMode } from '../js/calm-motion.js';
import { playReward } from '../js/reward-screen.js';
import { computeReward } from '../js/rewards.js';
import { practice } from '../js/breath-patterns.js';
import { haptics, unlockAudio, voiceGuide } from '../js/audio.js';

const one = selector => document.querySelector(selector);
if (firstDemo) {
  // Seed the demo via the same eligibility, roll and save as a real practice.
  document.dispatchEvent(new CustomEvent('practice-complete', {
    detail:{id:'slow',habitat:one('.meadow').dataset.place,total:300,active:300,skips:0}
  }));
}
// Play a fresh copy of the same epic roll in either mode. This shortcut never
// touches the saved chest queue. The Home chest still follows the real flow.
const dialog = one('#bank-player');
let sample, taps;
function stopSample() {
  clearInterval(taps);
  sample?.stop();
  voiceGuide.stop();
  haptics.stop();
  sample = null;
  dialog.replaceChildren();
}
function rewardSample() {
  const reward = computeReward({
    profile: { xp:420000, chests:2, chestTrail:[0,1], dex:{}, fibs:[] },
    habitat:'jungle', holdSecs:300, secs:300, ratio:1, skips:0,
    priorToday:new Set(), firstToday:true, streak:1,
  }, () => .5);
  if (!calmMode()) unlockAudio();
  if (sample) stopSample();
  else {
    dialog.showModal();
    dialog.addEventListener('close', stopSample, {once:true});
  }
  sample = playReward(dialog, reward, {
    onOpen:() => reward, onLater:() => dialog.close(), onHome:() => dialog.close()
  });
  if (calmMode()) one('#bank-player #rw-skip').click();
  else {
    // Drop and lift the lid exactly as in the app, including the full payout.
    taps = setInterval(() => {
      if (!one('#bank-player #rw-later') || one('#bank-player .opening')) return clearInterval(taps);
      one('#bank-player .ready .rw-chest')?.click();
    }, 320);
  }
}
window.visitDemo = function(destination) {
  if (destination === 'burst' && (sample || (one('#view-home.active') && !one('dialog[open]')))) {
    rewardSample();
    return true;
  }
  // Jump shortcuts are outside the product. For an active session the host
  // opens a fresh frame, so timers, gestures and audio cannot leak through.
  if (!one('#view-home.active') || one('dialog[open]')) return false;
  if (['workout','practice','chests'].includes(destination) && !one('#catalog[data-home=yes]:not([hidden])')) return false;
  const tab=one('[data-panel=today]');
  if(!tab.hasAttribute('aria-current')) tab.click();
  if(one('#catalog[data-home=no]')) tab.click();
  one('#home-scroll').scrollTop=0;
  if (destination==='album' || destination==='settings') one('[data-panel='+destination+']').click();
  if (destination==='workout') {
    one('[data-goal=before]').click();
    one('[data-open]').click();
  }
  if (destination==='practice') {
    one('[data-goal=breath]').click();
    one('[data-breath=slow]').click();
    // Backdate only this demo's Start tap. The next frame has six seconds left.
    const now = performance.now.bind(performance);
    const offset = (practice('slow', 1).duration - 6) * 1000;
    performance.now = () => now() - offset;
    try { one('.br-go').click(); } finally { delete performance.now; }
  }
  if (destination==='chests') one('#prize').click();
  return true;
};
document.addEventListener('calm-change', () => {
  parent.updateMode();
  if (!sample) return;
  if (!calmMode()) return rewardSample();
  // Dispose of the old Web Audio context, including notes scheduled ahead.
  stopSample();
  parent.restartDemo('burst');
});
// A real reward captures its motion setting when it starts. Only the sample
// can be replayed from the beginning without interrupting an actual claim.
const lock = new MutationObserver(() => {
  parent.lockMode(!sample && !!one('#bank-player[open], #merge-fx[open], #view-done.active'));
});
for (const el of [dialog, one('#merge-fx'), one('#view-done')]) {
  lock.observe(el, { attributes:true, attributeFilter:['open','class'] });
}
parent.onReady(window);
