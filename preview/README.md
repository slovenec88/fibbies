# Soft landing preview

Open `Fibbies-Soft-Landing.html` in a browser. The app runs locally with its
fonts, drawings, breathing sounds and movement music. The standalone file
omits recorded voice packs. It starts in English with Calm on, voice and
breath guide off, a pair ready to merge and one saved epic chest. It keeps
progress in a separate local storage namespace. If a browser blocks local
storage, progress stays in memory while the review is open.

- Normal and Calm change the same saved preference as the switch in Settings.
  The compact section buttons stay in both modes.
- Play reward (Pop on phones) replays an epic chest without changing the
  collection. Switch modes during the replay to compare the same catch. A
  real chest or merge keeps the mode in which it started until you leave it.
  System reduced motion skips the Calm burst.
- Finish a practice (Breathe on phones) jumps to the final six seconds of a
  qualifying Slow breathing practice. Choose Done and open the chest from
  Home later, or choose Open now. Back before the final pull keeps it sealed.
  Fibers and XP are awarded once at completion. The catch joins the Album
  when the lid opens.
- Preview shortcuts can leave an unfinished demo session.

## Rebuild and check

Run from the app repository with Node 22.16 or later, esbuild,
playwright-core and sharp. Set CHROMIUM_PATH to a local Chromium executable.
The gallery takes a screenshot of the preview and captures the actual lid
opening in dark mode. The GIF loops for review.

```sh
node scripts/selftest.mjs
node preview/build.cjs
node preview/check.cjs
BROWSER=firefox node preview/check.cjs
node preview/gallery.cjs
```

The HTML, PNG and GIF are written next to the repository. The web build
uses its regular assets, with no sample data or review controls.
