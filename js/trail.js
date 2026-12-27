// Home shares its scenery with the album and its lights with the chest sheet.
import { t } from './i18n.js';
import { chestSVG, critterSVG, esc } from './critter.js';
import { fibbie } from './fibbies.js';
import { habitatSVG } from './habitats.js';
import { lightHome } from './challenge.js';
import { TIERS, LONG_SECS, QUESTS } from './rewards.js';
import { unlockAudio, fx } from './audio.js';

const hosts = { reef: 'shelly', jungle: 'moki', snow: 'prancy', savanna: 'sprinty', moon: 'snoozy', alps: 'calfy', glade: 'hippy' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function scenery(id, prefix) {
  const dust = Array.from({ length: id === 'snow' ? 22 : 12 }, (_, i) =>
    `<i style="--dx:${(i % 3 - 1) * 15}px;--x:${(i * 31.7 + 6) % 98}%;--delay:${(i * 1.25) % 9 - 9}s;--du:${4 + i % 5 * 1.4}s;--w:${id === 'reef' ? 4 + i % 4 * 2 : 2 + i % 4}px"></i>`).join('');
  return `<span class="trail-sky">${habitatSVG(id, prefix)}</span><span class="trail-dust" aria-hidden="true">${dust}</span>`;
}

export function habitatNote(id, escaped) {
  const guest = fibbie(escaped || hosts[id]);
  return `<div class="trail-note" data-place="${id}">${scenery(id, 'note')}
    <span class="trail-local" aria-hidden="true">${critterSVG(guest)}</span>
    <div><b>${t('habitats')[id]}</b><span>${escaped ? t('returnTip', { name: esc(guest.name) }) : t('localTip')}</span></div></div>`;
}

export function renderTrail(root, id, trail, escaped, options, previous) {
  const guest = fibbie(escaped || hosts[id]);
  const tier = trail.length;
  const steps = TIERS.map((_, i) => {
    const won = i < tier;
    return `<span class="trail-step ${won ? 'trail-past' : i === tier ? 'trail-next' : ''}">
      ${chestSVG(trail[i] ?? i).replaceAll('chest-glow-g', 'stepGlow' + i)}
      ${won ? '<span class="ms filled">check_circle</span>' : ''}</span>`;
  }).join('');
  root.dataset.place = id;
  root.classList.toggle('trail-back', !!escaped);
  root.innerHTML = `
    ${scenery(id, 'home')}
    <button id="prize" class="ripple" aria-haspopup="dialog">
      <span class="trail-words">
        <span class="trail-location">${t('habitats')[id]}<span class="ms" aria-hidden="true">chevron_right</span></span>
        <strong></strong><span class="trail-story"></span>
      </span>
      <span class="trail-strip" role="img" aria-label="${tier} / 4">${steps}</span>
    </button>
    <div class="trail-scene">
      <span class="trail-shadow"></span><span class="trail-wish"></span>
      <button class="trail-guest" aria-label="${esc(guest.name)}">${critterSVG(guest)}</button>
      <span class="trail-box" aria-hidden="true">${chestSVG(tier).replaceAll('chest-glow-g', 'homeGlow')}</span>
      <span class="trail-hearts" aria-hidden="true"><i>♥</i><i>♥</i><i>♥</i></span>
    </div>
    <div class="trail-dock">
      <button class="ripple" id="trail-go" aria-live="polite"></button>
      <button class="ripple" id="trail-pick" aria-label="${esc(t('pickWorkout'))}" aria-haspopup="dialog">
        <span class="ms" aria-hidden="true">expand_more</span>
      </button>
      <span class="trail-pages" aria-hidden="true">${'<i></i>'.repeat(options.length)}</span>
    </div>`;
  lightHome(root.querySelector('.trail-wish'), tier);
  root.querySelector('.trail-box').onclick = () => root.querySelector('#prize').click();
  const friend = root.querySelector('.trail-guest');
  friend.onclick = () => {
    unlockAudio();
    fx.boing();
    if (reduced.matches) return;
    friend.animate([{ translate: '0 0' }, { translate: '-5px -15px', rotate: '-11deg' },
      { translate: '0 4px', rotate: '6deg' }, { translate: '0 -6px' }, { translate: '0 0' }],
      { duration: 650, easing: 'ease-out' });
    root.querySelector('.trail-hearts').animate([{ opacity: 0, translate: '0 10px' },
      { opacity: 1, translate: '0 0', offset: .32 }, { opacity: 0, translate: '0 -23px' }],
      { duration: 1050, easing: 'ease-out' });
  };

  const go = root.querySelector('#trail-go');
  const pages = root.querySelector('.trail-pages');
  const first = options.findIndex(item => previous ? item.id === previous : !item.rank);
  const tomorrow = options.length > QUESTS.length;
  let index = Math.max(0, first);
  function select(delta) {
    index = (index + delta + options.length) % options.length;
    const { id, label, time, rank, aria } = options[index];
    go.dataset.play = id;
    go.setAttribute('aria-label', aria + ', ' + (index + 1) + ' / ' + options.length);
    go.innerHTML = `<span class="ms filled" aria-hidden="true">${rank ? 'replay' : 'play_arrow'}</span>
      <strong>${esc(label)}</strong><small>${time}</small>`;
    pages.style.setProperty('--page', index);
    root.querySelector('#prize strong').textContent = tomorrow ? t('tomorrow') : TIERS[tier].label;
    root.querySelector('.trail-story').textContent = escaped ? t('backAgain', { name: guest.name })
      : rank ? t('repeatFibers') : tomorrow ? t('longAgain', { n: LONG_SECS / 60 })
      : options.some(item => item.rank) ? t('nextKind') : t('firstKind');
    if (delta && !reduced.matches) {
      go.querySelectorAll('strong,small,.ms').forEach(el => el.animate(
        [{ translate: 18 * delta + 'px 0', opacity: .1 }, { translate: '0 0', opacity: 1 }],
        { duration: 185, easing: 'ease-out' }));
    }
  }
  select(0);
  bindSwipe(root, select);
}

// A horizontal swipe anywhere on the scene changes the workout. Vertical pans stay native.
function bindSwipe(root, select) {
  let drag, swiped = false, wheelUntil = 0;
  root.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = e;
    swiped = false;
  };
  root.onpointermove = e => {
    if (drag?.pointerId !== e.pointerId || swiped) return;
    if (!e.buttons) { drag = null; return; }
    const dx = e.clientX - drag.clientX;
    if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(e.clientY - drag.clientY)) return;
    root.setPointerCapture(e.pointerId);
    swiped = true;
  };
  root.onpointercancel = () => { drag = null; };
  root.onpointerup = e => {
    if (drag?.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.clientX;
    if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(e.clientY - drag.clientY)) {
      swiped = true;
      select(dx < 0 ? 1 : -1);
    }
    drag = null;
  };
  root.addEventListener('click', e => {
    if (swiped && e.detail) e.stopPropagation();
  }, true);
  root.onkeydown = e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    select(e.key === 'ArrowLeft' ? -1 : 1);
  };
  root.onwheel = e => {
    if (e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY))) return;
    e.preventDefault();
    if (e.timeStamp >= wheelUntil) select((e.deltaX || e.deltaY) > 0 ? 1 : -1);
    wheelUntil = e.timeStamp + 170;
  };
}
