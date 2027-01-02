import { STRETCHES, ROUTINES, FOCUS, routineSeconds } from './data.js';
import { breathingInfo, breathingThumb, startBreathing } from './breathing.js';
import { shakingInfo, shakingThumb, startShaking } from './shaking.js';
import { esc } from './critter.js';
import { Figure } from './figure.js';
import { t } from './i18n.js';

const goals = [
  ['before', 'highKnees', '#ffdfb8', '#f08d53', '#633000', .49],
  ['strength', 'airSquat', '#f8edb4', '#d29a37', '#473400', .47],
  ['after', 'lunge', '#bcefdc', '#4ab89a', '#054c42', .43],
  ['quick', 'sideBend', '#ffd6df', '#eb859a', '#712643', .42],
  ['evening', 'seatedFold', '#ddd5ff', '#9988e9', '#3a2a76', .12],
  ['breath', 'butterfly', '#cbe6ff', '#679ce5', '#193d79', .17],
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
  paused,
  revealChange,
}) {
  const root = catalog.querySelector('#finder');
  const find = (selector) => root.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Drawing every static pose in All workouts can block a filter's first
  // frame. The thumbnail slots have fixed dimensions, so fill lower rows
  // just ahead of scrolling, without changing the list or keyboard order.
  const pendingPoses = new WeakMap();
  function drawPose(thumb) {
    const pose = pendingPoses.get(thumb);
    if (!pose || !thumb.isConnected) return;
    thumbnails.unobserve(thumb);
    pendingPoses.delete(thumb);
    thumb.append(staticFig(pose, 0.6));
  }
  const thumbnails = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) if (isIntersecting) drawPose(target);
  }, { root: homeScroll, rootMargin: '200px 0px' });
  let poseFrame;
  // Back can restore a different scroll offset after renderList returns.
  // Fill that viewport before paint, ahead of the observer's first callback.
  function drawVisiblePoses() {
    if (catalog.hidden || homeScroll.hidden) return;
    const { top, bottom } = homeScroll.getBoundingClientRect();
    const visible = [...root.querySelectorAll('#hits .rc-thumb:empty')].filter(thumb => {
      const rect = thumb.getBoundingClientRect();
      return rect.bottom > top && rect.top < bottom;
    });
    visible.forEach(drawPose);
  }
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.inView = entry.isIntersecting;
      if (entry.isIntersecting) wakeFigures();
    }
  });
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

  function all() {
    const breathing = ['slow', 'long', 'box', 'hum', 'focus'].map(id => breathingInfo(id, settings));
    breathing.push(shakingInfo());
    for (const r of breathing) r.cat = 'breath';
    return [...ROUTINES, ...breathing];
  }

  function results() {
    const query = normalize(term);
    const words = query.split(' ');
    const rows = [];
    for (const r of all()) {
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
      const seconds = r.duration ?? routineSeconds(r);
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

  function card({ r, seconds }, mode) {
    const wide = mode === 'pick';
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
      const caption = mode === 'search' ? label(category(r)) + ' · ' + movesText(r) : label(r.id);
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
          paused: () => !thumb.inView || catalog.hidden || paused() || reduced.matches || document.hidden,
        });
      } else if (mode === 'list' || mode === 'search') {
        pendingPoses.set(thumb, heroStretch(r));
        thumbnails.observe(thumb);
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
      previous.replaceWith(card(pick, 'pick'));
    } else find('.pickTitle').after(card(pick, 'pick'));
  }

  function renderList() {
    watch.disconnect();
    thumbnails.disconnect();
    cancelAnimationFrame(poseFrame);
    const box = find('#hits');
    const rows = results();
    catalog.dataset.safety = rows.some(({ r }) => category(r) === 'stretch') ? 'yes' : 'no';
    if (!rows.length) {
      box.innerHTML = `<p class="none" role="status">${search ? esc(label('noMatch')) : esc(label('noTime')) + '<button class="home-link" data-act="clear">' + esc(label('clear')) + '</button>'}</p>`;
      return;
    }
    poseFrame = requestAnimationFrame(drawVisiblePoses);
    if (search) {
      box.replaceChildren(...rows.map(row => card(row, 'search')));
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
      list.sort((a, b) => a.seconds - b.seconds).forEach(row => box.append(card(row, 'list')));
    }
  }

  function filters() {
    const choices =
      group === 'strength' ? FOCUS.map((f) => f.id) : group === 'all' ? ['all', 'stretch', 'power', 'breath'] : [];
    let html = '';
    if (choices.length) {
      const chips = choices.map(
        (key) =>
          `<button class="ripple" data-sub="${key}" aria-pressed="${key === (sub || 'all')}">${esc(key === 'all' ? t('focus.all') : label(key))}</button>`,
      );
      html += '<div class="subjects" data-hue>' + chips.join('') + '</div>';
    }
    const options = [0, 5, 10, 15].map(
      (n) =>
        `<option value="${n}" ${limit === n ? 'selected' : ''}>${esc(n ? label('upTo').replace('{n}', n) : label('any'))}</option>`,
    );
    return (
      html + `<div class="order"><label>${esc(label('time'))} <select data-hue>${options.join('')}</select></label></div>`
    );
  }

  let settleGoals;
  function renderGoals(grid) {
    const poses = goals.map(([key, pose, wash, hill, ink, start]) => {
      const tile = document.createElement('button');
      tile.className = 'place';
      tile.dataset.goal = key;
      tile.style.cssText = `--wash:${wash};--hill:${hill};--ink:${ink}`;
      const figure = new Figure(STRETCHES[pose]);
      figure.fit(10);
      tile.innerHTML = `<b>${esc(goalName(key))}</b>`;
      tile.append(figure.svg);
      grid.append(tile);
      const draw = phase => figure.animate((start + phase) * STRETCHES[pose].period);
      draw(0);
      return draw;
    });
    watch.observe(grid);
    // One instructor completes a cycle, then the next takes over.
    let previous = 0;
    const sequence = animate({
      svg: grid,
      animate(time) {
        const turn = time / 3.5;
        const index = Math.floor(turn) % poses.length;
        if (previous !== index) poses[previous](0);
        poses[index]((1 - Math.cos(Math.PI * (turn % 1))) / 2);
        previous = index;
      },
    }, { paused: () => !grid.inView || reduced.matches || catalog.hidden || document.hidden || paused() });
    // Rest on the same poses as a fresh launch, even when switching mid-step.
    settleGoals = () => {
      poses[previous](0);
      sequence.time = 0;
    };
  }

  function render() {
    watch.disconnect();
    thumbnails.disconnect();
    cancelAnimationFrame(poseFrame);
    settleGoals = null;
    // Keep the search field mounted across midnight and cross-tab refreshes.
    // Replacing a focused input dismisses the phone keyboard and loses the caret.
    const input = search && find('input');
    if (input) {
      input.placeholder = label('search');
      input.setAttribute('aria-label', input.placeholder);
      find('[data-act=back]').setAttribute('aria-label', t('back'));
      if (input.value !== term) input.value = term;
      renderList();
      return;
    }
    const home = !group && !search;
    if (home) root.style.removeProperty('--h');
    catalog.dataset.home = home ? 'yes' : 'no';
    catalog.dataset.safety = 'yes';
    const backButton = home ? '' : icon('arrow_back', t('back'), 'back');
    const action = home ? `<button class="seeAll" data-goal="all">${esc(label('all'))}</button>`
      : icon('search', label('search'), 'search');
    const title = search
      ? `<input type="search" aria-label="${esc(label('search'))}" placeholder="${esc(label('search'))}">`
      : `<h2>${esc(home ? t('workoutPrompt') : label(group))}</h2>${action}`;
    root.innerHTML = `<div class="finderTop">${backButton}${title}</div>`;
    if (home) {
      const buttons = Object.keys(areas)
        .map((key) => `<button data-goal="${key}">${esc(label(key))}</button>`)
        .join('');
      root.insertAdjacentHTML(
        'beforeend',
        `<div class="places"></div>
        <h3>${esc(label('focus'))}</h3><div class="areas">${buttons}</div>`,
      );
      renderGoals(find('.places'));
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

  function openPractice(button, updateRecent) {
    const dialog = document.querySelector('#breathe');
    if (dialog.open || dialog.onclose) return;
    const { breath } = button.dataset;
    beginQuietReturn();
    if (breath === 'shake') startShaking(currentHabitat, settings, saveSetting);
    else startBreathing(breath, currentHabitat, settings, saveSetting, () => {
      updateRecent();
      const selector = '[data-breath="' + breath + '"]';
      if (!group && !search) {
        catalog.querySelector('#mine ' + selector)?.focus({ preventScroll: true });
        return;
      }
      renderList();
      const kind = button.classList.contains('widePick') ? '.widePick' : ':not(.widePick)';
      (find(selector + kind) ?? find(selector) ?? find('[data-act=back]')).focus({ preventScroll: true });
    });
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    const { act, goal, sub: choice } = button.dataset;
    if (goal) {
      landingScroll = homeScroll.scrollTop;
      group = goal;
      sub = '';
      limit = offset = 0;
      change('[data-act=back]');
    } else if (choice) {
      sub = choice === 'all' ? '' : choice;
      offset = 0;
      for (const chip of root.querySelectorAll('[data-sub]')) chip.setAttribute('aria-pressed', chip === button);
      renderList();
      homeScroll.scrollTop = 0;
      revealChange(find('#hits'));
      navigationChanged();
      button.focus({ preventScroll: true });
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
    if (reduced.matches) settleGoals?.();
    if (group && !search) renderList();
    wakeFigures();
  });
  document.addEventListener('calm-change', () => {
    if (settings.calm) settleGoals?.();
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
  const savedCard = r => card({ r, seconds: r.duration ?? routineSeconds(r) });
  return {
    render, reset, back, restore, savedCard, all, openPractice,
    get landingScroll() { return landingScroll; },
    get group() { return group; },
    get searching() { return search; },
  };
}
