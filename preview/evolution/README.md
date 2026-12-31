# Resting Fibbies preview

Open `Fibbies-Resting-Evolutions.html` in a browser. Each family starts with two first forms and one each of the second and third forms. Merge the pair, tap the sleeping friend a few times to see its thoughts, then choose Workout or Mindfulness to simulate finishing a practice. Try a second family before waking the first. Restart keeps the current motion setting. Reloading the file starts a fresh demo in Normal.

The local preview runs the app inside an iframe with in-memory storage. The practice buttons call the same completion logic as the player. They skip the exercise and the chest presentation. Only the evolution experience is packaged for offline review. The live app does not load any of these preview files.

From the app root with `esbuild` and `playwright-core` available, run

```sh
node preview/evolution/build.cjs
node preview/evolution/check.cjs
BROWSER=firefox node preview/evolution/check.cjs
```

The build writes `../Fibbies-Resting-Evolutions.html`. Set `CHROMIUM_PATH` to use a custom Chromium executable. Set `SNAPSHOT` to a PNG path to save a screen capture of Hippy asleep.
