import { t } from './i18n.js';
import { chestSVG, esc } from './critter.js';
import { TIERS } from './rewards.js';

// Back, Escape and the close button all remove 'open' immediately. Capture
// the clock in that turn, before the queued close event can add extra time.
export function onPracticeClose(dialog, finish) {
  let closedAt;
  const observer = new MutationObserver(() => {
    if (!dialog.open) closedAt = performance.now();
  });
  observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  dialog.onclose = () => {
    observer.disconnect();
    dialog.onclose = null;
    finish(closedAt);
  };
}

// Again reuses the controls. Only the current result can add a shortcut.
const results = new WeakMap();
export function clearScene(dialog) {
  results.delete(dialog);
  dialog.querySelector('.open-saved')?.remove();
  delete dialog.dataset.gift;
}

// The original practice scene, Done and Again stay in place. A chest is
// already safe on Home before the optional shortcut is shown.
export async function settle(dialog, detail) {
  // Back and Close can save a qualifying practice after its player has gone.
  // Retry that exact practice without attaching a shortcut to a different one.
  const controls = dialog?.querySelector('.br-controls');
  if (dialog) results.set(dialog, detail);
  const current = () => controls?.isConnected && dialog.open && results.get(dialog) === detail;
  detail.retry = () => {
    if (!detail.reward) settle(current() ? dialog : null, detail);
  };
  document.dispatchEvent(new CustomEvent('practice-complete', { detail }));
  await detail.saving;
  const r = detail.reward;
  // Done or Again may have already left this result while the save was queued.
  if (!r?.id || !current()) return;
  dialog.dataset.gift = 'saved';
  const open = document.createElement('button');
  open.className = 'open-saved';
  open.innerHTML = chestSVG(r.tier).replaceAll('chest-glow-g', 'restGlow') +
    '<span>' + esc(t('openNow')) + '</span>';
  open.setAttribute('aria-label', [TIERS[r.tier].label, t('savedForLater'), t('openNow')].join('. '));
  open.onclick = () => document.dispatchEvent(new CustomEvent('open-saved', {detail:r.id}));
  controls.append(open);
}
