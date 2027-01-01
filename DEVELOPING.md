# Developing Fibbies

Start with the [design and product rules](docs/fibbies.md) for navigation, visual style, interaction, habitats and reward behavior. Follow the [release checklist](docs/releasing.md) for publishing.

Fibbies is static HTML, CSS and ES modules: no build step and no bundler. The Android app wraps the same code with Capacitor.

## Run locally

```bash
python -m http.server 5173
```

Then open http://localhost:5173. ES modules need an HTTP server, so opening `index.html` straight from disk won't work.

`gallery.html` is a dev page that renders every pose for checking the figures.

## Writing for every language

Write every player-facing line as a native speaker of the target locale would say it. Keep the meaning, the character’s personality and the joke. Adapt the rhythm, idioms and wordplay to each language. Read the line aloud and rewrite anything that sounds translated. Use the regional varieties in `LANGS`, including Brazilian Portuguese and Spanish from Spain.

For each new Fibbie, give all four forms distinct, short descriptions in every supported language. Let the story grow with each evolution. Check the first catch and all forms in the album on a narrow phone. Run `node scripts/selftest.mjs` to catch missing entries and English fallbacks. The test checks coverage. Editorial review still matters.

## Motion in every UI change

Every new or changed control should respond to touch and show where the action took effect. Use the settings sheet as the reference for subtle Material You motion across Fibbies.

- Keep labels, focus and touch targets steady. Move the selection fill, change the icon shape or tint the selected row. Keep the final state readable after the animation ends.
- Use the shared press styles in `styles.css` and `revealChange` in `js/app.js` for updated content. Aim for 150–240 ms with an ease-out curve. Animate only the affected control or list. Avoid replaying an entrance on scroll or refresh.
- Let a new tap interrupt the previous transition. Apply the action immediately. Exercise timing, saved progress and rewards must work independently of animation completion.
- Keep ordinary controls quiet at rest. Reserve playful loops for the figures, Fibbies and rewards. Preserve the exercise phase when a preview becomes the active move.

Before merging a UI change, watch it in a running build. Check rapid taps, a narrow screen, both themes and longer translations. For exercise changes, watch a complete cycle in the player and inspect individual phases in `gallery.html`. For skaters, check landings at `?t=0` and `?t=0.5` and midair positions at `?t=0.25` and `?t=0.75`.

## Cloudflare web deployment

Bump the fallback `VERSION` in `sw.js` for app releases. Keep `SHELL` in sync with all files needed offline. Check that the live `sw.js` matches the intended commit and exercise the changed flow after reloading with the service worker enabled.

[Fibbies on the web](https://fibbies.juringari.com/) uses Workers Static Assets. Build and deploy from this repository:

```bash
npm test && npm run build:web -- --cloudflare
npx --yes --package=cf@1.0.0-rc.2 cf deploy ./www
```

These are the build and deploy commands for the `fibbies` Worker. Pushing to `main` can trigger production deployment. Check the live revision before running a second deployment manually. The Cloudflare build gives the offline cache a version based on the Git commit. `npm run build:web` without `--cloudflare` still prepares the Android wrapper.

## Tests

```bash
npm test
```

This runs `scripts/selftest.mjs` and `scripts/completion.mjs` without extra dependencies. They check saves, backup codes, restores, and completion across all workout lengths.

Run `node scripts/rewards-ui.cjs` in Chromium and with `BROWSER=firefox`. It checks the chest list, saved rewards, localized text, the Album link and Back. In player tests use `scripts/finish-workout.cjs` to run a session through its final timer tick. Jumping straight to the end should leave progress unchanged.

Run `node scripts/back-ui.cjs` in Chromium and again with `BROWSER=firefox`. It checks actual browser history and simulates the Capacitor Back callback. Check the edge gesture on a physical Android device separately.

For browser regressions, run `node scripts/progress-ui.cjs` with `playwright-core` installed and `CHROMIUM_PATH` pointing to Chromium. The script runs in a fresh browser context with local files. It checks backup validation, two open tabs, session duration choices and retries after failed writes.

With the same setup, run `node scripts/challenge-ui.cjs` for the dashboard, favorites and history, `node scripts/friends-ui.cjs` for catches and the album, `node scripts/album-play-ui.cjs` for play, idle flips and every form (also with `BROWSER=firefox`), and `node scripts/power-ui.cjs` for the interactive rewards and merging.

Run `node scripts/evolution-ui.cjs` in Chromium and with `BROWSER=firefox` for concurrent merges, interrupted pulls, keyboard focus, graphics fallback and saved chests.

Run `node scripts/workouts-ui.cjs` for the six goals, body areas, featured pick, search, length filters and launch. Repeat with `BROWSER=firefox`.

Run `node scripts/shaking-ui.cjs` for the guided movement player and repeat with `BROWSER=firefox`. Set `FILE` to an absolute file URL to exercise a standalone preview. The test checks playback and cancellation of English Azure recordings and intercepts device speech for fallback checks. Run `node scripts/movement-voice-ui.cjs` to play the seated cue and decode every movement clip against its timing in all seven languages. Listen separately on the target device.

Run `node scripts/zen-ui.cjs` for workout launches, landscapes and breathing. Run `node scripts/humming-ui.cjs` to check Petal and Humming at both paces. Set `FILE` to test an offline HTML export. Run `node scripts/breathing-ui.cjs` for all lengths, the dim view, guidance preferences and tone cancellation. Set `BROWSER=firefox` to repeat in Firefox. On hosts without an audio device, `NO_AUDIO_DEVICE=1` checks the unavailable-sound message and visual fallback instead of tone playback. Run `node scripts/audio-ui.cjs` to check automatic launch tones, hold cancellation, and synchronization of the Petal tracks with the visual guide in all seven languages. Run `node scripts/offline-ui.cjs` to verify playback after the first visit with the server and network both offline.

Use the same daily habitat for the home scene, reward odds, previews, workouts and breathing. Keep the habitat selected at workout start for the entire session, including its reward and closing breaths, even across the 2 AM reset. A replay starts a new session.

Keep the macro view and the instructor's wide view on the same scenery layers. Reuse static artwork, pause offscreen motion and let decorative effects settle during a workout. Check taps, holds, cancellation, reduced motion and a launch interrupted by backgrounding the app. A failed animation must never block the timer.

Run `node scripts/startup-ui.cjs` for fresh visits and recovery after a damaged profile, `node scripts/screens-ui.cjs` for direct links, language changes and the 02:00 reset, and `node scripts/tabs-ui.cjs` for the bottom bar. Set `BROWSER=firefox` to repeat these three suites in Playwright Firefox. Run `node scripts/session-ui.cjs` in Chromium for reward thresholds, settings interruptions and the pause button.

## Where things live

| Area | Files |
|---|---|
| App shell, screens, settings | `index.html`, `styles.css`, `js/app.js` |
| Home tabs, draggable friends and chest, reward scenery and chest effects | `js/app.js`, `js/camp.js`, `js/trail.js`, `js/challenge.js` |
| Daily close-ups, workout backgrounds and palettes | `js/garden.js`, `js/landscape.js` |
| Touch gestures, workout starts, flight and camera | `js/pull.js`, `js/launch.js`, `js/camera.js` |
| Workouts tab, featured pick and search | `js/workouts.js` |
| Stretches, routines | `js/data.js` (research behind the Top routines: [RANKINGS.md](RANKINGS.md)) |
| Animated figures (two-bone IK) | `js/figure.js` |
| Follow-along session timer | `js/session.js` |
| Chests, multipliers, levels, quests | `js/rewards.js`, `js/reward-screen.js` |
| Procedural Fibbies, merging, evolution | `js/fibbies.js`, `js/critter.js`, `js/merge-fx.js` |
| Flexibility check | `js/flex.js` |
| Saving on the device, backup codes | `js/storage.js` |
| Sound, voice, haptics | `js/audio.js`, `js/native.js` |
| Translations | English UI text in `js/i18n.js`, English content in `js/data.js` and `js/rewards.js`; each other language is one file in `js/lang/`, swapped in by `js/localize.js` |

## Android app (Capacitor)

The Android app is built from the same web code. Capacitor wraps it in a native shell. Native features are used where they work better than the browser versions:
- text-to-speech;
- haptics;
- keep-awake;
- edge-to-edge system bars;
- the hardware back button;
- a splash screen.

They live in `js/native.js` and do nothing on the web.

**Setup (once):**
1. Install Node.js LTS, JDK 21 and the Android SDK (`ANDROID_HOME`).
2. Run `npm install`.

| Command | What it does |
|---|---|
| `npm run android:debug` | Copy the web app into `www/`, sync it to `android/`, and build `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run android:run` | Build and launch on a connected phone or emulator |
| `npm run android:open` | Open the project in Android Studio |

Change the web code at the repo root, then run `npm run sync`. Don't edit `www/` or `android/app/src/main/assets`; both are generated.

See [Releasing Fibbies](docs/releasing.md) for GitHub releases, localized store screenshots, and F-Droid setup.

## Recorded voice

The voice guide plays recordings made with Azure neural text-to-speech, one gentle female voice per language. Lines without a recording use the device's own voice: the nicest one it has (`js/voice-pick.js`).

Paced breathing uses Petal and Humming uses its own sustained humming guide. Play one complete track per cycle, starting at the inhale. If a track is unavailable, the flower keeps guiding the exercise visually. Drop late cues. Keep workout speech independent of the Guide sound switch.

- `js/voice-lines.js` lists every line the app can say, built from the same texts the app speaks.
- `voice/voices.json` sets the Azure voice and pace for each language.
- `voice/<lang>/index.json` maps each exact text to its recording (`<hash>.ogg`, Ogg Opus).
- `js/voice-clips.js` plays them. Once the voice is used, the service worker keeps a language's recordings in a cache that outlives app updates.

Recording needs [ffmpeg](https://ffmpeg.org/) on `PATH`: each line is re-compressed to 16 kbit/s Opus, about a quarter of Azure's own size. That keeps all 7 languages at about 15 MB, about 2 MB each.

To record, put a Speech resource key in `~/.azure-speech.env`. The file lives outside the repo, and the script never prints the key:

```
AZURE_SPEECH_KEY=...
AZURE_SPEECH_REGION=westeurope
```

Then run:

```bash
node scripts/record-voice.mjs --audition
```

This saves one sample per candidate voice to `dist/voice-audition.html`. Pick one voice per language in `voice/voices.json`, then record:

```bash
node scripts/record-voice.mjs
```

That records all languages; to record only some, list them, e.g. `node scripts/record-voice.mjs de sl`. The free tier allows about 20 lines a minute, so a full run takes about 1.5 hours. You can stop it and run it again: it skips lines already recorded and re-records only changed lines. **After changing any spoken text (stretch names, cues, `say.*` strings), run it again** so the new lines get recorded too.

Recordings are committed to git with the app. Nothing can slip through unrecorded:
- `node scripts/check-voice.mjs` lists spoken lines with no recording.
- `npm test` fails while any line is missing.
- The commit hook in `.githooks/` prints the same list when a commit touches spoken text. It only warns, so you can commit text now and record later. Turn it on once per clone with:

```bash
git config core.hooksPath .githooks
```

## Notes

- iOS: audio and voice only start after you tap a button, which the Start button handles. With the hardware mute switch on, sound effects stay silent.
- Wake Lock needs HTTPS (or localhost) and is supported in Chrome, Edge and Safari 16.4+.
- Fonts are bundled in `fonts/` with their licences (SIL Open Font License for Atkinson Hyperlegible Next, Apache 2.0 for Material Symbols).
