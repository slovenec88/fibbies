import { critterSVG } from './critter.js';
import { fibbie } from './fibbies.js';
import { fx, unlockAudio } from './audio.js';
import { bindPull, quiet } from './pull.js';
import { t } from './i18n.js';

export function launchControl(button, start) {
  const time = button.querySelector('#dt-time');
  button.innerHTML = `
<svg viewBox="0 0 340 115" preserveAspectRatio="none" class="launch-elastic" aria-hidden="true">
<path d="M27 42v25M313 42v25" stroke="#77a488" stroke-width="9" stroke-linecap="round"/>
${[0, 1, 2].map((i) => `<path class="rubber" fill="none" stroke="${['#0b644a', '#5cc28d', '#c4f18c'][i]}" stroke-linecap="round" stroke-width="${9 - i * 2}"/>`).join('')}
</svg><span class="launch-buddy">${critterSVG(fibbie('quaddy', 1))}</span><span class="zen-label"></span><span class="zen-total"></span>`;

  button.querySelector('.zen-total').append(time);
  const buddy = button.querySelector('.launch-buddy'),
    rubber = button.querySelectorAll('.rubber'),
    label = button.querySelector('.zen-label');
  function draw(k) {
    rubber.forEach((p, i) => {
      const a = 40 + i * 3,
        b = 53 + 44 * k + i * 3;
      p.setAttribute('d', `M27 ${a} Q120 ${a + 5} 158 ${b}Q170 ${b + 3} 182 ${b} Q221 ${a + 5} 313 ${a}`);
    });
    buddy.style.transform = 'translateY(' + 44 * k + 'px) scale(' + (1 + 0.125 * k) + ',' + (1 - 0.12 * k) + ')';
  }
  const stop = bindPull(
    button,
    'down',
    label,
    t('launchPal'),
    draw,
    () => {
      unlockAudio();
      if (!quiet()) fly(buddy);
      start();
    },
    { travel: 38, focus: false },
  );
  button.setAttribute('aria-label', t('start') + ' · ' + t('launchPal'));
  return stop;
}

function fly(buddy) {
  fx.count(1);
  const b = buddy.getBoundingClientRect(),
    floating = document.createElement('span');
  floating.className = 'launch-flight';
  floating.style.cssText =
    'position:fixed;pointer-events:none;z-index:9999;top:' + b.top + 'px;left:' + b.left + 'px;width:' + b.width + 'px';
  floating.innerHTML = critterSVG(fibbie('quaddy', 1));
  document.body.appendChild(floating);

  const dy = -b.top * 0.71;
  const flight = floating.animate(
    [
      { transform: 'scale(1.13,.78)' },
      { transform: 'translateY(' + dy * 0.44 + 'px) scale(.84,1.3)', offset: 0.28 },
      { transform: 'translateY(' + dy + 'px) rotate(12deg) scale(1.42)', offset: 0.7, opacity: 1 },
      { transform: 'translateY(' + (dy - 48) + 'px) scale(.52)', opacity: 0 },
    ],
    { duration: 725, fill: 'forwards', easing: 'cubic-bezier(.15,.55,.3,1)' },
  );
  for (let j = 0; j < 42; j++) {
    const dot = document.createElement('i');
    dot.className = 'launch-particle';
    dot.style.cssText =
      'left:' +
      (b.left + b.width * 0.5) +
      'px;top:' +
      (b.top + b.height * 0.5 + dy * (j / 42)) +
      'px;background:' +
      ['#ffb74b', '#fff5a8', '#52bb7f', '#ff8a75'][j % 4];
    document.body.append(dot);
    dot.animate(
      [
        { transform: 'scale(.3)' },
        { transform: 'translate(' + (Math.random() - 0.5) * 122 + 'px,-35px) scale(1.2)', offset: 0.53 },
        { transform: 'translate(' + (Math.random() - 0.5) * 230 + 'px,24px) rotate(200deg)', opacity: 0 },
      ],
      { duration: 620, delay: j * 6, fill: 'both' },
    ).onfinish = () => dot.remove();
  }

  flight.onfinish = flight.oncancel = () => floating.remove();
}
