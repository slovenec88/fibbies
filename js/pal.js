// The Start tab stays alive across all three panels. Only Start gets greetings.
import { getLang, t } from './i18n.js';
import { fmtBig } from './rewards.js';
import { esc } from './critter.js';
import { calmMode } from './calm-motion.js';

const INK = '#2b2233';

// The same drawing as icons/icon.svg: big and low in its tile, the body running off the bottom edge.
// Arms, eyes and mouth are their own groups so they can move.
export const palBody = (height) => `<g class="pal-body">
    <g class="pal-arm pal-arm-l"><path d="M36 64 Q22 48 18 36" stroke="#3fa65a" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="18" cy="36" r="6.5" fill="#93df9f"/></g>
    <g class="pal-arm pal-arm-r"><path d="M84 64 Q98 48 102 36" stroke="#3fa65a" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="102" cy="36" r="6.5" fill="#93df9f"/></g>
    <rect x="26" y="34" width="68" height="${height}" rx="34" fill="#93df9f"/>
    <ellipse cx="60" cy="82" rx="23" ry="19" fill="#fff" opacity=".28"/>
    <g class="pal-eyes"><ellipse cx="47" cy="64" rx="9" ry="10.5" fill="#fff"/><ellipse cx="73" cy="64" rx="9" ry="10.5" fill="#fff"/>
      <circle cx="48" cy="66" r="6.4" fill="${INK}"/><circle cx="74" cy="66" r="6.4" fill="${INK}"/>
      <circle cx="50.5" cy="62.5" r="2.6" fill="#fff"/><circle cx="76.5" cy="62.5" r="2.6" fill="#fff"/></g>
    <path class="pal-happy" d="M39 66 q8 -8 16 0 M65 66 q8 -8 16 0" stroke="${INK}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <ellipse cx="35" cy="77" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".75"/><ellipse cx="85" cy="77" rx="6.5" ry="3.8" fill="#ff8fab" opacity=".75"/>
    <path class="pal-mouth" d="M53.5 76 q3.25 4.2 6.5 0 q3.25 4.2 6.5 0" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path class="pal-grin" d="M51 75 q9 11 18 0 z" fill="${INK}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="27" y="42" width="66" height="9" rx="4.5" fill="#ff5d73"/>
    <path d="M92 46 l12 -6 l-2 10 z M92 47 l13 4 l-8 7 z" fill="#ff5d73"/>
  </g>`;

const current = () => document.querySelector('.view.active .pal svg');
const onStart = () => document.querySelector('.view.active .pal[aria-current]');

/** Adds a class for a moment (a blink, a smile, a stretch), unless one is already running. */
function moment(svg, cls, ms) {
  if (!svg || svg.classList.contains(cls)) return;
  svg.classList.add(cls);
  setTimeout(() => svg.classList.remove(cls), ms);
}

// Its little life: blinks every few seconds, a smile now and then, a stretch every so often, and once
// in a while a note on its own. Only while the home screen is in view.

let kindsToday = null;
let welcomed = false;
export function setupPal() {
  document.querySelector('.pal-note').onclick = hidePalNote;
  const art = document.querySelector('.pal .tab-art');
  art.innerHTML = `<svg class="nav-pal" viewBox="0 14 120 102">
    <g fill="#3fa65a"><ellipse cx="43" cy="104" rx="11" ry="6"/><ellipse cx="77" cy="104" rx="11" ry="6"/></g>
    ${palBody(72)}</svg>`;
  const idle = new Set();
  function later(fn, ms) {
    const timer = setTimeout(() => {
      idle.delete(timer);
      fn();
    }, ms);
    idle.add(timer);
  }
  const every = (min, max, fn) => {
    later(() => {
      const svg = current();
      if (svg && onStart() && !document.hidden && !svg.closest('.quiet-return')) fn(svg);
      every(min, max, fn);
    }, min + Math.random() * (max - min));
  };
  function schedule() {
    for (const timer of idle) clearTimeout(timer);
    idle.clear();
    if (calmMode()) {
      hidePalNote();
      current()?.classList.remove('pal-blink', 'pal-smile', 'pal-stretch');
      return;
    }
    every(2500, 6000, (svg) => {
      moment(svg, 'pal-blink', 180);
      if (Math.random() < 0.2) later(() => moment(svg, 'pal-blink', 180), 260);
    });
    every(9000, 16000, (svg) => moment(svg, 'pal-smile', 1800));
    every(11000, 18000, (svg) => moment(svg, 'pal-stretch', 2200));
    every(40000, 75000, () => { if (kindsToday !== null && !document.querySelector('dialog[open]')) say(false); });
  }
  schedule();
  document.addEventListener('calm-change', schedule);
}

/** Remembers what its notes need, so it can speak up on its own too. Call on every draw. */
export function palContext(kinds, lp) {
  kindsToday = kinds;
  document.querySelector('.pal').setAttribute('aria-description',
    t('knotToGo', { x: fmtBig(lp.need - lp.into), n: lp.level + 1 }));
}

// A note: which ones depend on how many kinds of routine you've done today: none yet (thanks +
// encouragement), one or two (encouragement + thanks), three or four (praise + thanks). The very
// first tap introduces it.
let lastQuote;
let hideT = 0;
function say(tapped, greeting = false) {
  // Calm keeps the mascot's tab response without logging or timing a note
  // the user never sees.
  if (calmMode()) return;
  const tab = onStart();
  if (!tab) return;
  welcomed = true;
  const svg = tab.querySelector('svg');
  moment(svg, 'pal-stretch', 2200);
  moment(svg, 'pal-smile', 1800);
  let msg;
  let met = true;
  try { met = !!localStorage.getItem('fibbies.pal-met'); if (tapped) localStorage.setItem('fibbies.pal-met', '1'); } catch { /* ignore */ }
  const key = 'fibbies.pal-last.' + getLang();
  try { lastQuote = localStorage.getItem(key) ?? lastQuote; } catch { /* storage can be blocked */ }
  if (!met && tapped) msg = t('knotIntro');
  else {
    // The welcome is always a calm thought. Later notes can also reflect today's routines.
    const tier = kindsToday === 0 ? 0 : kindsToday <= 2 ? 1 : 2;
    const notes = greeting || Math.random() < 0.4 ? t('palCalm') : t('knotNotes')[tier];
    const choices = notes.filter(line => line !== lastQuote);
    msg = choices[Math.floor(Math.random() * choices.length)];
  }
  lastQuote = msg;
  try { localStorage.setItem(key, msg); } catch { /* keep the in-page value */ }
  const [text, who] = msg.split(' — ');
  const note = document.querySelector('.pal-note');
  note.innerHTML = `<b>${esc(text)}</b>${who ? `<small>${esc(who)}</small>` : ''}`;
  note.classList.add('show');
  clearTimeout(hideT);
  hideT = setTimeout(hidePalNote, 4800);
}

/** A tap: it stretches, smiles and says something. */
export function palTap() {
  say(true);
}

export function hidePalNote() {
  clearTimeout(hideT);
  const note = document.querySelector('.pal-note');
  note.classList.remove('show');
  for (const line of note.children) line.setAttribute('aria-hidden', 'true');
}

// When the app opens it greets you now and then (about 3 times in 10), not every time.
const GREET_CHANCE = 0.3;
export function palWelcome() {
  if (welcomed || calmMode() || document.hidden || document.querySelector('dialog[open]')) return;
  welcomed = true; // decided once per launch, whether it speaks or not
  if (Math.random() >= GREET_CHANCE) return;
  say(false, true);
}
