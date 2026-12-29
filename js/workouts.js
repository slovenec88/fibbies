import { ROUTINES, FOCUS, routineSeconds } from './data.js';
import { breathingInfo, breathingThumb, startBreathing } from './breathing.js';
import { shakingInfo, shakingThumb, startShaking } from './shaking.js';
import { critterSVG, esc } from './critter.js';
import { fibbie } from './fibbies.js';
import { Figure } from './figure.js';
import { t } from './i18n.js';

const goals = [
  ['before', 'sprinty', '#ffdfb8', '#f08d53', '#633000', 'sun'],
  ['strength', 'quaddy', '#f8edb4', '#d29a37', '#473400', 'peaks'],
  ['after', 'hippy', '#bcefdc', '#4ab89a', '#054c42', 'leaves'],
  ['quick', 'hammy', '#ffd6df', '#eb859a', '#712643', 'flowers'],
  ['evening', 'snoozy', '#ddd5ff', '#9988e9', '#3a2a76', 'moon'],
  ['breath', 'zenny', '#cbe6ff', '#679ce5', '#193d79', 'water'],
];
const areas = {
  back: 'lower-back-after back-relief strong-back upper-back back-builder posture-plus desk-reset',
  neck: 'neck-shoulders desk-reset upper-warmup arms-shoulders strong-shoulders upper-back',
  hips: 'tight-hips bedtime-hips glutes-hips glute-builder',
  legs: 'strong-legs leg-day calf-sos runner-warmup glutes-hips post-run-reset',
  core: 'core-basics core-circuit core-stability',
  arms: 'arms-shoulders upper-builder upper-warmup',
  feet: 'happy-feet strong-feet calf-sos',
  full: 'head-to-toe full-warmup full-cooldown full-body full-circuit full-endurance top5-strength',
};
const goalName = key => key === 'breath' ? t('mindfulnessTitle') : t('workouts')[key];
const art = ([k, id, bg, c, ink, theme], index) => {
  const sceneArt = {
    sun: '<circle cx="32" cy="57" r="13" fill="#fff9cd"/><path class="drift" d="M7 67q0-6 7-5 5-12 15 0 7 0 7 5" fill="white"/>',
    peaks:
      '<path d="M0 94L38 44 72 94M32 87L61 53 89 87" opacity=".58"/><path fill="#fffcee" d="M25 61l13-17 13 19-9-5-5 6-4-7z"/><path class="drift" fill="white" d="M5 56q0-5 5-4 5-10 12 0 6 0 6 4"/>',
    leaves:
      '<path class="sway" d="M14 93Q-2 79 5 54Q26 57 24 92M22 93Q12 60 49 48Q48 81 22 93M24 96Q42 68 64 77Q53 96 24 96" opacity=".76"/>',
    flowers:
      '<g class="sway"><path d="M26 96L29 62M27 86Q6 83 11 72Q24 70 27 86M27 80Q33 67 44 70Q42 82 27 80" stroke="currentColor" stroke-width="2"/><path fill="#fff6ec" d="M29 56c3-14 17-5 8 3 15 1 5 16-5 6 2 17-15 10-8-1-15 6-13-11 0-5-8-10 5-16 5-3"/><circle fill="#ffb745" cx="29" cy="61" r="5"/></g>',
    moon: '<path fill="#fff9cf" d="M34 42a15 15 0 1 0 14 22Q27 67 34 42"/><path class="glow" fill="white" d="M58 44l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM9 35l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>',
    water:
      '<g class="bubbles" stroke="white" stroke-width="2" fill="#ffffff38"><circle cx="38" cy="51" r="8"/><circle cx="19" cy="65" r="5"/><circle cx="55" cy="66" r="3"/></g>',
  }[theme];
  return `<button class="place" data-goal="${k}" style="--delay:-${index * 0.8}s;--wash:${bg};--hill:${c};--ink:${ink}">
    <b>${esc(goalName(k))}</b>
    <svg class="land" aria-hidden="true" viewBox="0 0 160 110" preserveAspectRatio="xMidYMax meet">
      ${sceneArt}
      <path opacity=".34" d="M0 87Q30 69 70 80T160 62V110H0Z"/>
      <path opacity=".58" d="M0 81Q24 100 90 90T160 84V110H0Z"/>
      <ellipse fill="#251130" opacity=".16" cx="118" cy="98" rx="26" ry="4"/>
    </svg>
    ${critterSVG(fibbie(id, 1))}
  </button>`;
};

const sections = {
  run: 'runner-warmup race-day-primer',
  lift: 'upper-warmup gym-warmup',
  daily: 'top5-before dynamic-warmup full-warmup',
  lower: 'tight-hips lower-back-after',
  longDay: 'long-run-recovery full-cooldown gym-cooldown',
  post: 'top5-after post-run-reset',
  desk: 'desk-reset work-break',
  reset: 'two-minute five-minute-fix calf-sos',
  tension: 'neck-shoulders back-relief bedtime-hips',
  bed: 'evening-unwind top5-evening long-wind-down head-to-toe',
};

// The order is editorial. A body area uses its own shortlist across workout types.
const featured = [
  'two-minute',
  'neck-shoulders',
  'runner-warmup',
  'tight-hips',
  'top5-strength',
  'core-basics',
  'upper-back',
  'strong-legs',
  'hiit-starter',
  'desk-reset',
  'evening-unwind',
];
for (const groups of [areas, sections]) {
  for (const key of Object.keys(groups)) groups[key] = groups[key].split(' ');
}
const normalize = (text) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[-’']/g, ' ').replace(/\s+/g, ' ').trim();
const icon = (glyph, label, act) =>
  `<button class="round" data-hue data-act="${act}" aria-label="${esc(label)}"><span class="ms" aria-hidden="true">${glyph}</span></button>`;

export function createWorkouts({
  catalog,
  homeScroll,
  navigationChanged,
  settings,
  saveSetting,
  beginQuietReturn,
  currentHabitat,
  durationBadge,
  movesText,
  heroStretch,
  staticFig,
  animate,
  wakeFigures,
  revealChange,
}) {
  const root = catalog.querySelector('#finder');
  const find = (selector) => root.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target.matches('.place')) {
        entry.target.classList.toggle('visible', entry.isIntersecting);
        continue;
      }
      entry.target.inView = entry.isIntersecting;
      if (entry.isIntersecting) wakeFigures();
    }
  });
  document.addEventListener('visibilitychange', () => root.classList.toggle('paused', document.hidden));
  let group = '',
    sub = '',
    limit = 0,
    offset = 0,
    term = '',
    search = false,
    landingScroll = 0,
    searchScroll = 0;
  const label = (key) => goalName(key) ?? t('focus.' + key);
  const category = (r) => (r.cat === 'strength' ? 'power' : r.cat === 'breath' ? 'breath' : 'stretch');

  function section(r) {
    if (areas[group]) return label(r.cat === 'strength' ? 'strength' : 'release');
    if (group === 'strength') return label(r.focus);
    if (group === 'all') return label(r.cat);
    if (group === 'breath') return label('guided');
    return label(Object.keys(sections).find((key) => sections[key].includes(r.id)) || r.cat);
  }

  function results() {
    const query = normalize(term);
    const words = query.split(' ');
    const breathing = ['slow', 'long', 'box', 'hum', 'focus'].map(id => breathingInfo(id, settings));
    breathing.push(shakingInfo(settings));
    for (const r of breathing) r.cat = 'breath';
    const rows = [];
    for (const r of [...ROUTINES, ...breathing]) {
      let rank;
      if (search) {
        const aliases = Object.keys(areas)
          .filter((key) => areas[key].includes(r.id))
          .map(label);
        const keywords = [r.title, r.meta ?? label(r.id), label(r.cat), label(category(r)), ...aliases, sectionForSearch(r)];
        if (['slow', 'long', 'box'].includes(r.id)) keywords.push(label(r.id));
        if (r.focus) keywords.push(label(r.focus));
        const haystack = normalize(keywords.join(' '));
        if (!words.every((w) => haystack.includes(w))) continue;
        rank = normalize(r.title).includes(query) ? 0 : 1;
      } else {
        if (areas[group] ? !areas[group].includes(r.id) : group !== 'all' && group !== r.cat) continue;
        if (sub && sub !== r.focus && sub !== category(r)) continue;
      }
      const seconds = r.duration ?? routineSeconds(r, settings.scale);
      if (!search) {
        if (limit && Math.round(seconds / 60) > limit) continue;
        const priority = featured.indexOf(r.id);
        if (areas[group]) rank = areas[group].indexOf(r.id);
        else if (limit) rank = seconds;
        else rank = priority < 0 ? featured.length + seconds : priority;
      }
      rows.push({ r, seconds, rank });
    }
    return rows.sort((a, b) => a.rank - b.rank);
  }

  function sectionForSearch(r) {
    if (r.cat === 'breath') return t('workouts').breath;
    return r.cat === 'strength' ? label('strength') : t('stretchingTitle');
  }

  function card({ r, seconds }, wide = false) {
    const breath = r.cat === 'breath';
    const b = document.createElement('button');
    b.className = 'routine-card ripple';
    b.dataset.hue = '';
    if (breath) {
      b.dataset.breath = r.id;
      b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = `<span class="rc-thumb" aria-hidden="true"></span>
        <span><span class="rc-title">${esc(r.title)}</span><span class="rc-meta">${esc(r.meta)}</span></span>
        ${durationBadge(seconds)}`;
      const thumb = b.querySelector('.rc-thumb');
      if (r.id === 'shake') thumb.append(shakingThumb());
      else thumb.innerHTML = breathingThumb(r.id);
    } else {
      b.style.setProperty('--h', r.hue);
      b.dataset.open = r.id;
      const caption = search ? label(category(r)) + ' · ' + movesText(r) : label(r.id);
      b.innerHTML = `<span class="rc-thumb"></span><div><div class="rc-title">${esc(r.title)}</div><div class="rc-meta">${esc(caption)}</div></div>${durationBadge(seconds)}`;
      const thumb = b.querySelector('.rc-thumb');
      if (wide && !reduced.matches) {
        const figure = new Figure(heroStretch(r));
        figure.fit();
        figure.animate(1.6);
        thumb.append(figure.svg);
        watch.observe(thumb);
        animate(figure, {
          offset: 1.6,
          paused: () => !thumb.inView || catalog.hidden || reduced.matches || document.hidden,
        });
      } else thumb.append(staticFig(heroStretch(r), 0.6));
    }
    if (wide) {
      const mount = document.createElement('span');
      mount.className = 'mount';
      mount.append(b.querySelector('.rc-thumb'), b.querySelector('.rc-dur'));
      b.classList.add('widePick');
      b.replaceChildren(mount);
      b.insertAdjacentHTML(
        'beforeend',
        `<span class="intro"><b>${esc(r.title)}</b><span>${esc(r.meta ?? label(r.id))}</span></span>`,
      );
    }
    return b;
  }

  function showPick(rows) {
    const pick = rows[offset % rows.length];
    root.style.setProperty('--h', pick.r.hue ?? 'var(--breath-h)');
    const title = areas[group] ? category(pick.r) + 'Pick' : 'pick';
    find('.pickTitle strong').textContent = label(title);
    const previous = find('.widePick');
    if (previous) {
      watch.unobserve(previous.querySelector('.rc-thumb'));
      previous.replaceWith(card(pick, true));
    } else find('.pickTitle').after(card(pick, true));
  }

  function renderList() {
    watch.disconnect();
    const box = find('#hits');
    const rows = results();
    catalog.dataset.safety = rows.some(({ r }) => category(r) === 'stretch') ? 'yes' : 'no';
    if (!rows.length) {
      box.innerHTML = `<p class="none" role="status">${search ? esc(label('noMatch')) : esc(label('noTime')) + '<button class="home-link" data-act="clear">' + esc(label('clear')) + '</button>'}</p>`;
      return;
    }
    if (search) {
      box.replaceChildren(...rows.map((row) => card(row)));
      return;
    }
    if (group === 'all') {
      box.replaceChildren();
    } else {
      const swap =
        rows.length > 1
          ? `<button data-hue data-act="next"><span class="ms" aria-hidden="true">shuffle</span>${esc(label('more'))}</button>`
          : '';
      box.innerHTML = `<div class="pickTitle"><strong></strong>${swap}</div>`;
      showPick(rows);
      if (rows.length === 1) return;
    }
    const groups = new Map();
    for (const row of rows) {
      const key = section(row.r);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    for (const [name, list] of groups) {
      const h = document.createElement('h3');
      h.textContent = name;
      box.append(h);
      list.sort((a, b) => a.seconds - b.seconds).forEach((row) => box.append(card(row)));
    }
  }

  function filters() {
    const choices =
      group === 'strength' ? FOCUS.map((f) => f.id) : group === 'all' ? ['all', 'stretch', 'power', 'breath'] : [];
    let html = '';
    if (choices.length) {
      const chips = choices.map(
        (key) =>
          `<button data-sub="${key}" aria-pressed="${key === (sub || 'all')}">${esc(key === 'all' ? t('focus.all') : label(key))}</button>`,
      );
      html += '<div class="subjects" data-hue>' + chips.join('') + '</div>';
    }
    if (group === 'breath' || sub === 'breath') return html + `<p class="breathHint">${esc(label('hint'))}</p>`;
    const options = [0, 5, 10, 15].map(
      (n) =>
        `<option value="${n}" ${limit === n ? 'selected' : ''}>${esc(n ? label('upTo').replace('{n}', n) : label('any'))}</option>`,
    );
    return (
      html + `<div class="order"><label>${esc(label('time'))} <select data-hue>${options.join('')}</select></label></div>`
    );
  }

  function render() {
    watch.disconnect();
    const home = !group && !search;
    if (home) root.style.removeProperty('--h');
    catalog.dataset.home = home ? 'yes' : 'no';
    catalog.dataset.safety = 'yes';
    const backButton = home ? '' : icon('arrow_back', t('back'), 'back');
    const title = search
      ? `<input type="search" aria-label="${esc(label('search'))}" placeholder="${esc(label('search'))}">`
      : `<h2>${esc(home ? t('navWorkouts') : label(group))}</h2>${icon('search', label('search'), 'search')}`;
    root.innerHTML = `<div class="finderTop">${backButton}${title}</div>`;
    if (home) {
      const buttons = Object.keys(areas)
        .map((key) => `<button data-goal="${key}">${esc(label(key))}</button>`)
        .join('');
      root.insertAdjacentHTML(
        'beforeend',
        `<div class="places">${goals.map(art).join('')}</div>
       <h3>${esc(label('focus'))}</h3><div class="areas">${buttons}</div>
       <button class="seeAll" data-goal="all">${esc(label('all'))} <span class="ms" aria-hidden="true">chevron_right</span></button>`,
      );
      root.querySelectorAll('.place').forEach((tile) => watch.observe(tile));
    } else {
      root.insertAdjacentHTML(
        'beforeend',
        (search ? '' : filters()) + '<div id="hits" class="routine-list"></div>',
      );
      if (search) find('input').value = term;
      renderList();
    }
  }

  function change(focus, scroll = 0) {
    render();
    homeScroll.scrollTop = scroll;
    revealChange(find('#hits') || find('.places'));
    navigationChanged();
    find(focus)?.focus({ preventScroll: true });
  }
  function reset() {
    group = sub = term = '';
    limit = offset = 0;
    search = false;
    render();
  }
  function back() {
    if (search) {
      search = false;
      term = '';
      change('[data-act=search]', searchScroll);
    } else if (group) {
      const last = group;
      group = sub = '';
      limit = offset = 0;
      change('[data-goal="' + last + '"]', landingScroll);
    } else return false;
    return true;
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { act, goal, sub: choice, breath } = button.dataset;
    if (breath) {
      const dialog = document.querySelector('#breathe');
      if (dialog.open || dialog.onclose) return;
      beginQuietReturn();
      if (breath === 'shake') startShaking(currentHabitat(), settings, saveSetting);
      else startBreathing(breath, currentHabitat(), settings, saveSetting, () => {
        renderList();
        const selector = '[data-breath="' + breath + '"]';
        const kind = button.classList.contains('widePick') ? '.widePick' : ':not(.widePick)';
        (find(selector + kind) ?? find(selector) ?? find('[data-act=back]')).focus({ preventScroll: true });
      });
      return;
    }
    if (goal) {
      landingScroll = homeScroll.scrollTop;
      group = goal;
      sub = '';
      limit = offset = 0;
      change('[data-act=back]');
    } else if (choice) {
      sub = choice === 'all' ? '' : choice;
      offset = 0;
      if (sub === 'breath') limit = 0;
      change('[data-sub="' + choice + '"]');
    } else if (act === 'next') {
      offset++;
      showPick(results());
      revealChange(find('.widePick'));
      find('[data-act=next]').focus({ preventScroll: true });
    } else if (act === 'back') back();
    else if (act === 'search') {
      searchScroll = homeScroll.scrollTop;
      search = true;
      change('input');
    } else if (act === 'clear') {
      limit = offset = 0;
      change('select');
    }
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('select')) {
      limit = Number(e.target.value);
      offset = 0;
      renderList();
      revealChange(find('#hits'));
    }
  });
  root.addEventListener('input', (e) => {
    if (e.target.matches('input')) {
      term = e.target.value;
      homeScroll.scrollTop = 0;
      renderList();
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && back()) e.preventDefault();
  });
  reduced.addEventListener('change', () => {
    if (group && !search) renderList();
  });
  function restore(goal, searching) {
    const valid = goal === 'all' || Object.hasOwn(areas, goal) || goals.some(([id]) => id === goal);
    if (group !== (valid ? goal : '')) {
      reset();
      if (valid) group = goal;
    }
    search = searching;
    render();
  }
  return { render, reset, back, restore, get group() { return group; }, get searching() { return search; } };
}
