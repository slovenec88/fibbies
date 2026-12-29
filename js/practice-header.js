import { t } from './i18n.js';
import { setLandscape } from './landscape.js';

// The setup card and the running player share one title and one landscape.
export function practiceHeader(dialog, zone, title, description) {
  const scene = dialog.querySelector('.br-scene');
  const card = document.createElement('div');
  card.className = 'br-card';
  card.innerHTML = `<div class="detail-hero">
    <div class="kicker"><span class="ms filled" aria-hidden="true">spa</span>${t('mindfulnessTitle')}</div>
    <p>${description}</p>
    <div class="detail-stats"></div>
  </div>`;
  scene.before(card);
  card.append(scene);
  setLandscape(scene, zone, card);
  card.insertAdjacentHTML('beforebegin', `<div class="br-header">
    <button class="br-x ms"></button>
    <h1 id="br-heading">${title}</h1>
    <span id="br-count"></span>
  </div>`);
  dialog.querySelector('.lengths').insertAdjacentHTML('beforebegin',
    `<h3 class="br-length-title">${t('thisLength')}</h3>`);
  const heading = dialog.querySelector('#br-heading');
  const count = dialog.querySelector('#br-count');
  const back = dialog.querySelector('.br-x');
  const stats = card.querySelector('.detail-stats');
  back.onclick = () => dialog.close();
  return {
    count,
    state(mode) {
      dialog.dataset.state = mode;
      const setup = mode === 'setup';
      if (setup) card.querySelector('p').before(heading);
      else count.before(heading);
      back.textContent = setup ? 'arrow_back' : 'close';
      back.setAttribute('aria-label', t(setup ? 'back' : 'close'));
    },
    facts(items) {
      stats.replaceChildren(...items.map(text => {
        const pill = document.createElement('span');
        pill.className = 'stat-pill';
        pill.textContent = text;
        return pill;
      }));
    },
  };
}
