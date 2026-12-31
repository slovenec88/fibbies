(() => {
  // A fresh in-memory save for every restart. Nothing in this demo reaches the device profile.
  for (const name of ['localStorage', 'sessionStorage']) {
    const data = new Map();
    Object.defineProperty(window, name, { value: {
      get length() { return data.size; },
      key: i => [...data.keys()][i] ?? null,
      getItem: key => data.get(key) ?? null,
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: key => data.delete(key),
      clear: () => data.clear(),
    } });
  }
  history.replaceState({d:0}, '', location.href.split('#')[0]);
  for (const key of ['pushState','replaceState']) {
    const update = history[key].bind(history);
    history[key] = (state, title, url) => update(state, title,
      url?.startsWith('#') ? location.href.split('#')[0] + url : url);
  }
  window.fetch = async () => new Response('{}', { status: 404 });
  localStorage.setItem('fibbies.safety-seen', '1');
  localStorage.setItem('limber.levels-v2', '1');
  localStorage.setItem('limber.settings', JSON.stringify({
    lang: 'en', theme: 'dark', calm: parent.demoCalm, voice: false, breathGuidance: 'silent',
  }));
  localStorage.setItem('limber.profile', JSON.stringify({
    xp: 420000, fibers: 420000,
    fibs: ['quaddy', 'zenny', 'hippy'].flatMap((sp, i) =>
      [3, 2, 1, 1].map((stage, j) => ({ k: sp + '@' + stage, at: 100 + i * 4 + j }))),
  }));
})();
