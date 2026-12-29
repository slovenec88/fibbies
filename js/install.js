import { isNative } from './native.js';

export function setupInstallPrompt() {
  const standalone = matchMedia('(display-mode: standalone)');
  if (isNative || navigator.standalone || standalone.matches) return;

  const settings = document.getElementById('install-settings');
  const settingsButton = document.getElementById('set-install');
  const help = document.getElementById('install-help');
  const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const androidMobile = /Android/.test(navigator.userAgent);
  const firefox = /Firefox\/(\d+)/.exec(navigator.userAgent);
  const firefoxWindows = firefox && Number(firefox[1]) >= 143 && /Windows/.test(navigator.userAgent);
  document.getElementById('install-help-apple').hidden = !appleMobile;
  const helpText = document.getElementById('install-help-android');
  helpText.hidden = appleMobile || !(androidMobile || firefoxWindows);
  if (firefoxWindows) helpText.dataset.i18n = 'installHelpWindows';
  let offer = null;
  let installed = false;

  const refresh = () => {
    const available = !installed && !standalone.matches;
    settingsButton.hidden = !available || !offer;
    help.hidden = !available || !!offer || !(appleMobile || androidMobile || firefoxWindows);
    settings.hidden = settingsButton.hidden && help.hidden;
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    offer = event;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    refresh();
  });
  standalone.addEventListener('change', refresh);

  const install = async () => {
    if (!offer) return;
    const prompt = offer;
    offer = null;
    settingsButton.disabled = true;
    try {
      await prompt.prompt();
      installed = (await prompt.userChoice).outcome === 'accepted';
    } catch { /* The browser can revoke an offer before it is used. */ }
    finally {
      settingsButton.disabled = false;
      refresh();
    }
  };
  settingsButton.addEventListener('click', install);
  refresh();
}
