// Offline support with atomic updates.
// Every deploy bumps VERSION. A new worker downloads the whole app shell fresh
// (bypassing the HTTP cache) before it takes over, and pages are always served
// from one consistent cache, so old and new files can never be mixed.
const VERSION = 'fibbies-v189';
const SHELL = [
  'js/nap.js', 'js/friend-scene.js',
  'js/sounds/hum10.mp3',
  'js/sounds/hum12.mp3',
  'js/sounds/petal33.mp3',
  'js/sounds/petal55.mp3',
  'js/sounds/petal46.mp3',
  'js/sounds/petal69.mp3',
  'js/sounds/petalbox4.mp3',
  'js/sounds/petalbox6.mp3',
  'js/sounds/petal44.mp3',
  'js/sounds/shake.mp3', 'js/sounds/dance.mp3',
  'js/sounds/glass.wav',
  './', 'calm.css', 'js/calm-motion.js', 'js/calm-burst.js', 'js/settle.js', 'styles.css', 'friends.css', 'manifest.webmanifest', 'js/install.js',
  'js/app.js', 'js/workouts.js', 'js/camp.js', 'js/challenge.js', 'js/trail.js', 'js/friends-ui.js', 'js/habitats.js', 'js/pull.js', 'js/level-meter.js', 'js/knot.js', 'js/pal.js', 'js/version.js', 'js/data.js', 'js/figure.js', 'js/audio.js', 'js/session.js', 'js/wakelock.js',
  'js/rewards.js', 'js/critter.js', 'js/reward-screen.js', 'js/native.js', 'js/i18n.js', 'js/localize.js', 'js/fibbies.js', 'js/flex.js', 'js/merge-fx.js', 'js/fx-canvas.js', 'js/fx-engine.js', 'js/fx-worker.js', 'js/storage.js', 'js/voice-pick.js', 'js/voice-clips.js',
  'js/lang/en-guides.js', 'js/lang/de.js', 'js/lang/es.js', 'js/lang/fr.js', 'js/lang/it.js', 'js/lang/pt.js', 'js/lang/sl.js',
  'fonts/fonts.css', 'fonts/material-symbols-rounded-fallback.woff2', 'fonts/atkinson-hyperlegible-next-latin.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext.woff2',
  'js/landscape.js', 'js/garden.js', 'js/cave.js', 'js/gems.js', 'js/ornaments.js', 'js/camera.js', 'js/breathing.js', 'js/practice-header.js', 'js/shaking.js', 'js/shake-motion.js', 'js/breath-patterns.js', 'js/launch.js',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];

// Clients predating the cave reject unknown species on save. Let all tabs of
// the previous worker close before exposing the new drops.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))),
  );
});

// Recorded voice lines are named by their content, so a file never changes: they live in their own
// cache that survives app updates (js/voice-clips.js removes ones the index no longer lists).
const VOICE = 'fibbies-voice';

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fibbies-') && k !== VERSION && k !== VOICE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin !== location.origin) return;

  if (/\/voice\/[a-z]{2}\//.test(url.pathname)) {
    e.respondWith(caches.open(VOICE).then(async (c) => {
      const isIndex = url.pathname.endsWith('/index.json');
      // The index can change with an update: network first. Recordings never change: cache first.
      if (!isIndex) { const hit = await c.match(req); if (hit) return hit; }
      try {
        const res = await fetch(req, isIndex ? { cache: 'no-cache' } : undefined);
        // A temporary server error shouldn't silence a downloaded language.
        if (isIndex && res.status >= 500) return (await c.match(req)) || res;
        if (res.status === 200) {
          e.waitUntil(c.put(req, res.clone()).catch(() => {}));
        }
        return res;
      } catch {
        return (await c.match(req)) || Response.error();
      }
    }));
    return;
  }

  // App shell: serve from this version's cache; fall back to the network for anything else.
  e.respondWith(
    caches.open(VERSION).then(async (c) => {
      // Bookmarks to index.html must stay on the same release as the cached modules.
      const key = req.mode === 'navigate' && (url.pathname.endsWith('/') ||
        url.pathname === new URL('index.html', self.registration.scope).pathname) ? './' : req;
      const hit = await c.match(key, { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch {
        if (req.mode === 'navigate') return (await c.match('./')) || Response.error();
        return Response.error();
      }
    }),
  );
});
