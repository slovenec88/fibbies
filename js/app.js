import { arrangeFriends } from './camp.js';
import { rewardsHTML } from './trail.js';
import { drawChests, lightChests } from './challenge.js';
import { STRETCHES, CATEGORIES, ROUTINES, routineSeconds, routineLengths, buildTimeline, sideLabel, routinePlan } from './data.js';
import { setLandscape } from './landscape.js';
import { macro } from './garden.js';
import { closeCamera, afterCamera } from './camera.js';
import { launchControl, cancelFlight } from './launch.js';
import { createWorkouts } from './workouts.js';
import { guidancePicker, openBreathing, breathCues, canWindDown, windDownSeconds } from './breathing.js';
import { Figure } from './figure.js';
import { unlockAudio, sfx, fx, voiceGuide, haptics } from './audio.js';
import { wakeLock } from './wakelock.js';
import { Session, qualifies } from './session.js';
import { bankChest, peekBankedChest, openBankedChest, loadProfile, saveProfile, computeReward, regularDays, applyReward, dailyHabitat, todaysCats, counts, levelProgress, fmtBig, xpLabel, QUESTS, dailyBonus, TIERS } from './rewards.js';
import { formsHTML, albumHTML, loadAlbumImage } from './friends-ui.js';
import { fibbie, parseKey, countOf, awakeCount, mergeFibbies, MAX_STAGE } from './fibbies.js';
import { friendScene } from './friend-scene.js';
import { FLEX_TESTS, WEEK_DAYS, loadFlex, saveFlex, scoreOf, levelOf, cleanAnswer, imbalances, daysSinceLast, fmtDay, flexChartSVG, chartPoints } from './flex.js';
import { critterSVG, chestSVG, esc, stars } from './critter.js';
import { calmMode, calmMs, calmReveal } from './calm-motion.js';
import { playReward } from './reward-screen.js';

import { playMerge } from './merge-fx.js';
import { native, isNative } from './native.js';
import { t, LANGS, getLang, setLang, onLangChange, translateDom, numLocale } from './i18n.js';
import { readJSON, writeJSON, historySchema, favoritesSchema, saveSession, withProfileLock, savingProfile, onSaveFail, requestPersistence, makeBackupCode, readBackupCode, snapshotProgress, replaceProgress, xpOf } from './storage.js';
import { exerciseGuide, localizeContent } from './localize.js';
import { setupInstallPrompt } from './install.js';
import { setupPal, palTap, palContext, palWelcome, hidePalNote } from './pal.js';
import { APP_VERSION } from './version.js';

const $ = (s, r = document) => r.querySelector(s);
setupInstallPrompt();

// ---------- Storage ----------
// All reads and writes go through js/storage.js (unreadable data is rescued, failed writes reported).
const settingChecks = {
  theme: value => ['system', 'light', 'dark'].includes(value),
  calm: value => typeof value === 'boolean',
  shakeGuidance: value => ['voice', 'music', 'pings', 'silent'].includes(value),
  breathPace: value => value && typeof value === 'object' && !Array.isArray(value) &&
    Object.entries(value).every(([id, pace]) => ['slow', 'long', 'box', 'hum'].includes(id) && ['steady', 'slower'].includes(pace)),
  breathHum: value => ['petal', 'silent'].includes(value),
  breathGuidance: value => ['petal', 'voice', 'pings', 'silent'].includes(value),
  focusGuidance: value => ['pings', 'silent'].includes(value),
  voice: value => typeof value === 'boolean',
  lang: value => LANGS.some(l => l.id === value),
};
const settingsSchema = {
  valid: v => v && typeof v === 'object' && !Array.isArray(v) &&
    Object.entries(settingChecks).every(([key, valid]) => !(key in v) || valid(v[key])),
  recover: v => Object.fromEntries(Object.entries(settingChecks)
    .filter(([key, valid]) => valid(v?.[key])).map(([key]) => [key, v[key]])),
};
function readSettings() {
  const saved = readJSON('limber.settings', {}, settingsSchema);
  delete saved.shakeMusic;
  delete saved.breathSound;
  if (['pings', 'silent'].includes(saved.shakeGuidance)) saved.shakeGuidance = 'music';
  if (['voice', 'pings'].includes(saved.breathGuidance)) saved.breathGuidance = 'petal';
  delete saved.scale; // Older versions saved a global duration. Each new session starts at Standard.
  return saved;
}
const defaults = { theme: 'system', calm: false, voice: true, lang: getLang() };
const settings = { ...defaults, ...readSettings() };
// Retired preferences, including the old custom palette.
for (const k of ['sound', 'haptics', 'mode', 'hue', 'breathTimings']) delete settings[k];
// Session history. Streaks are counted from it, so keep plenty: 3000 entries is years of use (~250 KB).
const HISTORY_MAX = 3000;
const readLog = () => readJSON('limber.history', [], historySchema);
let log = readLog();

function applySettings() {
  voiceGuide.enabled = settings.voice;
  applyTheme();
  applyCalm();
}
function applyCalm() {
  const changed = document.documentElement.classList.contains('calm') !== settings.calm;
  document.documentElement.classList.toggle('calm', settings.calm);
  $('#set-calm').checked = settings.calm;
  if (changed || !$('#calm-friend').firstChild) {
    const zenny = fibbie('zenny');
    // The same little face wakes up and rests with the switch.
    if (!settings.calm) zenny.genome = { ...zenny.genome, eyes: 'round' };
    $('#calm-friend').innerHTML = critterSVG(zenny);
    document.dispatchEvent(new Event('calm-change'));
  }
}

const darkScheme = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const system = darkScheme.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = settings.theme === 'system' ? system : settings.theme;
  requestAnimationFrame(updateThemeColor);
}
function updateThemeColor() {
  const theme = $('meta[name="theme-color"]');
  // Resolve the surface color to rgb for <meta name="theme-color">
  const view = $('.view.active');
  if (view && view.id === 'view-done' && !calmMode() && !reducedMotion.matches) {
    theme.setAttribute('content', '#140e26');
    native.statusBar(true);
    return;
  }
  const opaque = (c) => c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);
  let c = view ? getComputedStyle(view).backgroundColor : '';
  if (!opaque(c)) c = getComputedStyle(document.body).backgroundColor;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  try {
    const x = cv.getContext('2d');
    if (!x) throw new Error('Canvas unavailable');
    x.fillStyle = c;
    x.fillRect(0, 0, 1, 1);
    const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
    theme.setAttribute('content', `rgb(${r},${g},${b})`);
    native.statusBar((r * 299 + g * 587 + b * 114) / 1000 < 128);
  } catch {
    // Some browsers restrict reading pixels or cannot allocate a canvas.
    theme.setAttribute('content', c);
    native.statusBar(document.documentElement.dataset.theme === 'dark');
  }
}
darkScheme.addEventListener?.('change', () => {
  if (settings.theme === 'system') applyTheme();
});

// ---------- Helpers ----------
const catOf = (id) => CATEGORIES.find((c) => c.id === id);
const routineById = (id) => ROUTINES.find((r) => r.id === id);
/** "5 stretches", or "5 exercises" for a strength routine. */
// HIIT repeats its moves round after round: count the different exercises, not the intervals.
const moveCount = (r) => (r.hiit ? new Set(r.items.map(([id]) => id)).size : r.items.length);
const movesText = (r, n = moveCount(r)) => t(r.cat === 'strength' ? 'exercises' : 'stretches', { n });
const durationBadge = seconds => `<span class="rc-dur">${Math.max(1, Math.round(seconds / 60))}<small>min</small></span>`;
const fmtTime = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// A day runs until 2 AM: a late-night session still counts for that day's bonus and streak,
// and everything starts fresh after that.
const DAY_ENDS_AT = 2; // hours after midnight
const dayKey = (at = new Date()) => {
  const d = new Date(at);
  if (d.getHours() < DAY_ENDS_AT) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const currentHabitat = () => dailyHabitat(dayKey());

const heroStretch = (r) => STRETCHES[r.hero || r.items[0][0]];

function staticFig(stretch, t = 0.5, opts) {
  const f = new Figure(stretch, opts);
  f.draw(t, Math.PI * t);
  f.fit();
  return f.svg;
}

// Animated figures registry (single rAF loop)
const animated = new Set();
let lastFrame = performance.now();
let framePending = false;
function wakeFigures() {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(frame);
  }
}
function frame(ts) {
  const dt = Math.min(0.1, (ts - lastFrame) / 1000);
  lastFrame = ts;
  framePending = false;
  if (!settingsView.hidden) return;
  let running = currentView === 'home' && !quietReturn && !calmMode() && drawChests(ts);
  for (const a of animated) {
    if (!a.fig.svg.isConnected) { animated.delete(a); continue; }
    if (a.paused?.() || a.fig.svg.closest('.view:not(.active)')) continue;
    running = true;
    a.time += dt * (a.speed || 1);
    if (a.until != null && a.time >= a.until) {
      a.time = a.until;
      a.onStop();
    }
    a.fig.animate(a.time);
  }
  if (running) wakeFigures();
}
function animate(fig, opts = {}) {
  const a = { fig, time: opts.offset || 0, ...opts };
  animated.add(a);
  wakeFigures();
  return a;
}

function streak(at = Date.now()) {
  const days = new Set(log.filter(counts).map((h) => h.day));
  let n = 0;
  const d = new Date(at);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function snackbar(msg) {
  const el = $('#snackbar');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(snackbar.t);
  snackbar.t = setTimeout(() => el.classList.remove('show'), 2600);
}

// Returning players can start a workout before the one-time level notice appears.
// Wait for an unobstructed home screen, including after a direct link to a routine.
let levelNoticePending = false;
function showLevelNotice() {
  if (quietReturn || !levelNoticePending || currentView !== 'home' || document.hidden || !safeToReload()) return;
  levelNoticePending = false;
  try { localStorage.setItem('limber.levels-v2', '1'); } catch { /* device storage unavailable */ }
  snackbar(t('levelsRebalanced'));
}

// Decorative motion must never interrupt a tap or its history update.
function playEffect(el, frames, options) {
  try { return el.animate(frames, options); }
  catch { /* The content is already in its final state. */ }
}

// Keep the surrounding controls still when content changes in place.
function revealChange(el) {
  if (calmMode()) return calmReveal(el);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  return playEffect(el, [{ opacity: .45, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'ease-out' });
}

// ---------- Ripple ----------
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let ripple;
function stopRipple() {
  if (!ripple) return;
  ripple.effect.cancel();
  ripple.wave.remove();
  ripple = null;
}
document.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || reducedMotion.matches || calmMode()) return;
  const host = e.target.closest('.ripple');
  if (!host || host.matches(':disabled, [aria-disabled=true]')) return;
  const r = host.getBoundingClientRect();
  stopRipple();
  // Travel from the finger to the centre as the wave expands. One diagonal
  // covers every corner, even for an edge tap on a wide settings row.
  const size = Math.ceil(Math.hypot(r.width, r.height));
  const x = e.clientX - r.left - r.width / 2;
  const y = e.clientY - r.top - r.height / 2;
  const wave = document.createElement('span');
  wave.className = 'ripple-wave';
  wave.style.width = wave.style.height = size + 'px';
  host.appendChild(wave);
  const effect = playEffect(wave, [
    { transform: `translate(${x}px, ${y}px) scale(${Math.min(.25, 20 / size)})`, opacity: .14, easing: 'cubic-bezier(.25,0,.2,1)' },
    { opacity: .14, offset: .3, easing: 'ease-out' },
    { transform: 'translate(0, 0) scale(1)', opacity: 0 },
  ], { duration: 360 });
  if (!effect) return wave.remove();
  ripple = { effect, wave, pointer: e.pointerId };
  effect.onfinish = effect.oncancel = () => {
    wave.remove();
    if (ripple?.effect === effect) ripple = null;
  };
}, { passive: true });
document.addEventListener('pointercancel', e => {
  if (ripple?.pointer === e.pointerId) stopRipple();
});

// ---------- Views ----------
let currentView = null;
let quietReturn = false;
let pendingReload = false; // a new app version is waiting for a safe moment to load
// Nothing in progress that a reload would lose: a session, the chest show, or any open sheet or dialog.
const safeToReload = () => settingsView.hidden && !session && !rewardPlayer && !savingProfile()
  && !$('#breathe').onclose && !document.querySelector('dialog[open]');
// Scroll position of each screen (by URL), so Back returns to where you were instead of the top.
// New screens opened by a tap still start at the top.
const scrollMemory = new Map();
const homeScroll = $('#home-scroll');
// Browsers can tab to rows behind sticky controls, even with scroll margins.
// Check after native focus scrolling and leave touch and mouse scrolling alone.
document.addEventListener('focusin', ({ target }) => {
  const list = target.closest('#finder');
  if (!list && !target.matches('#view-detail :is(.move-row, .lengths button, input, #closing-guide button)')) return;
  if (list && (target.closest('.finderTop') || catalog.dataset.home === 'yes')) return;
  requestAnimationFrame(() => {
    if (!target.matches(':focus-visible')) return;
    const row = target.getBoundingClientRect();
    if (list) {
      const top = $('.finderTop', list).getBoundingClientRect().bottom + 5;
      if (row.top < top) homeScroll.scrollTop += row.top - top;
    } else {
      const bottom = $('.start-bar').getBoundingClientRect().top - 5;
      if (row.bottom > bottom) window.scrollBy(0, Math.min(row.top, row.bottom - bottom));
    }
  });
});
const scrollPosition = () => currentView === 'home' ? homeScroll.scrollTop : window.scrollY;
let shownHash = null;
let previewOrigin;
let backNav = false; // set while handling a Back (popstate) navigation
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let viewTransition;
function show(name) {
  if (shownHash != null && currentView && currentView !== 'player') scrollMemory.set(shownHash, scrollPosition());
  const target = location.hash || '#/';
  const restoreTo = backNav ? scrollMemory.get(target) : target === shownHash ? scrollPosition() : undefined;
  const returnFocus = backNav && currentView === 'detail' ? previewOrigin : null;
  shownHash = target;
  // An older async swap must not hide a workout launched before it ran.
  viewTransition?.skipTransition();
  viewTransition = null;
  const swap = () => {
    if (shownHash !== target) return;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === name));
    if (currentView === 'home' && name !== 'home') {
      stopTabMotion();
      hidePalNote();
    }
    currentView = name;
    wakeFigures();
    if (name === 'home' && levelNoticePending) setTimeout(showLevelNotice, 1200);
    if (name === 'player') $('#snackbar').classList.remove('show');
    if (name === 'home') {
      homeScroll.scrollTop = restoreTo ?? 0;
      if (returnFocus) $(returnFocus)?.focus({ preventScroll: true });
      previewOrigin = null;
    } else if (restoreTo != null) window.scrollTo(0, restoreTo);
    else if (name !== 'player') window.scrollTo(0, 0);
    updateThemeColor();
  };
  // The launch animates the actual landscape, so swap to the player synchronously.
  if (name !== 'player') {
    closeCamera();
    cancelFlight();
  }
  if (!calmMode() && !quietReturn && name !== 'player' && document.startViewTransition && currentView && currentView !== name) {
    const vt = document.startViewTransition(swap);
    vt.ready?.catch(() => {});
    viewTransition = vt;
    vt.finished?.catch(() => {}).then(() => {
      if (viewTransition === vt) viewTransition = null;
    });
    vt.updateCallbackDone?.catch(() => {});
  } else {
    const changed = currentView && currentView !== name;
    swap();
    if (changed && calmMode() && name !== 'player' && !quietReturn) calmReveal($('.view.active'));
  }
}

// ---------- Home ----------
let homeDay = null; // the day the home screen was drawn for
let homeStale = false;
let dayTimer;
// Refresh the daily habitat and bonus after 2 AM. Chest progress carries forward.
function refreshIfNewDay() {
  if (currentView === 'detail') {
    // Keep the selected length, wind-down and any gesture in progress.
    const habitat = currentHabitat();
    const hero = $('#view-detail .detail-hero');
    if (hero.dataset.zen !== habitat) {
      detailLandscape(hero, habitat);
    }
    if (movePreview.open && movePreviewFig.dataset.zen !== habitat) setLandscape(movePreviewFig, habitat);
    scheduleDayRefresh();
  } else if ($('#breathe[open][data-state=setup]')) {
    // Refresh the preview in place. A practice that has started keeps its habitat.
    setLandscape($('#breathe .br-scene'), currentHabitat(), $('#breathe .br-card'));
    scheduleDayRefresh();
  } else if (currentView === 'home' && homeDay !== dayKey()) {
    if (!document.querySelector('dialog[open]')) renderHome();
    else if (homeSheet.open) {
      // The visible habitat stays tappable until close, but today's bonus resets now.
      refreshOpenProgress();
      scheduleDayRefresh();
    }
  }
}
function scheduleDayRefresh() {
  clearTimeout(dayTimer);
  const next = new Date();
  if (next.getHours() >= DAY_ENDS_AT) next.setDate(next.getDate() + 1);
  next.setHours(DAY_ENDS_AT, 0, 0, 0);
  dayTimer = setTimeout(refreshIfNewDay, next.getTime() - Date.now() + 100);
}
function renderHome({ keepFinder = false } = {}) {
  homeStale = false;
  homeDay = dayKey();
  scheduleDayRefresh();
  const profile = loadProfile(log);
  renderProgress(profile);
  renderMine();
  if (!albumPage.hidden) renderAlbum(profile);
  renderFlexCard();

  if (!keepFinder) workouts.render();
}

/** Days with a session this week (Monday first). */
function daysThisWeek() {
  const days = new Set(log.filter(counts).map((x) => x.day));
  const monday = new Date(dayKey() + 'T12:00:00');
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    if (days.has(dayKey(d))) n++;
  }
  return n;
}

const todayOrder = (day = dayKey()) => [...todaysCats(log, day)].filter((c) => QUESTS.some((q) => q.cat === c));
const homeSheet = $('#sheet-home');
homeSheet.addEventListener('close', () => {
  if (!homeSheet.open) {
    homeSheet.replaceChildren();
  }
});
function showHomeSheet(title, content, opener = '', subtitle = '') {
  homeSheet.dataset.opener = opener;
  const heading = `<h2 id="home-sheet-title" class="sheet-title">${esc(title)}${subtitle ? `<span>${esc(subtitle)}</span>` : ''}</h2>`;
  const body = opener === '#prize'
    ? `<button class="sheet-done icon-btn" aria-label="${esc(t('close'))}"><span class="ms" aria-hidden="true">close</span></button>${content}`
    : `${content}<button class="btn tonal sheet-done">${t('close')}</button>`;
  homeSheet.innerHTML = `<div class="sheet-handle"></div>${heading}${body}`;
  $('.sheet-done', homeSheet).onclick = () => homeSheet.close();
  if (homeSheet.open) $('.sheet-done', homeSheet).focus({ preventScroll: true });
  else {
    homeSheet.showModal();
    homeSheet.scrollTop = 0;
  }
}

const catalog = $('#catalog');
const workouts = createWorkouts({
  catalog, homeScroll, navigationChanged() { hidePalNote(); syncHomeHistory(); },
  settings, saveSetting, beginQuietReturn, currentHabitat, durationBadge, movesText, heroStretch, staticFig,
  animate, wakeFigures, revealChange: revealTabList, paused: () => calmMode() || quietReturn || document.querySelector('dialog[open]'),
});
const albumPage = $('#album');
const tabs = [...document.querySelectorAll('[data-panel]')];
const position = {};
setupPal();
$('[data-panel=album] .tab-art').innerHTML = ['hippy','zenny'].map(sp =>
  `<span class="album-buddy" data-species="${sp}">${critterSVG(fibbie(sp))}</span>`).join('');
document.addEventListener('quiet-home', () => {
  workouts.reset();
  workouts.render();
  homeScroll.scrollTop = 0;
  if (currentView === 'detail') return returnHome();
  syncHomeHistory();
  if (calmMode()) calmReveal($('#progress-card'));
});
document.addEventListener('calm-change', () => {
  stopTabMotion();
  if (calmMode()) hidePalNote();
  wakeFigures();
});
// Workouts and Album share a scroller. A quick filter tap during its
// entrance already fades with it, so don't dim the results a second time.
let tabMotion;
function setTabMotion(effect) {
  tabMotion?.cancel();
  tabMotion = effect;
  // Release the animated list even if a refresh replaces it before we leave.
  if (effect) effect.onfinish = () => {
    if (tabMotion === effect) tabMotion = null;
  };
}
function revealTabList(el) {
  if (tabMotion?.playState === 'running' && tabMotion.effect?.target === homeScroll) return;
  setTabMotion(revealChange(el));
}
function fadeTab(panel) {
  if (quietReturn || document.hidden || reducedMotion.matches) return setTabMotion(null);
  const calm = calmMode();
  setTabMotion(playEffect(panel, { opacity: [calm ? .75 : .35, 1] }, {
    duration: calm ? calmMs() : 240, easing: 'ease-out',
  }));
}
// Cancel only the selection gesture, leaving the mascot's idle CSS alone.
const tabGestures = [];
function stopTabGestures() {
  for (const effect of tabGestures) effect?.cancel();
  tabGestures.length = 0;
  settingsButton.classList.remove('nudging');
}
function stopTabMotion() {
  stopRipple();
  setTabMotion(null);
  stopTabGestures();
}
function animateTab(tab) {
  stopTabGestures();
  if (reducedMotion.matches) return;
  const art = $('.tab-art', tab);
  if (calmMode()) {
    tabGestures.push(calmReveal(art));
  } else if (tab.dataset.panel === 'today') {
    tabGestures.push(playEffect($('.nav-pal', art), {
      transform: ['none','scale(1.16,.78)','translateY(-8px) rotate(9deg) scale(.93,1.08)','translateY(-6px) rotate(-8deg)','scale(1.09,.92)','none'],
    }, { duration: 580, easing: 'ease-in-out' }));
  } else if (tab.dataset.panel === 'settings') {
    void tab.offsetWidth;
    tab.classList.add('nudging');
  } else {
    // Lean together, hold, then settle. Zenny follows Hippy a beat later.
    art.querySelectorAll('.album-buddy svg').forEach((buddy, i) => {
      const dir = i ? -1 : 1;
      const lean = `translateX(${2*dir}px) rotate(${8*dir}deg) scale(1.03,.96)`;
      tabGestures.push(playEffect(buddy, {
        transform: ['none', `rotate(${-9*dir}deg)`, lean, lean, `rotate(${-3*dir}deg)`, 'none'],
        offset: [0, .18, .46, .63, .83, 1],
        easing: 'ease-in-out',
      }, { duration: 780, delay: i * 105 }));
    });
  }
}
function showTab(next) {
  stopRipple();
  hidePalNote();
  if (next !== 'album') visitMerges.clear();
  const active=$('[data-panel][aria-current]');
  const fromSettings = active === settingsButton;
  const toSettings = next === 'settings';
  if (currentView === 'home') {
    position[active.dataset.panel] = (fromSettings ? settingsScroll : homeScroll).scrollTop;
  }
  if (fromSettings && !toSettings) {
    settingsView.hidden = true;
    document.body.append(settingsView);
    homeScroll.hidden = false;
    // Keep an unchanged catalog mounted. Rebuilding every figure on a
    // Settings exit stalls the first frame, even when going to Album.
    if (homeStale || homeDay !== dayKey()) renderHome();
    wakeFigures();
  }
  if (toSettings) {
    if (!fromSettings) {
      previousTab = active.dataset.panel;
      homeScroll.hidden = true;
      homeScroll.after(settingsView);
      prepareSettings(position.settings);
    } else settingsScroll.scrollTop = 0;
  }
  catalog.hidden = $('.footnote').hidden = next !== 'today';
  albumPage.hidden = next !== 'album';
  const scroll = active.dataset.panel === next ? 0 : position[next] || 0;
  if (!albumPage.hidden) {
    if (pendingCatch) albumFilter = pendingCatch.classic ? 'original' : 'wild';
    renderAlbum(undefined, pendingCatch ? 0 : scroll);
  } else {
    albumImages.disconnect();
    albumBody.replaceChildren();
  }
  for(const tab of tabs){
    if(tab.dataset.panel===next)tab.setAttribute('aria-current','page');
    else tab.removeAttribute('aria-current');
    if(tab.dataset.panel===next)animateTab(tab);
  }
  if (next === 'today') homeScroll.scrollTop = scroll;
  if (active.dataset.panel !== next) fadeTab(toSettings ? settingsView : homeScroll);
  syncHomeHistory();
  if (next === 'album' && pendingCatch) {
    // A catch can belong to yesterday's habitat if the workout crossed 02:00.
    const tile = $('#album-body [data-fib^="' + pendingCatch.sp + '@"]');
    pendingCatch = null;
    if (tile) {
      tile.classList.add('caught');
      tile.scrollIntoView({ block: 'nearest' });
      fillVisibleAlbumImages();
    }
  }
}
let palTaps = 0;
for (const tab of tabs) tab.onclick = () => {
  if (tab.dataset.panel !== 'today' || !tab.hasAttribute('aria-current')) {
    showTab(tab.dataset.panel);
    return;
  }
  if (workouts.group || workouts.searching) {
    workouts.reset();
    workouts.render();
    homeScroll.scrollTop = 0;
    syncHomeHistory();
    return;
  }
  refreshIfNewDay();
  if (!calmMode()) { unlockAudio(); fx.knotTap(palTaps++); haptics.buzz(8); }
  animateTab(tab);
  palTap();
};
function team(profile) {
  const keys = [];
  for (let i = profile.fibs.length - 1; i >= 0 && keys.length < 4; i--) {
    const { k } = profile.fibs[i];
    if (!keys.includes(k)) keys.push(k);
  }
  if (!keys.length) return '<button class="wild" aria-label="' + esc(t('openAlbum')) + '">' + critterSVG(fibbie('hippy')) + '</button>';
  return keys.map((k,i) => {
    const { sp,stage } = parseKey(k);
    const f = fibbie(sp,stage);
    const sleeping = profile.fibs.some(copy => copy.k === k && copy.sleeping);
    const label = sleeping ? f.name + ' · ' + t('friendSleeping') : f.name;
    return `<button data-fib="${esc(k)}" aria-label="${esc(label)}" aria-haspopup="dialog" style="--delay:-${i * .8}s">${critterSVG(f, {sleeping})}</button>`;
  }).join('');
}

// Pause only the two close-ups when they scroll away. A new render replaces
// their DOM, so stop observing the detached artwork before replacing it.
const sceneryVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('offscreen', !entry.isIntersecting);
});
function renderProgress(p) {
  const lp = levelProgress(p.xp);
  const st = streak();
  const place = dailyHabitat(homeDay);

  const waiting = p.pendingChests || [];
  const chest = chestSVG(waiting[0]?.tier ?? p.chestTrail.length % TIERS.length).replaceAll('chest-glow-g', 'homeGlow');
  const previous = $('.meadow .world');
  if (previous) sceneryVisibility.unobserve(previous);
  $('#progress-card').innerHTML = `
    <div class="meadow" data-place="${place}">
      ${macro(place, 'meadow')}
      <button id="stats" aria-haspopup="dialog" aria-label="${st} ${t('statStreak',{n:st})} · ${t('level',{n:lp.level})}">
        <span class="ms filled" aria-hidden="true">local_fire_department</span>${st}<span class="lvtag">${t('level',{n:lp.level})}</span>
      </button>
      <div class="camp">${team(p)}
        <button id="prize" aria-haspopup="dialog" aria-label="${esc(t('todayChests'))}${waiting.length ? ' · '+esc(t('waitingChests'))+' '+waiting.length : ''}"><span class="treasure">${chest}</span>${waiting.length ? '<b class="bank-count">'+waiting.length+'</b>' : ''}</button>
      </div>
    </div>`;
  sceneryVisibility.observe($('.meadow .world'));
  arrangeFriends($('.camp'));
  $('.camp .wild')?.addEventListener('click',()=>showTab('album'));
  palContext(todayOrder().length, lp);
  $('#prize').onclick = () => {
    refreshIfNewDay();
    showRewards(loadProfile(log));
  };
  $('#stats').onclick = () => {
    refreshIfNewDay();
    showStats(loadProfile(log));
  };
}

function showStats(p) {
  const lp = levelProgress(p.xp);
  const bonus = `${t('todayBonus')} ×${fmtX(dailyBonus(todaysCats(log, dayKey())))}`;
  showHomeSheet(
    t('level', { n: lp.level }),
    `
    <p>${t('days', { n: streak() })} · ${t('thisWeek', { n: daysThisWeek() })}</p>
    <p>${t('fibersStretched', { x: fmtBig(p.fibers) })}</p>
    <div class="pc-bar"><i style="width:${lp.frac * 100}%"></i></div>
    <p>${xpLabel(lp)}</p><p>${bonus}</p>`, '#stats',
  );
}

function showRewards(profile) {
  const day = dayKey();
  const queue = profile.pendingChests;
  const bonus = fmtX(dailyBonus(todaysCats(log, day)));
  const place = homeSheet.open ? $('.trail-note', homeSheet).dataset.place : undefined;
  const content = rewardsHTML(profile, log, day, bonus, place);
  const subtitle = t('savedChests', { n: queue.length });
  if (homeSheet.open) {
    // A queued save finished while the player was reading Rewards. Keep the
    // habitat, help disclosure and sheet in place, including keyboard focus.
    const fresh = document.createElement('template');
    fresh.innerHTML = content;
    const tier = $('.chest-row:focus .chest-art', homeSheet)?.dataset.tier;
    const top = homeSheet.scrollTop;
    $('.sheet-title', homeSheet).firstChild.textContent = t('todayChests');
    $('.sheet-title span', homeSheet).textContent = subtitle;
    $('.sheet-done', homeSheet).setAttribute('aria-label', t('close'));
    $('.reward-tips summary', homeSheet).firstChild.textContent = t('rewardHelp');
    for (const selector of ['.daily-chests', '.trail-local', '.trail-text', '.daily-bonus',
      '.bonus-groups', '.reward-tips > p', '.reward-tips details p', '.reward-rules']) {
      $(selector, homeSheet).replaceWith($(selector, fresh.content));
    }
    if (tier) {
      const row = $(`.chest-art[data-tier="${tier}"]`, homeSheet).closest('button');
      (row || $('.sheet-done', homeSheet)).focus({ preventScroll: true });
    }
    homeSheet.scrollTop = top;
  } else {
    showHomeSheet(t('todayChests'), content, '#prize', subtitle);
    setupRewardHelp();
  }
  for (const button of homeSheet.querySelectorAll('[data-saved]')) {
    button.onclick = () => openSaved(queue[Number(button.dataset.saved)].id);
  }
  if (!calmMode()) lightChests(homeSheet);
  wakeFigures();
}

function refreshOpenProgress() {
  if (!homeSheet.open) return;
  if (homeSheet.dataset.opener === '#prize') showRewards(loadProfile(log));
  if (homeSheet.dataset.opener === '#stats') showStats(loadProfile(log));
}

function setupRewardHelp() {
  $('.trail-note', homeSheet).onclick = (event) => {
    const place = event.currentTarget.dataset.place;
    homeSheet.close();
    refreshIfNewDay();
    // A habitat visit opens today's Originals even if the latest catch was wild.
    pendingCatch = null;
    albumFilter = 'original';
    position.album = 0;
    showTab('album');
    // If the day rolled over while the sheet was open, visit the habitat
    // the player actually tapped, even though it no longer comes first.
    const region = $('#album-body [data-region="' + place + '"]');
    if (place !== currentHabitat()) {
      region.scrollIntoView({ block: 'start' });
      fillVisibleAlbumImages();
    }
    const heading = $('h3', region);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  };
  const tips = $('.reward-tips details', homeSheet);
  tips.ontoggle = () => {
    if (!tips.open || !tips.isConnected) return;
    const { top, bottom } = tips.getBoundingClientRect();
    const bounds = homeSheet.getBoundingClientRect();
    if (bottom > bounds.bottom - 16) homeSheet.scrollBy({
      top: Math.min(bottom - bounds.bottom + 18, top - bounds.top - 8),
      behavior: calmMode() || reducedMotion.matches ? 'instant' : 'smooth',
    });
  };
}

const readPins = () => {
  const pins = readJSON('limber.favorites', [], favoritesSchema);
  return new Set(pins.filter(routineById));
};
function syncFavoriteButtons(pins) {
  for (const button of document.querySelectorAll('[data-fav]')) {
    const pinned = pins.has(button.dataset.fav);
    button.setAttribute('aria-pressed', pinned);
    button.firstElementChild.classList.toggle('filled', pinned);
  }
}
function favoriteButton(r, pins, detail = false) {
  const pinned = pins.has(r.id);
  return `<button ${detail ? 'id="pin-detail"' : ''} class="heart" data-fav="${r.id}" aria-pressed="${pinned}" aria-label="${esc(t('favorites') + ' · ' + r.title)}"><span aria-hidden="true" class="ms ${pinned ? 'filled' : ''}">favorite</span></button>`;
}
function mineRow(r, pins, { date = '', recordedSecs = null } = {}) {
  const practice = r.cat === 'breath';
  const target = practice ? `data-breath="${r.id}" aria-haspopup="dialog"` : `data-open="${r.id}"`;
  const figure = practice ? critterSVG(fibbie('zenny', 1)) : staticFig(heroStretch(r), 0.58).outerHTML;
  return `<div class="mine-row" data-hue style="--h:${r.hue ?? 'var(--breath-h)'}">
    <button class="mine-link" ${target}><span class="mine-fig" aria-hidden="true">${figure}</span>
    <span><b>${esc(r.title)}</b><small>${esc(date || catOf(r.cat).label)} · ${fmtTime(recordedSecs ?? r.duration ?? routineSeconds(r))}</small></span></button>${practice ? '' : favoriteButton(r, pins)}</div>`;
}
function renderMine() {
  const pins = readPins();
  const entries = new Map(workouts.all().map(r => [r.id, r]));
  const inHistory = h => counts(h) && entries.has(h.id);
  const recent = log.findLast(inHistory);
  const saved = [...pins].filter(id => id !== recent?.id);
  $('#mine').innerHTML = `
    ${recent ? `<div class="home-title"><h2>${t('lastWorkout')}</h2><button id="past" class="home-link" aria-haspopup="dialog">${t('historyTitle')}</button></div>
      <div class="routine-list last-list"></div>` : ''}
    <div class="home-title"><h2>${t('savedTitle')}</h2>
      <button id="pickFav" class="home-link" aria-haspopup="dialog">${t(pins.size ? 'editSaved' : 'addSaved')}</button></div>
    <div class="routine-list pins-list"></div>`;
  if (recent) $('.last-list').append(workouts.savedCard(entries.get(recent.id)));
  for (const id of saved) $('.pins-list').append(workouts.savedCard(routineById(id)));
  $('#pickFav').onclick = () => showHomeSheet(t('favorites'),
    ROUTINES.map((r) => mineRow(r, pins)).join(''), '#pickFav');
  if ($('#past')) $('#past').onclick = () => {
    const history = log.filter(inHistory).reverse();
    showHomeSheet(t('historyTitle'), `<button class="btn tonal" id="more-history">${t('moreHistory')}</button>`, '#past');
    const more = $('#more-history');
    more.onclick = () => {
      const current = readPins();
      more.insertAdjacentHTML('beforebegin', history.splice(0, 50)
        .map((h) => mineRow(entries.get(h.id), current, { date: fmtDay(h.day), recordedSecs: h.secs })).join(''));
      if (!history.length) more.remove();
    };
    more.onclick();
  };
}

let xFmt = null;
const fmtX = (x) => (xFmt ||= new Intl.NumberFormat(numLocale(), { maximumFractionDigits: 2 })).format(x);
onLangChange(() => { xFmt = null; });
// Keep automatic home effects out of the return from a quiet session.

function beginQuietReturn() {
  quietReturn = true;
  $('#app').classList.add('quiet-return');
}
function endQuietReturn() {
  quietReturn = false;
  $('#app').classList.remove('quiet-return');
  wakeFigures();
}
function resumeInteraction() {
  if (quietReturn && currentView !== 'player' && !$('#breathe').open) endQuietReturn();
}
document.addEventListener('pointerdown', resumeInteraction, true);
document.addEventListener('keydown', resumeInteraction, true);
// ---------- Fibbie sheet: details + merging ----------
const fibSheet = $('#sheet-fib');
let fibKey = null;
let merging = false;
const visitMerges = new Set();
const justWoke = new Map();
const sceneFriends = friendScene(fibSheet, () => !merging);
function openFib(key) {
  fibKey = key;
  renderFib();
  if (!fibSheet.open) {
    fibSheet.showModal();
    fibSheet.scrollTop = 0;
    sceneFriends.idle(1200 + Math.random() * 1300);
  }
}
function renderFib(born = false, p = loadProfile()) {
  const { sp, stage } = parseKey(fibKey);
  const f = fibbie(sp, stage);
  const mineral = f.habitat === 'cave' && t('minerals')[sp];
  const n = countOf(p, fibKey);
  const awake = awakeCount(p, fibKey);
  const next = stage < MAX_STAGE ? fibbie(sp, stage + 1) : null;
  const knowNext = next && p.dex[next.key];
  const ready = next && awake >= 2;
  const sleeping = n > awake;
  const waking = !sleeping && n > 0 ? justWoke.get(fibKey) : 0;
  justWoke.delete(fibKey);
  fibSheet.dataset.habitat = f.habitat;
  $('#fib-close').classList.toggle('filled', !ready);
  $('#fib-close').classList.toggle('text', !!ready);
  const copy = index => `<div class="fs-mini${awake < index ? ' missing' : ''}">${critterSVG(f)}</div>`;
  // The species keeps its home across all forms, independently of today's drop bonus.
  const scene = $('.fs-stage', fibSheet);
  if ($('.world', scene)?.dataset.region !== f.habitat) {
    $('.world', scene)?.remove();
    scene.insertAdjacentHTML('afterbegin', macro(f.habitat, 'album'));
  }
  sceneFriends.show(f, { n, awake, born, waking });
  $('#fib-info').innerHTML = `
    <h2 class="fs-name" id="friend-name">${esc(f.name)}</h2>
    <div class="fs-chips"><span class="rar-chip" data-r="${f.rarity}">${esc(f.rarityLabel)}</span>${mineral ? `<span class="fs-mineral">${esc(mineral)}</span>` : ''}${stars(stage)}</div>
    <p class="fs-blurb">${esc(f.blurb)}</p>
    ${next && (ready || sleeping) ? '' : next ? `<div class="fs-evo">
      <div class="fs-pair" aria-hidden="true">${copy(1)}<b>+</b>${copy(2)}
        <span class="ms">arrow_forward</span>
        <div class="fs-mini result">${critterSVG(next, { className: knowNext ? '' : 'sil' })}${knowNext ? '' : '<b>?</b>'}</div>
      </div>
      <div class="fs-status"><strong>${t('nextForm', { n: stage + 1 })} · ${Math.min(n, 2)}/2</strong>
        ${n ? t('needOne') : t('friendsMerged')}
      </div>
    </div>` : `<div class="fs-max"><span aria-hidden="true" class="ms filled">workspace_premium</span>${t('maxEvo')}</div>`}
    <div class="fs-progress"><b>${t('stageN', { n: stage })}</b><span class="fs-owned">${t('owned', { n })}</span></div>
    ${formsHTML(p, sp, stage)}
    ${ready ? `<button class="btn filled ripple fs-merge" id="fs-merge"><span aria-hidden="true" class="ms filled">auto_awesome</span>${t('merge')}</button>` : ''}`;
  const mb = $('#fs-merge');
  if (mb) mb.onclick = doMerge;
}
async function doMerge() {
  if (merging) return;
  const key = fibKey;
  const { sp, stage } = parseKey(key);
  const profile = loadProfile();
  if (awakeCount(profile, key) < 2 || stage >= MAX_STAGE) {
    // Another tab may have merged the pair before its storage event arrived.
    renderFib(false, profile);
    return;
  }
  merging = true;
  sceneFriends.stop();
  try {
    await runMerge(key, sp, stage);
  } finally {
    merging = false;
    sceneFriends.idle();
  }
}
async function runMerge(key, sp, stage) {
  if (!calmMode()) unlockAudio();
  const f = fibbie(sp, stage);
  $('#fs-merge').disabled = true;
  let failed = false;
  const bonus = !albumPage.hidden && !visitMerges.has(sp) ? Math.min(2, visitMerges.size) : 0;
  const merged = await playMerge($('#merge-fx'), f, fibbie(sp, stage + 1), () => {
    const p = loadProfile();
    const res = mergeFibbies(p, key);
    if (!res) return false;
    if (!saveProfile(p)) { failed = true; return false; }
    if (!albumPage.hidden) visitMerges.add(sp);
    fibKey = res.key;
    return true;
  }, bonus);
  if (!merged) {
    renderFib();
    if (failed) retrySave(doMerge);
    else if (fibSheet.open) ($('#fs-merge') || $('#fib-close')).focus({ preventScroll: true });
    return;
  }
  const profile = loadProfile(log);
  renderFib(true, profile);
  fibSheet.scrollTop = 0;
  if (fibSheet.open) ($('.fs-stage button.asleep', fibSheet) || $('#fib-close')).focus({ preventScroll: true });
  if (!albumPage.hidden) renderAlbum(profile);
  if (currentView === 'home') renderProgress(profile);
}
$('#fib-close').onclick = () => { if (!merging) fibSheet.close(); };
fibSheet.addEventListener('close', () => {
  if (fibSheet.open) return;
  sceneFriends.clear();
  $('.fs-stage .world', fibSheet)?.remove();
  $('#fib-info').replaceChildren();
});
fibSheet.addEventListener('cancel', (e) => { if (merging) e.preventDefault(); });

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fib]');
  if (!b || merging) return;
  const browsing = fibSheet.open;
  openFib(b.dataset.fib);
  if (browsing) $('.fs-forms [aria-pressed=true]')?.focus({ preventScroll: true });
});

// ---------- Fibbie album ----------

let albumFilter = 'original';
let pendingCatch = null;
const albumBody = $('#album-body');
// Native lazy loading still decodes inline SVG URLs far below the fold.
// Only start those images when they approach the scroll viewport.
const albumImages = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || !target.isConnected || target.hasAttribute('src')) continue;
    albumImages.unobserve(target);
    loadAlbumImage(target);
  }
}, { root: homeScroll, rootMargin: '120px 0px' });
// The number of visible rows varies with screen size, language and scroll.
// Batch the reads before assigning sources so we only lay out the grid once.
function fillVisibleAlbumImages() {
  const viewport = homeScroll.getBoundingClientRect();
  const visible = [];
  for (const img of albumBody.querySelectorAll('img:not([src])')) {
    const rect = img.getBoundingClientRect();
    if (rect.top >= viewport.bottom) break;
    if (rect.bottom > viewport.top) visible.push(img);
  }
  for (const img of visible) {
    albumImages.unobserve(img);
    loadAlbumImage(img);
  }
}
function renderAlbum(profile = loadProfile(), scroll) {
  albumImages.disconnect();
  const { summary, pairs, results } = albumHTML(profile, albumFilter, currentHabitat(), pendingCatch?.sp);
  // Keep the filter buttons mounted so their focus and press feedback survive.
  $('.friends-stats').textContent = summary;
  $('#pair-count').textContent = pairs ? ' · ' + pairs : '';
  for (const button of albumPage.querySelectorAll('[data-friends-filter]')) {
    button.setAttribute('aria-pressed', button.dataset.friendsFilter === albumFilter);
  }
  albumBody.innerHTML = results;
  if (scroll != null) homeScroll.scrollTop = scroll;
  fillVisibleAlbumImages();
  albumBody.querySelectorAll('img:not([src])').forEach(img => albumImages.observe(img));
}
$('.friends-filters').onclick = (e) => {
  const control = e.target.closest('[data-friends-filter]');
  if (!control || control.getAttribute('aria-pressed') === 'true') return;
  albumFilter = control.dataset.friendsFilter;
  renderAlbum(undefined, 0);
  revealTabList($('#album-body .friends-results'));
  control.focus({ preventScroll: true });
};

// ---------- Weekly flexibility check ----------
const flexSheet = $('#sheet-flex');
let flexPick = {}; // test id -> level, or [left, right] (either may still be null) for two-sided tests
const answered = (x) => (x.side ? Array.isArray(flexPick[x.id]) && flexPick[x.id].every((v) => v != null) : flexPick[x.id] != null);
let flexSaved = false;
let flexStep = 0; // -1 shows saved results, one past the last test reviews the answers
function goFlex(step) {
  const forward = step > flexStep;
  flexStep = step;
  renderFlex();
  flexSheet.scrollTop = 0;
  const body = $('#flex-body');
  body.focus({ preventScroll: true });
  if (calmMode()) return calmReveal(body);
  if (!reducedMotion.matches) {
    body.getAnimations().forEach(a => a.cancel());
    body.animate([{ opacity: .5, transform: `translateX(${forward ? 12 : -12}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
function flexReview() {
  return `<h3>${t('reviewAnswers')}</h3>` + FLEX_TESTS.map((x, i) => {
    const { name, levels } = t('flexTests')[x.id];
    const v = flexPick[x.id];
    const answer = x.side ? `${t('flexLeft')}: ${esc(levels[v[0]])}<br>${t('flexRight')}: ${esc(levels[v[1]])}` : esc(levels[v]);
    return `<button class="flex-edit ripple" data-step="${i}"><span><b>${esc(name)}</b><br>${answer}</span><span class="ms" aria-hidden="true">chevron_right</span></button>`;
  }).join('');
}
function renderFlexCard() {
  const list = loadFlex();
  const since = daysSinceLast(list, dayKey());
  const due = since == null || since >= WEEK_DAYS;
  const last = list[list.length - 1];
  const sub = since == null ? t('flexFirst') : due ? t('flexDue') : t('flexNext', { n: WEEK_DAYS - since });
  $('#flex-card').classList.toggle('due', due);
  $('#flex-card').innerHTML = `
    <span class="fx-text"><b>${t('flexTitle')}</b><small>${esc(sub)}</small></span>
    ${last ? `<span class="fx-score"><b>${scoreOf(last)}</b>${list.length > 1 ? flexChartSVG(list, { w: 96, h: 40, mini: true }) : ''}</span>` : ''}`;
  $('#flex-card').setAttribute('aria-label', `${t('flexTitle')}. ${sub} ${due ? t('flexStart') : t('flexView')}`);
}
function renderFlex() {
  const list = loadFlex();
  const pts = chartPoints(list);
  const first = list[0];
  const last = list[list.length - 1];
  const fmtLv = (n) => (Number.isInteger(n) ? String(n) : n.toLocaleString(numLocale(), { maximumFractionDigits: 1 }));
  const current = FLEX_TESTS[flexStep];
  const review = flexStep === FLEX_TESTS.length;
  const row = (x) => {
    const T = t('flexTests')[x.id];
    const pick = flexPick[x.id];
    let opts;
    if (x.side) {
      // Two-sided tests: one row per level, with a left and a right choice.
      const sides = [t('flexLeft'), t('flexRight')];
      opts = `<div class="fo2-head"><span></span><b>${esc(sides[0])}</b><b>${esc(sides[1])}</b></div>` + T.levels.map((lab, i) => `
        <div class="fo2"><span class="fo2-lab">${esc(lab)}</span>${[0, 1].map((s) => `<button class="fs ripple" data-t="${x.id}" data-s="${s}" data-v="${i}" aria-pressed="${!!pick && pick[s] === i}" aria-label="${esc(`${sides[s]}: ${lab}`)}">${i}</button>`).join('')}</div>`).join('');
    } else {
      opts = T.levels.map((lab, i) => `<button class="fo ripple" role="radio" data-t="${x.id}" data-v="${i}" aria-checked="${pick === i}"><i>${i}</i>${esc(lab)}</button>`).join('');
    }
    const delta = first && last && list.length > 1 ? levelOf(last, x) - levelOf(first, x) : 0;
    const lastV = last && last.r[x.id];
    const prevText = !last ? '' : x.side ? `${t('flexLeft')} ${lastV[0]} · ${t('flexRight')} ${lastV[1]}` : T.levels[lastV];
    const prev = last ? `<span class="ft-prev">${esc(prevText)}${delta > 0 ? ` <b class="up">▲${fmtLv(delta)}</b>` : ''}</span>` : '';
    return `<section class="ft" data-t="${x.id}">
      <div class="ft-head"><div class="ft-fig"></div><div><h3>${esc(T.name)}</h3>${prev}</div></div>
      <p class="ft-how">${esc(T.how)}</p>
      <div class="ft-opts${x.side ? ' two' : ''}" role="${x.side ? 'group' : 'radiogroup'}" aria-label="${esc(T.name)}">${opts}</div>
    </section>`;
  };
  const tight = last ? imbalances(last).map(({ test, side }) => t(side === 'L' ? 'flexTightL' : 'flexTightR', { test: t('flexTests')[test.id].name })) : [];
  const since = first && list.length > 1 ? scoreOf(last) - scoreOf(first) : null;
  $('#flex-body').innerHTML = `
    ${flexSaved ? `<div class="flex-note"><span aria-hidden="true" class="ms filled">check_circle</span>${esc(t('flexSaved'))}</div>` : ''}
    ${flexStep < 0 && list.length ? `<div class="flex-chart-box">
      <div class="fcb-head"><b>${t('flexScore')}</b>${since != null ? `<small>${esc(t('flexSince', { n: since }))}</small>` : ''}</div>
      ${flexChartSVG(list)}
      <div class="fcb-read" id="flex-read">${esc(list.length > 1 ? t('flexTapPoint') : t('flexOnePoint'))}</div>
      ${tight.map((s) => `<div class="flex-tight"><span aria-hidden="true" class="ms">balance</span><span>${esc(s)}</span></div>`).join('')}
    </div>` : ''}
    ${current ? `<div class="flex-progress"><b>${flexStep + 1} / ${FLEX_TESTS.length}</b>
      ${FLEX_TESTS.map((_, i) => `<i class="${i <= flexStep ? 'filled' : ''}"></i>`).join('')}</div>
      ${flexStep === 0 ? `<p class="flex-intro">${t('flexIntro')}</p>` : ''}
      ${row(current)}` : review ? flexReview() : ''}
    <div class="flex-actions">
      ${flexStep > 0 ? `<button class="btn tonal ripple" data-step="${flexStep - 1}">${t('back')}</button>` : ''}
      ${review ? `<button class="btn filled ripple" id="flex-save">${t('flexSave')}</button>` :
        `<button class="btn filled ripple" id="flex-next" data-step="${flexStep + 1}" ${current && !answered(current) ? 'disabled' : ''}>
          ${t(!current ? 'flexStart' : flexStep === FLEX_TESTS.length - 1 ? 'reviewAnswers' : 'goNext')}</button>`}
    </div>`;
  $('#flex-close').textContent = t(flexStep < 0 ? 'done' : 'close');
  if (current) {
    const box = $('#flex-body .ft-fig');
    const f = new Figure(STRETCHES[current.fig]);
    f.fit();
    box.appendChild(f.svg);
    animate(f, { paused: () => !flexSheet.open }); // a closed dialog stays in the DOM
  }
  $('#flex-body .flex-chart:not(.mini)')?.addEventListener('click', (e) => {
    const hit = e.target.closest('.fc-hit');
    if (!hit) return;
    const p = pts[Number(hit.dataset.i)];
    const readout = $('#flex-read');
    const text = `${fmtDay(p.day, { day: 'numeric', month: 'long', year: 'numeric' })}: ${scoreOf(p)} / 100`;
    if (readout.textContent === text) return;
    readout.textContent = text;
    revealChange(readout);
  });
}
function openFlex() {
  const list = loadFlex();
  const today = list.find((e) => e.day === dayKey());
  flexPick = today ? Object.fromEntries(Object.entries(today.r).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v])) : {};
  flexSaved = false;
  flexStep = list.length ? -1 : 0;
  renderFlex();
  flexSheet.showModal();
  flexSheet.scrollTop = 0;
}
$('#flex-card').onclick = openFlex;
$('#flex-close').onclick = () => flexSheet.close();
$('#flex-body').addEventListener('click', (e) => {
  const nav = e.target.closest('button[data-step]');
  if (nav && !nav.disabled) {
    flexSaved = false;
    return goFlex(Number(nav.dataset.step));
  }
  const o = e.target.closest('.fo, .fs');
  if (o) {
    const id = o.dataset.t, v = Number(o.dataset.v);
    if (o.classList.contains('fs')) {
      const s = Number(o.dataset.s);
      const cur = Array.isArray(flexPick[id]) ? flexPick[id] : [null, null];
      cur[s] = v;
      flexPick[id] = cur;
      o.closest('.ft-opts').querySelectorAll(`.fs[data-s="${s}"]`).forEach((b) => b.setAttribute('aria-pressed', b === o));
    } else {
      flexPick[id] = v;
      o.parentElement.querySelectorAll('.fo').forEach((b) => b.setAttribute('aria-checked', b === o));
    }
    $('#flex-next').disabled = !answered(FLEX_TESTS[flexStep]);
    if (!calmMode()) haptics.buzz(10);
    return;
  }
  if (e.target.closest('#flex-save') && FLEX_TESTS.every(answered)) {
    const day = dayKey();
    const r = Object.fromEntries(FLEX_TESTS.map((x) => [x.id, cleanAnswer(x, flexPick[x.id])]));
    function save() {
      if (!saveFlex(day, r)) return retrySave(save);
      flexSaved = true;
      if (!calmMode()) {
        unlockAudio();
        sfx.go?.();
        haptics.buzz([20, 40, 20]);
      }
      goFlex(-1);
      renderFlexCard();
    }
    save();
  }
});

document.addEventListener('click', (e) => {
  const fav = e.target.closest('[data-fav]');
  if (fav) {
    const pins = readPins(), id = fav.dataset.fav;
    if (pins.has(id)) pins.delete(id); else pins.add(id);
    if (!writeJSON('limber.favorites', [...pins])) {
      const owner = fav.closest('.mine-row, .detail-top');
      const error = $('.favorite-error') || document.createElement('p');
      error.className = 'favorite-error';
      error.setAttribute('role', 'alert');
      error.textContent = t('saveFailed');
      owner.after(error);
      return;
    }
    $('.favorite-error')?.remove();
    syncFavoriteButtons(pins);
    renderMine();
    return;
  }
  const practice = e.target.closest('button[data-breath]');
  if (practice) {
    if (homeSheet.open) homeSheet.close();
    workouts.openPractice(practice, renderMine);
    return;
  }
  const o = e.target.closest('[data-open]');
  if (o) {
    // The catalog gets rebuilt on return. A suggested workout can also appear
    // in the regular list, so identify the actual button the user chose.
    const list = o.closest('#mine') ? '#mine' : '#hits';
    const kind = o.classList.contains('widePick') ? '.widePick' : ':not(.widePick)';
    previewOrigin = homeSheet.open ? homeSheet.dataset.opener : `${list} [data-open="${o.dataset.open}"]${kind}`;
    go(`#/r/${o.dataset.open}`);
  }
});

// ---------- Detail ----------
let refreshDetail;
let stopLaunch;
let detailWorld;
function detailLandscape(hero, habitat) {
  if (detailWorld) sceneryVisibility.unobserve(detailWorld);
  setLandscape($('.zen-backdrop', hero), habitat, hero);
  detailWorld = $('.world', hero);
  sceneryVisibility.observe(detailWorld);
  // Build the first pose and reuse the decoded scenery before the first pull.
  // Direct starts also call prepareStage, so this is never on the critical path.
  const source = detailWorld;
  window.requestIdleCallback?.(() => {
    if (source === detailWorld && !document.hidden) prepareStage(habitat);
  });
}
function renderDetail(r, scale = 1, windDown = false, incompleteSecs = null) {
  stopLaunch?.();
  const v = $('#view-detail');
  const { moves } = buildTimeline(r, scale);
  const lengths = routineLengths(r);
  const labels = { 1: t('standard'), 1.25: t('long'), flex: t('flex60') };
  v.dataset.hue = '';
  v.style.setProperty('--h', r.hue);
  v.innerHTML = `
    <div class="detail-top">
      <button class="icon-btn ripple" id="dt-back" aria-label="${t('back')}"><span aria-hidden="true" class="ms">arrow_back</span></button>
      ${favoriteButton(r, readPins(), true)}
      <button class="icon-btn ripple" id="dt-settings" aria-label="${t('settings')}"><span aria-hidden="true" class="ms">tune</span></button>
    </div>
    ${incompleteSecs == null ? '' : `<div class="detail-tip rs-result" role="status">
      <span class="ms" aria-hidden="true">schedule</span>
      <span><strong>${t('workoutIncomplete')}</strong>${t('noNewChest')}</span>
      <time datetime="PT${incompleteSecs}S">${fmtTime(incompleteSecs)}</time>
    </div>`}
    <div class="detail-hero">
      <div class="kicker"><span aria-hidden="true" class="ms filled">${r.icon}</span>${catOf(r.cat).label}</div>
      <h1>${esc(r.title)}</h1>
      <p>${esc(r.blurb)}</p>
      <div class="detail-stats">
        <span class="stat-pill"><span aria-hidden="true" class="ms">format_list_bulleted</span>${movesText(r)}</span>
        ${moves.some((m) => m.side) ? `<span class="stat-pill"><span aria-hidden="true" class="ms">swap_horiz</span>${t('bothSides')}</span>` : ''}
      </div>
      <div class="zen-backdrop micro" aria-hidden="true"></div>
    </div>
    <h3 id="dt-length">${t('thisLength')}</h3>
    <div class="lengths" role="group" aria-labelledby="dt-length">
      ${lengths.map(({ scale, seconds }) => `<button class="ripple" data-v="${scale}">${esc(labels[scale])}<b>${fmtTime(seconds)}</b></button>`).join('')}
    </div>
    ${canWindDown(r) ? `<label class="zen-choice ripple">
      <span class="ms" aria-hidden="true">spa</span>
      <span><b>${t('threeBreaths')}</b><small>${t('afterLast')} · +${windDownSeconds}${t('sec')}</small></span>
      <input type="checkbox" class="switch" id="zen-check" ${windDown ? 'checked' : ''}>
    </label><div id="closing-guide" ${windDown ? '' : 'hidden'}></div>` : ''}
    <div class="detail-tip"><span aria-hidden="true" class="ms">volume_up</span><span>${t('soundTip')}</span></div>
    <div class="move-list"><h3>${t('whatYoullDo')}</h3></div>
    <div class="start-bar">
      <button class="workout-launch" id="dt-start" aria-describedby="dt-time"><span id="dt-time" aria-live="polite"></span></button>
    </div>`;
  const habitat = currentHabitat();
  detailLandscape(v.querySelector('.detail-hero'), habitat);
  scheduleDayRefresh();
  const ending = v.querySelector('#zen-check');
  if (ending) {
    const picker = $('#closing-guide');
    guidancePicker(picker, settings, saveSetting);
    ending.onchange = () => {
      windDown = ending.checked;
      picker.hidden = !windDown;
    };
  }
  const ml = v.querySelector('.move-list');
  const times = [];
  const addRow = ([id, secs, rest, finalRound]) => {
    const s = STRETCHES[id];
    const hint = rest ? t('restAfter', { s: rest }) : t(s.sided ? 'eachSide' : s.dynamic ? 'moving' : 'holdShort');
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'move-row ripple';
    row.setAttribute('aria-haspopup', 'dialog');
    row.innerHTML = `
      <span class="mr-thumb"></span>
      <span><span class="mr-name">${esc(s.name)}</span><span class="mr-target">${esc(s.target)}</span></span>
      <span class="mr-time"><span>${secs}${t('sec')}</span><small>${esc(hint)}</small>${finalRound ? `<small>${esc(finalRound)}</small>` : ''}</span>
      <span class="ms mr-more" aria-hidden="true">chevron_right</span>`;
    row.querySelector('.mr-thumb').appendChild(staticFig(s, 0.5));
    if (!r.blocks) times.push(row.querySelector('.mr-time span'));
    row.onclick = () => openMovePreview(id, r);
    ml.appendChild(row);
  };
  function showIntervals({ blocks, items }) {
    ml.replaceChildren(ml.querySelector('h3'));
    // HIIT: each block once, under how many rounds it goes, the way a circuit is written down.
    r.warm.forEach(addRow);
    let start = r.warm.length;
    for (const b of blocks) {
      const h = document.createElement('div');
      h.className = 'mr-rounds';
      h.innerHTML = `<span aria-hidden="true" class="ms">repeat</span>${esc(t('rounds', { n: b.rounds }))}`;
      ml.appendChild(h);
      // Use the player's expanded intervals. Tabata has an extra-long rest only on the last round.
      const firstRound = items.slice(start, start + b.moves.length);
      const lastStart = start + b.moves.length * (b.rounds - 1);
      firstRound.forEach(([id, work, rest], i) => {
        const finalRest = items[lastStart + i][2];
        addRow([id, work, rest, finalRest === rest ? '' : `${b.rounds}/${b.rounds} · +${finalRest}${t('sec')}`]);
      });
      start += b.moves.length * b.rounds;
    }
    r.cool.forEach(addRow);
  }
  if (!r.blocks) r.items.forEach(addRow);
  $('#dt-back').onclick = () => back();
  $('#dt-settings').onclick = openSettings;
  refreshDetail = () => renderDetail(r, scale, windDown, incompleteSecs);
  function setLength(value, animateChange = false) {
    scale = value;
    const plan = routinePlan(r, scale);
    v.querySelectorAll('.lengths button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === String(scale)));
    $('#dt-time').textContent = fmtTime(lengths.find(l => l.scale === scale).seconds);
    if (plan.blocks) showIntervals(plan);
    else times.forEach((el, i) => { el.textContent = plan.items[i][1] + t('sec'); });
    if (animateChange) {
      revealChange($('#dt-time'));
      revealChange(v.querySelector('.lengths [aria-pressed=true] b'));
    }
  }
  setLength(scale);
  v.querySelector('.lengths').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    setLength(b.dataset.v === 'flex' ? 'flex' : Number(b.dataset.v), true);
  };
  stopLaunch = launchControl($('#dt-start'), () => startRoutine(r.id, scale, false, windDown));
}

const movePreview = $('#sheet-move');
const movePreviewFig = $('#move-preview-fig');
const movePreviewClose = $('#move-preview-close');
let movePreviewAnimation;
function openMovePreview(id, r) {
  const stretch = STRETCHES[id];
  movePreview.style.setProperty('--h', r.hue);
  $('#move-preview-title').textContent = stretch.name;
  $('#move-preview-guide').textContent = exerciseGuide(id);
  const figure = new Figure(stretch);
  movePreviewFig.replaceChildren(figure.svg);
  setLandscape(movePreviewFig, currentHabitat());
  animated.delete(movePreviewAnimation);
  movePreviewAnimation = animate(figure, { paused: () => !movePreview.open });
  movePreview.scrollTop = 0;
  movePreview.showModal();
}
movePreviewClose.onclick = () => movePreview.close();
movePreview.addEventListener('close', () => {
  if (movePreview.open) return;
  animated.delete(movePreviewAnimation);
  movePreviewAnimation = undefined;
  movePreviewFig.replaceChildren();
});

// ---------- Player ----------
let session = null;
let stageFig = null;
let stageAnim = null;
const RING = 2 * Math.PI * 52;

function startRoutine(id, scale, repeat = false, windDown = false) {
  if (quietReturn) endQuietReturn();
  unlockAudio({ speech: settings.voice });
  wakeLock.on();
  pendingStart = { id, scale, windDown };
  (repeat ? replace : go)(`#/play/${id}`);
}
let pendingStart = null;

const playerTitle = r => (r.top && t('purpose')[r.cat]) || r.title;

function prepareStage(habitat) {
  setLandscape($('#pl-stage'), habitat, $('#player'));
  if (!stageFig) {
    stageFig = new Figure(STRETCHES.stand);
    $('#pl-fig').appendChild(stageFig.svg);
    stageAnim = animate(stageFig, {
      paused: () => !session || session.finished || (session.paused && stageAnim.until == null),
      onStop: stopPreview,
    });
  }
}

function openPlayer(r, scale, windDown) {
  session?.destroy();
  lastResult = null;
  $('#pl-sound').disabled = false;
  const pl = $('#player');
  const habitat = currentHabitat();
  prepareStage(habitat);
  $('#pl-routine').textContent = playerTitle(r);
  pl.dataset.hue = '';
  pl.style.setProperty('--h', r.hue);
  session = new Session(r, {
    scale,
    calmMode,
    onStep: renderStep,
    onTick: renderTick,
    onDone: finish,
  });
  // Keep the displayed drop bonus even if the workout crosses the 2 AM reset.
  session.habitat = habitat;
  session.windDown = windDown && canWindDown(r);
  session.quietFinish = session.windDown || r.cat === 'evening';
  // segments: one per hold
  $('#pl-segments').innerHTML = session.moves.map(() => '<div class="seg"><i></i></div>').join('');
  wakeLock.on();
  const pending = session;
  const waiting = afterCamera(interrupted => {
    pl.inert = false;
    if (session !== pending || pending.finished) return;
    if (interrupted || document.hidden || !settingsView.hidden || topDialog()) {
      setPausedUI(true);
      wakeLock.off();
      return;
    }
    pending.start();
    setPausedUI(false);
  });
  if (waiting) {
    pl.inert = true;
    pending.previewStart();
  } else session.start();
  setPausedUI(false);
}

const previewButton = $('#pl-preview');
function stopPreview() {
  stageAnim.until = null;
  previewButton.disabled = false;
}
previewButton.onclick = () => {
  if (!session?.paused || session.finished) return;
  wakeFigures();
  stageAnim.until = stageAnim.time + (stageFig.stretch.period || 6);
  previewButton.disabled = true;
};

function renderStep(s) {
  stopPreview();
  $('.info-text').scrollTop = 0;
  const st = s.step;
  const pl = $('#player');
  pl.dataset.kind = st.kind;
  const move = st.kind === 'hold' ? st.move : st.next;
  const stretch = move.stretch;
  // Keep the preview moving through the countdown into the same exercise.
  const mirror = move.side === 'R';
  if (stageFig.stretch !== stretch || stageFig.mirror !== mirror) {
    stageFig.set(stretch, mirror);
    stageAnim.time = 0;
  }
  const badge = $('#pl-badge');
  if (st.kind === 'prep') badge.textContent = t('getReady');
  else if (st.kind === 'rest') badge.textContent = st.breather ? `${t('restBadge')} · ${st.secs}${t('sec')}` : t(st.switchSides ? 'switchSides' : 'upNext');
  else badge.textContent = '';
  const side = $('#pl-side');
  if (move.side) {
    side.hidden = false;
    side.innerHTML = `<span aria-hidden="true" class="ms">${move.side === 'L' ? 'west' : 'east'}</span>${sideLabel(move)}`;
    revealChange(side);
  } else side.hidden = true;
  $('#pl-target').textContent = st.kind === 'hold' ? stretch.target : t(st.kind === 'prep' ? 'firstUp' : st.switchSides ? 'otherSide' : 'nextUp');
  $('#pl-name').textContent = stretch.name;
  $('#pl-cue').textContent = stretch.cues[0];

  // segments
  const segs = $('#pl-segments').children;
  const curIdx = st.kind === 'hold' ? st.index : s.moves.indexOf(st.next);
  for (let k = 0; k < segs.length; k++) {
    segs[k].firstChild.style.width = k < curIdx ? '100%' : '0';
  }
  renderTick(s);
}

function renderTick(s) {
  const st = s.step;
  const rem = s.remaining();
  $('#pl-time').textContent = fmtTime(rem);
  const frac = st.secs ? rem / st.secs : 0;
  $('#pl-ring').style.strokeDashoffset = String(RING * (1 - frac));
  $('#pl-time').parentElement.classList.toggle('warn', rem <= 3.05 && rem > 0 && !s.paused);
  if (st.kind === 'hold') {
    const badge = $('#pl-badge');
    const text = `${t('timeLeft')} ${fmtTime(rem + st.after)}`;
    if (badge.textContent !== text) badge.textContent = text;
    const seg = $('#pl-segments').children[st.index];
    if (seg) seg.firstChild.style.width = `${(1 - frac) * 100}%`;
    // rotate cues
    const cues = st.move.stretch.cues;
    const ci = Math.min(cues.length - 1, Math.floor(((1 - frac) * cues.length)));
    const cueEl = $('#pl-cue');
    if (cueEl.textContent !== cues[ci]) {
      cueEl.textContent = cues[ci];
      revealChange(cueEl);
    }
  }
}

function setPausedUI(p) {
  if (!p) wakeFigures();
  stopPreview();
  $('#player').classList.toggle('paused', p);
  if (p) revealChange(previewButton);
  $('#pl-play-icon').textContent = p ? 'play_arrow' : 'pause';
  $('#pl-play').setAttribute('aria-label', t(p ? 'resume' : 'pause'));
}

$('#pl-play').onclick = () => {
  if (!session || session.finished || $('#player').inert) return;
  unlockAudio({ speech: settings.voice && session.paused });
  session.toggle();
  setPausedUI(session.paused);
  if (session.paused) wakeLock.off(); else wakeLock.on();
};
$('#pl-stage').addEventListener('click', () => $('#pl-play').click());
$('#pl-next').onclick = () => { if (!$('#player').inert) session?.next(); };
$('#pl-prev').onclick = () => { if (!$('#player').inert) session?.prev(); };
$('#pl-close').onclick = () => confirmEnd();
$('#pl-sound').onclick = openSettings;


function setSoundIcon() {
  $('#pl-sound .ms').textContent = settings.voice ? 'record_voice_over' : 'volume_up';
}

const dlgEnd = $('#dlg-end');
let resumeAfterEnd = null;
function confirmEnd() {
  closeCamera();
  cancelFlight();
  if (dlgEnd.open) return;
  if (!session || session.finished) { leavePlayer(); return; }
  const caller = session;
  resumeAfterEnd = session.paused ? null : caller;
  session.pause();
  setPausedUI(true);
  wakeLock.off();
  dlgEnd.showModal();
  dlgEnd.onclose = () => {
    if (dlgEnd.open) return;
    const end = dlgEnd.returnValue === 'end';
    dlgEnd.returnValue = '';
    const resume = resumeAfterEnd === caller;
    resumeAfterEnd = null;
    if (session !== caller || caller.finished || currentView !== 'player') return;
    if (end) leavePlayer();
    else if (resume && !document.hidden && settingsView.hidden && !topDialog()) {
      caller.resume();
      setPausedUI(false);
      wakeLock.on();
    }
  };
}
$('#dlg-keep').onclick = () => dlgEnd.close('keep');
$('#dlg-end-ok').onclick = () => dlgEnd.close('end');

// A finished session left before the chest screen: say what was banked.
function announceBanked() {
  clearTimeout(doneTimer);
  if (quietReturn || !lastResult || lastResult.shown || !lastResult.reward) return false;
  lastResult.shown = true;
  const rw = lastResult.reward;
  const msg = !rw.chest ? t('fibersStretched', { x: `+${fmtBig(rw.total)}` })
    : rw.ranAway ? t('chestBankedRan', { f: fmtBig(rw.total) }) : t('chestBanked', { f: fmtBig(rw.total), name: rw.fibbie.name });
  setTimeout(() => {
    // A quick restart may already have replaced this workout.
    if (lastResult?.reward === rw && !quietReturn && !$('#breathe').open) snackbar(msg);
  }, 400);
  return true;
}
/** Ends the current session. Returns true when a "chest banked" message was queued. */
function endSession() {
  if (!session) return false;
  if (session.quietFinish) {
    beginQuietReturn();
    if (session.finished && lastResult) lastResult.shown = true;
  }
  const banked = session.finished && announceBanked();
  session.destroy();
  session = null;
  wakeLock.off();
  return banked;
}
function leavePlayer() {
  if (!session?.finished) announceBanked();
  endSession();
  allowLeave = true;
  back();
}
let allowLeave = false;

// Keyboard shortcuts in player
document.addEventListener('keydown', (e) => {
  if (!settingsView.hidden || currentView !== 'player' || document.querySelector('dialog[open]')) return;
  if (e.target.closest?.('button, input, select, textarea')) return;
  if ($('#player').inert && e.code !== 'Escape') {
    if (['Space', 'ArrowRight', 'ArrowLeft'].includes(e.code)) e.preventDefault();
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); $('#pl-play').click(); }
  else if (e.code === 'ArrowRight') session?.next();
  else if (e.code === 'ArrowLeft') session?.prev();
  else if (e.code === 'Escape') confirmEnd();
});

// ---------- Done: rewards ----------
let lastResult = null;
let doneTimer = null;
let rewardPlayer = null;
// Both players check completion before taking the save lock. An incomplete
// attempt never enters the log, affects a bonus or consumes a reward roll.
function bankSession({ routine, total, active, holdSecs, habitat, skips, deferred }, at) {
  log = readLog(); // Another tab may have saved while we waited for the lock.
  const secs = Math.round(active);
  const day = dayKey(new Date(at));
  const priorToday = todaysCats(log, day);
  const firstToday = !log.some(h => h.day === day && counts(h));
  const profile = loadProfile(log);
  const entry = { day, id: routine.id, cat: routine.cat, secs, ratio: active / total, at, completed: true };
  log.push(entry);
  log = log.slice(-HISTORY_MAX);
  // A qualifying session has covered the full base payout allowance. Skipping
  // a wait only changes the elapsed clock, never the value of the moves.
  const reward = computeReward({
    routine, holdSecs, ratio: 1, secs: active, skips, priorToday, firstToday,
    streak: streak(at), regular: regularDays(log, day), profile, habitat,
  });
  entry.chestTier = reward.tier;
  const sleepers = profile.fibs.filter(f => f.sleeping);
  if (deferred) {
    reward.id = bankChest(profile, reward, habitat).id;
  } else applyReward(profile, reward);
  if (!saveSession(log, profile)) {
    log = readLog();
    return false;
  }
  justWoke.clear();
  for (const f of sleepers) justWoke.set(f.k, (justWoke.get(f.k) || 0) + 1);
  visitMerges.clear();
  if (!deferred && !reward.ranAway) pendingCatch = reward.fibbie;
  return { reward, secs };
}

document.addEventListener('practice-complete', ({ detail }) => {
  const { id, total, active, habitat, skips } = detail;
  if (detail.saving || detail.reward || !qualifies(detail.natural, total, active)) return;
  detail.at ??= Date.now();
  detail.saving = withProfileLock(() => bankSession({
    routine: { id, cat: 'breath' }, total, active: Math.min(total, active), holdSecs: total, habitat, skips, deferred: true,
  }, detail.at)).then(result => {
    if (!result) {
      detail.saving = null;
      return retrySave(detail.retry);
    }
    detail.reward = result.reward;
    renderProgress(loadProfile(log));
    renderMine();
    refreshOpenProgress();
  });
});

const bankPlayer = $('#bank-player');
document.addEventListener('open-saved', e => openSaved(e.detail));
// playReward holds the profile lock while claiming. A missing chest was
// already opened elsewhere. Only a failed write needs a retry.
function claimSaved(id) {
  const profile = loadProfile(readLog());
  const fresh = openBankedChest(profile, id);
  if (!fresh) return null;
  if (!saveProfile(profile)) return false;
  if (!fresh.ranAway) pendingCatch = fresh.fibbie;
  return fresh;
}

function openSaved(id) {
  // close() hides the dialog before the old player's cleanup event arrives.
  if (bankPlayer.open || bankPlayer.onclose) return;
  const practice = $('#breathe');
  function returnToCamp() {
    if (homeSheet.open) homeSheet.close();
    if (practice.open) {
      practice.close();
      document.dispatchEvent(new Event('quiet-home'));
    }
    log = readLog();
    renderProgress(loadProfile(log));
    if (!albumPage.hidden) renderAlbum();
  }
  const reward = peekBankedChest(loadProfile(readLog()), id);
  if (!reward) return returnToCamp(); // Already opened in another tab.
  if (!calmMode()) unlockAudio({ speech: settings.voice });
  let opened = false, failed = false;
  bankPlayer.showModal();
  bankPlayer.scrollTop = 0;
  const player = playReward(bankPlayer, reward, {
    onLater: () => bankPlayer.close(),
    onHome: () => bankPlayer.close(),
    onOpen() {
      if (!bankPlayer.open) return null;
      const fresh = claimSaved(id);
      failed = fresh === false;
      opened = !failed;
      return fresh;
    },
  });
  bankPlayer.onclose = () => {
    bankPlayer.onclose = null;
    player.stop();
    voiceGuide.stop();
    haptics.stop();
    bankPlayer.replaceChildren();
    if (opened) returnToCamp();
    else if (failed) retrySave(() => openSaved(id));
  };
}

async function finish(s, at = Date.now()) {
  if (session === s) $('#pl-sound').disabled = true;
  if (!s.qualified) {
    // Reuse the existing overview in history, including on an Again session.
    if (session === s) back();
    return;
  }
  const result = await withProfileLock(() => bankSession({
    routine: s.routine, total: s.total, active: Math.min(s.activeSeconds(), s.total),
    holdSecs: s.moves.reduce((sum, move) => sum + move.secs, 0), habitat: s.habitat, skips: s.skips,
    deferred: s.quietFinish,
  }, at));
  // Back can start another workout before this save or its retry completes.
  if (session !== s) return result ? refreshDashboard() : retrySave(() => finish(s, at));
  if (!result) {
    wakeLock.off();
    return retrySave(() => finish(s, at), () => { if (session === s) leavePlayer(); });
  }
  const { reward, secs } = result;
  const cues = s.windDown ? breathCues(settings) : undefined;
  if (s.quietFinish) {
    beginQuietReturn();
  } else if (!calmMode()) voiceGuide.say(t('say.done'));
  lastResult = { routine: s.routine, scale: s.scale, windDown: s.windDown, secs, moves: moveCount(s.routine), reward, shown: false };
  wakeLock.off();
  clearTimeout(doneTimer);
  doneTimer = setTimeout(() => {
    doneTimer = null;
    if (currentView !== 'player' || session !== s) return;
    const showReward = () => {
      if (session !== s || currentView !== 'player') return;
      session = null;
      allowLeave = true;
      replace(`#/done/${s.routine.id}`);
    };
    if (!s.quietFinish) return showReward();
    openBreathing({
      zone: s.habitat, settings, save: saveSetting, cues, reward, workoutTitle: playerTitle(s.routine),
      onClose(reveal) {
        if (session !== s || currentView !== 'player') return;
        if (reveal) {
          endQuietReturn();
          showReward();
        } else leavePlayer();
      },
    });
  }, calmMode() ? calmMs() : 900);
}

function renderDone() {
  const v = $('#view-done');
  const res = lastResult;
  if (!res || res.shown) { replace('#/'); return; }
  res.shown = true;
  const r = res.routine;
  const again = () => startRoutine(r.id, res.scale, true, res.windDown);
  rewardPlayer?.stop();
  const st = streak();
  // View rewards after closing breaths uses the same sealed chest as Home.
  // Keep the workout stats and Again button when opening from this screen.
  let failed = false;
  const onOpen = res.reward.id ? () => {
    const fresh = claimSaved(res.reward.id);
    failed = fresh === false;
    return fresh;
  } : undefined;
  rewardPlayer = playReward(v, res.reward, {
    stats: [[fmtTime(res.secs), t('statActive')], [String(res.moves), t(r.cat === 'strength' ? 'exercisesWord' : 'stretchesWord', { n: res.moves })], [String(st), t('statStreak', { n: st })]],
    onHome: returnHome,
    onAgain: again,
    onOpen,
    onLater() {
      if (!failed) return returnHome();
      retrySave(() => {
        if (currentView !== 'done' || lastResult !== res) return;
        res.shown = false;
        renderDone();
      }, returnHome);
    },
  });
}

// ---------- Settings screen ----------
const settingsView = $('#sheet-settings');
const settingsScroll = $('.settings-content', settingsView);
const langSheet = $('#lang-sheet');
reducedMotion.addEventListener('change', () => {
  if(!reducedMotion.matches)return;
  stopTabMotion();
  $('.tabs').getAnimations?.({subtree:true}).forEach(effect => effect.cancel());
});
$('#set-lang').innerHTML = LANGS.map((l, i) => `<button class="m3-item ripple" style="--i:${i}" data-v="${l.id}" role="radio" lang="${l.id}"><span class="li-text"><b>${l.label}</b></span><span class="m3-radio" aria-hidden="true"></span></button>`).join('');
$('#lang-open').onclick = () => {
  langSheet.showModal();
  $('#set-lang [aria-checked="true"]').focus();
};
$('#lang-close').onclick = () => langSheet.close();

const settingsPal = $('#set-pal');
settingsPal.disabled = reducedMotion.matches;
reducedMotion.addEventListener('change', () => { settingsPal.disabled = reducedMotion.matches; });
settingsPal.innerHTML = critterSVG(fibbie('quaddy'));
settingsPal.onclick = () => {
  if (calmMode()) return calmReveal(settingsPal);
  if (reducedMotion.matches) return;
  const pal = $('svg', settingsPal);
  pal.getAnimations().forEach(a => a.cancel());
  pal.animate([
    { transform: 'none' },
    { transform: 'scale(1.2,.72)', offset: .16, easing: 'ease-out' },
    { transform: 'translateY(-21px) rotate(-14deg) scale(.92,1.12)', offset: .48, easing: 'ease-in' },
    { transform: 'scale(1.16,.8)', offset: .8 },
    { transform: 'none' },
  ], { duration: 620 });
};

const settingsError = $('#set-error');
function saveSetting(key, value) {
  if (!writeJSON('limber.settings', { ...settings, [key]: value })) {
    if (key.startsWith('breath') || key === 'focusGuidance' || key === 'shakeGuidance') return false;
    syncSettings();
    settingsError.hidden = false;
    revealChange(settingsError);
    return false;
  }
  settingsError.hidden = true;
  settings[key] = value;
  return true;
}
function syncSettings() {
  $('#set-voice').checked = settings.voice;
  $('#set-calm').checked = settings.calm;
  for (const option of document.querySelectorAll('#set-theme input')) option.checked = option.value === settings.theme;
  syncLanguage();
}
function syncLanguage() {
  const language = LANGS.find(l => l.id === settings.lang) || LANGS[0];
  for (const button of document.querySelectorAll('#set-lang button')) {
    const selected = button.dataset.v === language.id;
    button.setAttribute('aria-checked', selected);
    button.tabIndex = selected ? 0 : -1;
  }
  const current = $('#lang-current');
  current.lang = language.id;
  current.textContent = language.label;
  $('#app-version').textContent = t('appVersion', { v: APP_VERSION });
}
let resumeAfterSettings = null;
function openSettings() {
  if (!settingsView.hidden) return;
  window.history.pushState({ ...history.state, d: depth()+1, settings: true }, '', location.href);
  enterSettings();
}
let settingsDepth;
function enterSettings() {
  settingsDepth = depth();
  if (currentView === 'player' && session && !session.finished && !session.paused) {
    resumeAfterSettings = session;
    session.pause();
    setPausedUI(true);
    wakeLock.off();
  }
  $('#app').inert = true;
  prepareSettings();
  $('.sheet-title', settingsView).focus({preventScroll:true});
}
function prepareSettings(scroll = 0) {
  settingsError.hidden = true;
  syncSettings();
  checkVoice();
  settingsView.hidden = false;
  settingsScroll.scrollTop = scroll;
}
// Show a hint (and on Android an install button) when the device has no voice for the language.
let voiceCheck = 0;
async function checkVoice() {
  const id = ++voiceCheck;
  const note = $('#set-lang-note');
  note.hidden = true;
  if (getLang() === 'en') return;
  const ok = await voiceGuide.hasVoice();
  if (id !== voiceCheck) return;
  note.hidden = ok !== false;
  $('#set-lang-install').hidden = !native.canInstallVoice;
}
$('#set-lang-install').onclick = () => native.openTtsInstall();
$('#set-lang').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  langSheet.close();
  if (b.dataset.v === settings.lang) return;
  if (!saveSetting('lang', b.dataset.v)) return;
  setLang(b.dataset.v);
  syncLanguage();
  revealChange($('#lang-current'));
};
onLangChange(() => {
  homeStale = true;
  localizeContent();
  translateDom();
  if (flexSheet.open) renderFlex();
  checkVoice();
  if (session && !session.finished) { $('#pl-routine').textContent = playerTitle(session.routine); renderStep(session); setPausedUI(session.paused); }
});
// Arrow keys move focus. Enter or Space selects the language and closes the sheet.
$('#set-lang').addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const buttons = [...e.currentTarget.querySelectorAll('button')];
  buttons[(buttons.indexOf(e.target) + step + buttons.length) % buttons.length].focus();
});
const settingsButton = $('#btn-settings');
$('.settings-buddy', settingsButton).innerHTML = critterSVG(fibbie('jurcek'));
let previousTab = 'today';
$('#set-close').onclick = back;
function exitSettings() {
  if (settingsButton.hasAttribute('aria-current')) {
    showTab(previousTab);
    $('[data-panel][aria-current]').focus({ preventScroll: true });
  } else back();
}
document.addEventListener('keydown', e => {
  if (!settingsView.hidden && e.key === 'Escape' && !topDialog()) {
    e.preventDefault();
    if (!e.repeat) exitSettings();
  }
});
function leaveSettings(returnToCaller = true) {
  settingsView.hidden = true;
  $('#app').inert = false;
  wakeFigures();
  const pausedSession = resumeAfterSettings;
  resumeAfterSettings = null;
  if (!returnToCaller) return;
  if (pausedSession && session === pausedSession && !session.finished && session.paused &&
      currentView === 'player' && !document.hidden && !document.querySelector('dialog[open]')) {
    session.resume();
    setPausedUI(false);
    wakeLock.on();
  }
  setSoundIcon();
  if (currentView === 'detail') {
    refreshDetail();
    $('#dt-settings')?.focus({ preventScroll: true });
  } else if (currentView === 'player') $('#pl-sound').focus({preventScroll:true});
  refreshIfNewDay();
  showLevelNotice();
}
$('#set-theme').onchange = e => {
  if (saveSetting('theme', e.target.value)) applyTheme();
};
$('#set-calm').onchange = e => {
  if (!saveSetting('calm',e.target.checked)) return;
  applyCalm();
  calmReveal($('#calm-friend'));
};
$('#set-voice').onchange = (e) => {
  if (!saveSetting('voice', e.target.checked)) return;
  voiceGuide.enabled = settings.voice;
  if (settings.voice) { unlockAudio({ speech: true }); voiceGuide.say(t('say.voiceOn')); } else voiceGuide.stop();
};
// ---------- Router ----------
// pushState-based navigation; state.d is our depth so in-app "back" can pop real history.
const depth = () => (window.history.state && window.history.state.d) || 0;
function pushRoute(hash) {
  // Retain the caller even when restoring the player after a cancelled Back.
  const fromDetail = location.hash.startsWith('#/r/');
  history.pushState({ d: depth() + 1, fromDetail }, '', hash);
}
function go(hash) {
  // A routine opened from Favorites or History replaces the transient sheet.
  if (history.state?.home?.at(-1) === 'dialog') return replace(hash);
  pushRoute(hash);
  route();
}
function replace(hash) {
  window.history.replaceState({ d: depth() }, '', hash);
  route();
}
function back() {
  if (depth() > 0) window.history.back();
  else replace('#/');
}
function returnHome() {
  // Don't leave the finished workout underneath Today.
  if (depth()) history.go(-depth());
  else replace('#/');
}
// Tabs and the workout finder share one URL. Give each visible level a real
// Back step, including in WebViews that fall back to browser navigation.
let unwinding = false;
function homePath() {
  const panel = $('[data-panel][aria-current]').dataset.panel;
  const tab = panel === 'settings' ? previousTab : panel;
  const path = [];
  if (tab !== 'today') path.push(tab);
  if (tab === 'today') {
    if (workouts.group) path.push(workouts.group);
    if (workouts.searching) path.push('search');
  }
  if (panel === 'settings') path.push('settings');
  if (topDialog()) path.push('dialog');
  return path;
}
function syncHomeHistory() {
  if (unwinding || currentView !== 'home' || (location.hash || '#/') !== '#/') return;
  const path = homePath();
  const level = history.state?.home?.length || 0;
  if (level > path.length) {
    // The on-screen arrow, Escape or a tab change already updated the UI.
    unwinding = true;
    history.go(path.length - level);
    return;
  }
  if (level && history.state.home.join('/') !== path.slice(0, level).join('/')) {
    history.replaceState({ d: depth(), home: path.slice(0, level) }, '', location.href);
  }
  for (let i = level; i < path.length; i++) {
    history.pushState({ d: depth() + 1, home: path.slice(0, i + 1) }, '', location.href);
  }
}
// Forward and reload can restore a destination, but never reopen a modal
// or put search text into the browser's persisted session history.
function restoreHomePath(path) {
  if (!path?.length) return;
  unwinding = true;
  try {
    const [tab] = path;
    if (tab === 'album') showTab(tab);
    else if (tab !== 'settings' && tab !== 'dialog') {
      if (catalog.hidden) showTab('today');
      workouts.restore(tab === 'catalog' ? path[1] : tab, path.includes('search'));
    }
    if (path.includes('settings')) showTab('settings');
  } finally { unwinding = false; }
}
function homeBack() {
  if (settingsButton.hasAttribute('aria-current')) exitSettings();
  else if (!catalog.hidden && workouts.back()) return;
  else if (!albumPage.hidden) {
    if (workouts.group || workouts.searching) {
      position.today = workouts.landingScroll;
      workouts.reset();
      workouts.render();
    }
    showTab('today');
  }
  else if (isNative) native.exit();
}
function dismissTop(open) {
  if (open === saveDialog && session?.finished) return;
  if (open === fibSheet && merging) return;
  if (open === flexSheet && flexStep > 0) goFlex(flexStep - 1);
  else open.close();
}
flexSheet.addEventListener('cancel', e => {
  if (flexStep > 0) { e.preventDefault(); dismissTop(flexSheet); }
});
const saveDialog = $('#dlg-save');
saveDialog.addEventListener('cancel', e => { if (session?.finished) e.preventDefault(); });

window.addEventListener('popstate', event => {
  const sameScreen = (location.hash || '#/') === shownHash;
  if (unwinding) {
    unwinding = false;
    if (sameScreen) return syncHomeHistory();
  }
  // Cancelling a failed claim keeps the chest sealed. Let the dialog's
  // close handler finish navigation, just like Escape or Android Back.
  if (currentView === 'done' && !sameScreen && saveDialog.open) {
    pushRoute(shownHash);
    dismissTop(saveDialog);
    return;
  }
  if (currentView === 'done' && !sameScreen && (depth() || (location.hash || '#/') !== '#/')) {
    return returnHome();
  }
  if (currentView === 'home' && sameScreen) {
    const target = event.state?.home || [];
    const level = homePath().length;
    if (target.length < level) {
      const open = topDialog();
      if (open) dismissTop(open);
      else homeBack();
    } else if (target.length > level) {
      restoreHomePath(target);
    }
    syncHomeHistory();
    return;
  }
  // Back from a demonstration or the end prompt only dismisses that layer.
  if (!sameScreen && (movePreview.open || dlgEnd.open)) {
    pushRoute(shownHash);
    dismissTop(topDialog());
    return;
  }
  if (settingsButton.hasAttribute('aria-current')) {
    topDialog()?.close();
    showTab(previousTab);
  }
  if (!settingsView.hidden) {
    const nested = topDialog();
    if (sameScreen && depth() === settingsDepth - 1 && !event.state?.settings) {
      if (nested) {
        window.history.pushState({ ...history.state, d: settingsDepth, settings: true }, '', location.href);
        nested.close();
      } else leaveSettings();
      return;
    }
    // A history jump past the opener must still confirm leaving an active workout.
    nested?.close();
    leaveSettings(false);
  }
  if (event.state?.settings && sameScreen) { enterSettings(); return; }
  backNav = true;
  try {
    route();
    if (window.history.state?.settings) enterSettings();
  } finally { backNav = false; }
});
// Only for manually edited URLs (pushState/popstate entries already carry state).
window.addEventListener('hashchange', () => {
  if (window.history.state) return;
  window.history.replaceState({ d: 0 }, '', location.hash);
  route();
});

function route() {
  if (homeSheet.open) homeSheet.close();
  if (movePreview.open) movePreview.close();
  const hash = location.hash || '#/';
  const [, view, id] = hash.split('/');
  stopLaunch?.();
  stopLaunch = null;
  if (detailWorld) sceneryVisibility.unobserve(detailWorld);
  detailWorld = null;
  if ($('#breathe').open) $('#breathe').close();

  // Back must not detach a pending save from its player and reward screen.
  if (currentView === 'player' && session?.finished && saveDialog.open) {
    pushRoute(`#/play/${session.routine.id}`);
    return;
  }
  // Leaving a running session via the back button: confirm first.
  if (currentView === 'player' && session && !session.finished && view !== 'play' && !allowLeave) {
    pushRoute(`#/play/${session.routine.id}`);
    confirmEnd();
    return;
  }
  allowLeave = false;
  if (view !== 'done' && rewardPlayer) { rewardPlayer.stop(); rewardPlayer = null; voiceGuide.stop(); haptics.stop(); }

  if (view === 'r' && routineById(id)) {
    const missed = session?.finished && !session.qualified && session.routine.id === id ? session : null;
    const elapsed = missed ? Math.round(Math.min(missed.activeSeconds(), missed.total)) : null;
    endSession();
    if (missed) scrollMemory.delete(hash);
    renderDetail(routineById(id), missed?.scale, missed?.windDown, elapsed);
    show('detail');
  } else if (view === 'play' && routineById(id)) {
    if (pendingStart?.id === id || (session && session.routine.id === id && !session.finished)) {
      if (pendingStart?.id === id) {
        const { scale, windDown } = pendingStart;
        pendingStart = null;
        show('player');
        openPlayer(routineById(id), scale, windDown);
      } else show('player');
    } else {
      // Audio needs a fresh tap. Reuse the existing preview on reload.
      if (!currentView && history.state?.fromDetail) {
        history.go(history.state.settings ? -2 : -1);
      } else replace(`#/r/${id}`);
    }
  } else if (view === 'done') {
    show('done');
    renderDone();
  } else {
    const banked = endSession();
    if (pendingReload && !banked && safeToReload()) { location.reload(); return; }
    if (currentView === 'done') {
      workouts.reset();
      showTab('today');
    }
    renderHome();
    show('home');
    if (history.state?.home && !homePath().length) {
      restoreHomePath(history.state.home);
      syncHomeHistory();
    }
    setTimeout(welcomeHome, 700);
  }
}

// ---------- Bottom sheets: pull down to close ----------
// Dragging down from the handle, or anywhere while the sheet is scrolled to the top, moves the
// sheet with the finger; letting go far enough (or with a quick flick) closes it.
function dragToClose(dlg, canClose = () => true) {
  // A tap on the dimmed area around the sheet (the dialog itself, outside its box) closes it too.
  dlg.addEventListener('click', (e) => {
    if (e.target !== dlg || !canClose()) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
  let x0 = 0, y0 = 0, t0 = 0, dy = 0, active = false, dragging = false, pointer = null;
  let settleTimer;
  const reset = () => {
    clearTimeout(settleTimer);
    dlg.style.transition = '';
    dlg.style.translate = '';
  };
  const onHandle = (e) => !!e.target.closest('.sheet-handle, .sheet-title');
  const start = ({ clientX, clientY }) => {
    reset();
    x0 = clientX; y0 = clientY; t0 = performance.now(); dy = 0; active = true; dragging = false;
  };
  dlg.addEventListener('touchstart', (e) => {
    if (pointer !== null || onHandle(e) || e.target.closest('.fs-stage button, .fs-wake-hint') || e.touches.length !== 1 || !canClose() || dlg.scrollTop > 0) return;
    start(e.touches[0]);
  }, { passive: true });
  const move = ({ clientX, clientY }, e) => {
    if (!active) return;
    dy = clientY - y0;
    if (!dragging) {
      if (dy < 0 || Math.abs(clientX - x0) > Math.max(dy, 8)) { active = false; return; }
      // Claim a downward pull at scrollTop 0 before the browser starts a native scroll.
      if (dy > 0 && e.cancelable) e.preventDefault();
      if (dy < 8) return; // a tap that wobbles a little is still a tap
      dragging = true;
    }
    if (e.cancelable) e.preventDefault();
    dlg.style.transition = 'none';
    dlg.style.translate = `0 ${Math.max(0, dy - 8)}px`;
  };
  dlg.addEventListener('touchmove', (e) => {
    if (pointer === null && e.touches.length === 1) move(e.touches[0], e);
  }, { passive: false });
  const end = () => {
    if (!active) return;
    active = false;
    if (!dragging) return;
    dragging = false;
    const fast = dy / Math.max(1, performance.now() - t0) > 0.6;
    const dismiss = (dy > 110 || (fast && dy > 40)) && canClose();
    const ms = calmMode() ? calmMs() : reducedMotion.matches ? 0 : 220;
    if (!ms) {
      if (dismiss) dlg.close();
      return reset();
    }
    dlg.style.transition = 'translate ' + ms + 'ms cubic-bezier(.2,0,0,1)';
    if (dismiss) {
      dlg.style.translate = '0 100%';
      settleTimer = setTimeout(() => { dlg.close(); reset(); }, ms);
    } else {
      dlg.style.translate = '';
      settleTimer = setTimeout(reset, ms + 10);
    }
  };
  const cancel = () => { active = dragging = false; reset(); };
  // Back can interrupt a dismissal. Its old timer must never close a
  // different sheet that reused this dialog in the meantime.
  dlg.addEventListener('close', () => { pointer = null; cancel(); });
  dlg.addEventListener('touchend', () => { if (pointer === null) end(); });
  dlg.addEventListener('touchcancel', () => { if (pointer === null) cancel(); });
  // The handle owns its pointer so a mouse or finger can keep dragging outside the sheet.
  dlg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || !onHandle(e) || !canClose()) return;
    pointer = e.pointerId;
    dlg.setPointerCapture(pointer);
    start(e);
  });
  dlg.addEventListener('pointermove', (e) => { if (pointer === e.pointerId) move(e, e); });
  dlg.addEventListener('pointerup', (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    end();
  });
  dlg.addEventListener('lostpointercapture', (e) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    cancel();
  });
}
for (const s of [homeSheet, langSheet, flexSheet, movePreview]) dragToClose(s);
dragToClose(fibSheet, () => !merging);

// ---------- Safety note ----------
// Shown once on first launch (and any time from the link at the bottom of home).
const dlgSafety = $('#dlg-safety');
const SAFETY_ICONS = ['local_fire_department', 'warning', 'air', 'medical_services'];
function openSafety() {
  $('#safety-list').innerHTML = t('safetyItems').map((s, i) => `<li><span aria-hidden="true" class="ms">${SAFETY_ICONS[i] || 'check'}</span><span>${esc(s)}</span></li>`).join('');
  if (!dlgSafety.open) dlgSafety.showModal();
}
$('#btn-safety').onclick = openSafety;
// Show before the first interaction, including a direct link to a routine.
// Escape or Android Back can dismiss this visit but do not acknowledge future visits.
const SAFETY_KEY = 'fibbies.safety-seen';
function showFirstVisitNote() {
  try { if (localStorage.getItem(SAFETY_KEY)) return; } catch { /* private browsing */ }
  openSafety();
}
function welcomeHome() {
  if (!calmMode() && !quietReturn && currentView === 'home' && !workouts.group && !workouts.searching) palWelcome();
}
$('#dlg-safety-ok').onclick = () => {
  try { localStorage.setItem(SAFETY_KEY, '1'); } catch { /* private browsing */ }
  dlgSafety.close();
};
dlgSafety.addEventListener('close', welcomeHome);

// Number dialogs in the order they open, so Back can close the one on top.
let dialogSeq = 0;
function topDialog() {
  return [...document.querySelectorAll('dialog[open]')].sort((a, b) => (Number(a.dataset.seq) || 0) - (Number(b.dataset.seq) || 0)).pop();
}
const dialogWatch = new MutationObserver(ms => {
  for (const { target } of ms) {
    if (target.open) { hidePalNote(); target.dataset.seq = String(++dialogSeq); }
  }
  syncHomeHistory();
});
document.querySelectorAll('dialog').forEach((d) => {
  dialogWatch.observe(d, { attributes: true, attributeFilter: ['open'] });
  d.addEventListener('close', wakeFigures);
  d.addEventListener('close', refreshIfNewDay);
  d.addEventListener('close', showLevelNotice);
});

// ---------- Keeping data safe ----------
const refreshProgress = () => refreshDashboard({ keepFinder: true });
function refreshDashboard({ keepFinder = false } = {}) {
  if (session || currentView !== 'home') return;
  if (!settingsView.hidden) {
    homeStale = true;
    return;
  }
  const dialog = document.querySelector('dialog[open]');
  if (dialog) dialog.addEventListener('close', keepFinder ? refreshProgress : refreshDashboard, { once: true });
  // Progress doesn't change the catalog. Keep the current row, scroll and
  // focus when another tab earns a reward or edits its favorites.
  else renderHome({ keepFinder });
}
// Another open copy of the app (a browser tab next to the installed app) changed the saved data.
window.addEventListener('storage', (e) => {
  if (e.storageArea !== localStorage) return;
  if (e.key === null || e.key === 'limber.history') log = readLog();
  if ((e.key === null || e.key === 'limber.profile') && fibSheet.open && !merging) renderFib();
  if (e.key === null || e.key === 'limber.favorites') syncFavoriteButtons(readPins());
  if (e.key === null || e.key === 'limber.settings') {
    Object.assign(settings, defaults, readSettings());
    applySettings();
    if (settings.lang && settings.lang !== getLang()) setLang(settings.lang);
    if (!settingsView.hidden) syncSettings();
    else if (currentView === 'detail') refreshDetail();
    setSoundIcon();
  }
  if ([null, 'limber.history', 'limber.profile', 'limber.settings'].includes(e.key)) refreshOpenProgress();
  if (e.key === null || e.key === 'limber.settings') refreshDashboard();
  else if (e.key.startsWith('limber.')) refreshProgress();
});
// A second practice can finish while the previous save is waiting for its turn.
// Keep each failed result until its own Retry or Close.
const queuedRetries = [];
function retrySave(retry, cancel) {
  if (saveDialog.onclose) {
    queuedRetries.push([retry, cancel]);
    return;
  }
  saveDialog.returnValue = '';
  saveDialog.onclose = () => {
    saveDialog.onclose = null;
    if (saveDialog.returnValue === 'retry') retry();
    else cancel?.();
    if (queuedRetries.length) retrySave(...queuedRetries.shift());
  };
  saveDialog.showModal();
}
onSaveFail(() => queueMicrotask(() => {
  if (!saveDialog.open && settingsView.hidden) snackbar(t('saveFailed'));
}));

// Backup code: copy all progress as text, or restore it on this phone.
const dlgBackup = $('#dlg-backup');
$('#set-backup-copy').onclick = async () => {
  let code;
  try { code = makeBackupCode(); } catch (error) {
    return backupNote(t(error instanceof SyntaxError ? 'backupDamaged' : 'saveFailed'));
  }
  if (!code) return backupNote(t('backupUnavailable'));
  let copied = false;
  try { await navigator.clipboard.writeText(code); copied = true; } catch { /* fall back to showing it */ }
  if (copied) { backupNote(t('backupCopied')); return; }
  openBackup(code); // no clipboard access: show the code selected so it can be copied by hand
};
$('#set-backup-restore').onclick = () => openBackup('');
function openBackup(code) {
  const ta = $('#backup-text');
  ta.value = code;
  ta.readOnly = !!code;
  $('#backup-msg').textContent = code ? t('backupCopyHand') : '';
  $('#dlg-backup-ok').hidden = !!code;
  $('#dlg-backup-ok').textContent = t('backupRestoreBtn');
  backupPending = null;
  dlgBackup.showModal();
  if (code) { ta.focus(); ta.select(); } else ta.focus();
}
$('#dlg-backup-cancel').onclick = () => dlgBackup.close();
let backupPending = null; // a valid code waiting for the second tap ("Replace")
$('#backup-text').addEventListener('input', () => { backupPending = null; $('#dlg-backup-ok').textContent = t('backupRestoreBtn'); });
function confirmBackup(backup, changed = false) {
  const before = snapshotProgress();
  backupPending = { ...backup, before };
  const level = levelProgress(xpOf(backup.data)).level;
  const prompt = t('backupConfirm', { level, here: levelProgress(xpOf(before)).level });
  $('#backup-msg').textContent = changed ? t('backupChanged') + ' ' + prompt : prompt;
  $('#dlg-backup-ok').textContent = t('backupReplace');
}
$('#dlg-backup-ok').onclick = async () => {
  if (!backupPending) {
    const b = readBackupCode($('#backup-text').value);
    if (!b) { $('#backup-msg').textContent = t('backupInvalid'); return; }
    try { confirmBackup(b); } catch { $('#backup-msg').textContent = t('saveFailed'); }
    return;
  }
  const b = backupPending;
  $('#dlg-backup-ok').disabled = true;
  try {
    const restored = await withProfileLock(() => {
      if (!dlgBackup.open || backupPending !== b) return false;
      // Another tab may have earned a chest since the first confirmation.
      if (!replaceProgress(b.data, b.before)) { confirmBackup(b, true); return false; }
      return true;
    });
    if (!restored) return;
  } catch {
    $('#backup-msg').textContent = t('saveFailed');
    return;
  } finally { $('#dlg-backup-ok').disabled = false; }
  try { sessionStorage.setItem('fibbies.restored-backup', '1'); } catch { /* ignore */ }
  location.reload();
};
// A short note in place of the backup row's subtitle (snackbars sit behind the open sheet).
function backupNote(text) {
  const el = $('#set-backup-copy small');
  el.textContent = text;
  clearTimeout(backupNote.t);
  backupNote.t = setTimeout(() => { el.textContent = t('backupCopySub'); }, 3500);
}

// ---------- Boot ----------
// iOS Safari ignores user-scalable=no in the viewport tag: stop its pinch gesture here.
document.addEventListener('gesturestart', (e) => e.preventDefault());
if (isNative) document.documentElement.classList.add('native');
else requestPersistence(); // ask the browser not to clear the site's data when space runs low
if (!history.state) history.replaceState({ d: 0 }, '', location.href);
// A direct link still needs a parent for the same Back behavior as a tap.
if (!depth() && /^#\/(r|play)\//.test(location.hash)) {
  const target = location.href;
  history.replaceState({ d: 0 }, '', '#/');
  history.pushState({ d: 1 }, '', target);
}
if (settings.lang !== getLang()) setLang(settings.lang);
localizeContent();
translateDom();
applySettings();
// One-time notice: the level curve got steeper, so existing players may see a lower level.
try {
  if (!localStorage.getItem('limber.levels-v2')) {
    if (loadProfile().xp > 0) levelNoticePending = true;
    else localStorage.setItem('limber.levels-v2', '1');
  }
} catch { /* ignore */ }
setSoundIcon();
route();
if (currentView && history.state?.settings) enterSettings();
showFirstVisitNote();
window.__booted = true;
native.hideSplash();
try {
  if (sessionStorage.getItem('fibbies.restored-backup')) { sessionStorage.removeItem('fibbies.restored-backup'); setTimeout(() => snackbar(t('backupDone')), 600); }
} catch { /* ignore */ }
// Left over from older versions: the cloud save, and saved filters (they now start empty each launch).
try { for (const k of ['fibbies.cloud', 'limber.cat', 'limber.focus']) localStorage.removeItem(k); } catch { /* ignore */ }
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { wakeFigures(); refreshIfNewDay(); welcomeHome(); showLevelNotice(); return; }
  stopTabMotion();
  closeCamera();
  cancelFlight();
  resumeAfterEnd = null;
  resumeAfterSettings = null;
  if (session && !session.finished && !session.paused) { session.pause(); setPausedUI(true); wakeLock.off(); }
  if (pendingReload && safeToReload()) location.reload(); // apply a waiting update while nobody is looking
});

// Android hardware back: close dialogs first, confirm before leaving a session, exit from home.
native.onBackButton(() => {
  // The most recently opened dialog is the one on top (DOM order says nothing about that).
  const open = topDialog();
  if (open) { dismissTop(open); return; }
  if (!settingsView.hidden) { exitSettings(); return; }
  if (currentView === 'player' && session && !session.finished) { confirmEnd(); return; }
  if (currentView === 'home') return homeBack();
  if (currentView === 'done') return returnHome();
  back();
});
$('#boot-fail').hidden = true; // in case the safety net fired during a slow load

// Service worker: offline + atomic updates. When a new version takes over, reload once
// so the page never runs a mix of old and new files. Skipped on localhost for development.
// The native app ships its files inside the APK, so it needs no service worker.
if (!isNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (local) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  } else {
    // On a first visit the initial claim is not an update, so skip exactly that one.
    let skipNext = !navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (skipNext) { skipNext = false; return; }
      if (reloaded) return;
      if (!safeToReload() || currentView !== 'home') { pendingReload = true; return; }
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then((reg) => {
        // Installed apps can stay open for days: check for a new version when brought back.
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
      }).catch(() => {});
    });
  }
}
