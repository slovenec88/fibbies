# Fibbies design and product rules

Fibbies are tiny cartoon muscle fibers. Someone opening the app should be able to start moving quickly, play with a friend, or find a familiar routine. Give the workout the clearest path. Let collecting friends make the next visit inviting.

The current app is the visual reference. The behavior below should be understandable without those mockups.

## The three tabs

| Tab | What belongs here | What to preserve |
| --- | --- | --- |
| **Workouts** · **Vaje** | Daily habitat, goals and body areas, last workout, favorites and flexibility check | One vertical scroll. Keep search and filters in results, installation in Settings. |
| **Album** | All discovered families and their forms, filters and available pairs | A full tab with a detail sheet for one Fibbie. Keep one collection rather than duplicating it in a journal. |
| **Settings** · **Nastavitve** | Voice, Calm mode, language, theme, backups and app info | Keep the bottom bar visible. Changes save immediately. |

Keep the bottom bar anchored through scrolling, browser toolbar changes, resizing and Back, including Firefox on Android. Respect the bottom safe area and restore each tab’s scroll position. Use the animated mascot on Workouts and Hippy and Zenny together on Album. Show both first forms without frames. On selection they lean toward each other, Zenny following a beat later, then settle. Keep their labels and selected state readable without motion.

- Android Back and browser Back follow the visible navigation one step at a time. Dismiss the top sheet, step back through a flexibility check, leave search before the selected category, then return to the goal tiles. Preserve filters, answers and scroll position. Confirm before ending a workout. Return Home after a reward without reopening a finished session on Back.
- Settings is the third tab. Jurček nudges the blue cog on selection. Show no back arrow or Done button in the tab. When opened from the workout preview or player, keep the full-screen layout with Done and system Back to return safely.
- The first tab is localized as **Workouts** in English and **Vaje** in Slovenian. Its internal key is `today`. A tap from another tab returns to it. A tap in a list returns to the goals. On the landing screen a tap makes the mascot react and speak. Keep the bubble dismissible and prevent taps passing through it.
- On the Workouts landing screen, fill the top and both edges with the daily habitat. Extend the sky behind the status bar and keep the streak and level below the safe inset. Keep the foreground branches, flowers, crystals and droplets large enough to give a sense of scale.
- Give the newest Fibbie the largest spot near the center, with up to three other recent, distinct owned forms around it. The chest starts on the right. Tap for details. Drag to a prepared spot and let the friends hop into place or swap. An interrupted drag restores the arrangement. Keep names in the detail sheet. When the collection is empty, the guest Fibbie still leads to the album.
- Show the oldest unopened chest with a small count on the landscape. With none saved, show the next chest. Tap it to open Rewards or drag to swap with a friend. Only use the gentle wiggle outside Calm mode. Set the streak and level directly over the sky with a thin divider and no pill. Keep them together in one transparent button at least 44 px tall. Daily activity changes the bonus in Rewards, never the intensity of home animations.
- **Kaj imaš v mislih?** and **Vse vaje** share a wrapping row. Show six compact, horizontal goal buttons in a stable order above **Kateri del telesa?**. Keep the instructor on the left and the label beside it in both modes. Normal animates one instructor at a time. Calm and system reduced motion use a resting pose. Leave suggestions inside categories.
- **Zadnja vadba** and History include qualifying workouts and standalone Mindfulness sessions. **Priljubljene** shows every other favorite in saved order. Use the same preview rows with a right-hand figure and minute badge as the catalog. Keep access to history and favorite editing.
- Use one blue palette (OKLCH hue 262) for **Umirjanje** cards. All workout catalog cards use the same rounded minute badge with `min` below the number. Keep exact times in previews and countdowns, including 1:04 for box breathing.
- Workouts opens on six illustrated goals and eight body areas. Keep the flexibility check on that screen. A body area can include both stretches and strength exercises. Search covers the entire catalog in the current language, including standalone breathing. Closing search restores the previous filters and scroll position.
- Use proportional instructor figures on solid goal tiles. Animate one at a time when visible, with static poses for reduced motion. For goals and body areas, show a featured pick above the grouped list. In All workouts, go straight from filters to grouped rows. Omit the featured pick and shuffle button even when filtering down to one match. Match search, duration, filters and the next suggestion action to the featured workout’s category color. Align the pick title, section headings and row titles on one left edge. Animate the instructor alone in the movement preview. Breathing keeps its own artwork. Another pick cycles through the matches. Keep every workout, including the suggestion, in its usual group in stable order. For one match show just the pick. The entire pick and each row open previews. Keep only the title and description below the featured artwork. Time filters use the rounded minute badges. Returning from a preview keeps the pick. Tapping the active Workouts tab returns to the goals.
- Keep **Nagrade** easy to find. Explain the current chest cycle, next step, daily bonus and group counts there. Avoid repeating the workout buttons or calling the persistent trail “today’s chests”.

## A tiny world with two scales

Use the shared scenery in [garden.js](../js/garden.js). A droplet, leaf vein, petal or mushroom gives a sense of scale. Use water, reflections, small cascades and soft depth where they fit. Keep silhouettes playful and clear. Avoid a photo-real backdrop or visual clutter behind the character.

| Context | Habitat source | Framing |
| --- | --- | --- |
| Workouts tab and routine overview | Daily habitat, the home of all eligible Originals | Close-up, with Fibbies among natural details |
| Launch | Same habitat as the preview | Pull back through the same scenery layers to reveal the instructor |
| Individual move, active workout and guided breathing | Current habitat at entry | Wide view with clear limb contrast and room for the timer |
| Reward and optional closing breaths | Habitat captured when the workout began | Keep the session consistent across the day boundary |
| Friend details from the album or the home scene | The species’ `f.habitat`, including generated and legacy friends | Close-up in their own home for all four forms, including after a merge |

The album opens on Originals grouped by home, with the current habitat first. Show discoveries, silhouettes and the next visit. Keep larger families of residents intact. Every new draw, including a duplicate, can only give an Original from the session habitat or a wild visitor from anywhere. An escaped friend returns as promised even after the scenery changes.

In the album detail, tapping a Fibbie makes it hop. Drag it within its scene and let go to see it spring back. Keep the occasional idle flip, pausing it during play and merging. A pull on the Fibbie never dismisses the sheet. Play works on every discovered form, even with no copies left, and never changes the collection. With reduced motion, allow direct dragging and return immediately.

The local day changes at **02:00**. Refresh the scenery in an open preview. Preserve the chosen duration, closing breaths and any held gesture. A running session keeps its habitat. A replay starts a fresh session. Workout type, HIIT and the displayed suggestion never select a separate biome.

Choose duration on the exercise screen. Start each new workout on Standard, including after an update from a version that saved a global default. Offer Standard, Long and Max in that order. Preserve the selection on a return from Settings and on Again. Use Standard for catalog times and filters.

- Long adds 25% and Max adds 50% to the original time of each movement or hold, rounded to the nearest second per side. Preparation stays at 8 seconds, transitions at 6 seconds and side changes at 4 seconds.
- HIIT keeps the original warm-up, cool-down, work intervals and rests. Starter and 45/15 use three, four or five rounds. Tabata uses four, five or six complete blocks. Show the selected rounds, including the longer rest after a round or block, in the preview.
- Mindfulness follows the practice timings below. Full-body shaking has a single duration.

Use the routine’s primary color for the **Začni** button. Keep the play icon, label and exact duration visible. The animated mascot from the first tab peeks over the play icon. A tap on the button or mascot automatically plays the complete wind-up and launch. Keep the space beside the mascot transparent so rows remain visible, tappable and scrollable behind it.

Holding is optional. The mascot looks up to the right and winds up for a higher, wider jump. Play four ascending tones starting at 350 ms and ending near 900 ms. For a quick tap, play all four tones and launch at full strength. For a hold past the first tone, launch on release, with no repeating tones. Start the workout clock and first voice cue only once the instructor is revealed. Movement alone never triggers a tone. Enter and Space follow the same tap and hold behavior. Moving off the control, Escape, cancellation, lost capture, blur or backgrounding cancels the hold. Start exactly once, independently of audio, motion preferences or animation failures.

## What earns what

Use [app.js](../js/app.js) for session eligibility and [rewards.js](../js/rewards.js) for the calculation. Keep history, copy, graphics and tests consistent.

- **Chest trail.** A qualifying workout earns one chest, including repeats, short routines and workouts outside the four bonus groups. At least half the planned session counts. Use actual unpaused time capped at the planned duration, before rounding. There is no five-minute minimum.
- **Order.** Wooden → rare → epic → legendary → repeat. The trail survives overnight. More than 18 minutes of active time awards a legendary chest even below half completion. This replaces the regular chest and advances just one position. Exactly 18 minutes has no special upgrade.
- **Session length.** Longer sessions earn more fibers and XP through the extra practice time. Choosing Max gives no additional multiplier. Preserve the original calculation when showing a previously saved chest, including any earned Max bonus. Opening it never credits fibers or XP twice.
- **Daily fibers.** Each distinct qualifying group adds 25% for subsequent workouts, up to 2×. A repeat keeps the multiplier and still earns its chest. The group indicator follows the half-completion rule. Keep the daily multiplier separate from streak and consistency bonuses. Only the better of those last two applies. A day with several workouts still counts as one active day.
- **Collection.** A chest opens after three lid pulls, or four for legendary. Epic and legendary chests award an Original until all four stages of every Original in the session habitat have been discovered. Then they always award a wild Fibbie instead. These rules include upgrades and duplicates. Exclude fully evolved families from both tiers. Epic favors useful pairs. Legendary prioritizes unseen Originals, then a pair, then other unfinished families. Once the habitat is complete, legendary wilds must be epic or legendary. Keep the selection rules out of the app interface. Show discovery counts and waiting friends. Only wooden and rare chests allow escapes. Show an escaped friend in Rewards until the next chest that allows its type. Rare chests can repeat high-rarity wild friends from older collections for merging. Preserve discoveries, copy counts and catch history separately. Merging two identical forms consumes the pair, creates one next form and leaves earlier discoveries visible. A cancelled or failed merge must leave progress intact.
- **Level changes.** Celebrate where the fibers fill the bar. Keep the badge and milestones inline. Mark every fifth level with a star and every tenth with a crown. Never require a separate launch or a level-up screen to continue.

## Visual language and motion

Use Atkinson Hyperlegible Next and the existing Material You tonal pairs in [styles.css](../styles.css). Keep text readable over artwork in both themes. Reuse the app’s rounded silhouettes, expressive faces, local illustrations and familiar controls. Let a row stay a row when a card, badge, extra heading or floating action would repeat it.

Offer **System**, **Light** and **Dark** under Theme in Settings. Default to System and follow device changes while it is selected. Apply a manual choice immediately and keep it across launches, including the first paint. Keep the browser and status bar in sync. Calm mode and the Mindfulness dimmer are independent of this preference.

Start a design review with the question “What can I do here?” Keep the primary action visible and label it with the result. Avoid a stack of instruction chips, duplicate calls to action and horizontal carousels inside the main vertical flow. Preserve room for the mascot, the body demonstrating a move and the expressive details of a friend.

For motion references, look at [Settings in Voice](https://github.com/PaulWoitaschek/Voice) and the [Baking Calculator](https://github.com/slovenec88/home-assistant-baking-calculator). Borrow their restraint and responsiveness. Use Fibbies artwork and the existing chest animation for the stronger moments.

| Moment | Desired motion |
| --- | --- |
| Ordinary interaction | Follow Settings. Use a press response, moving selection fill, changing icon or short local reveal. Aim for 150–240 ms, easing out. Keep the hit area, text and focus steady. |
| Rewards sheet | Show opened and next states. Opened chests have more life. Build toward legendary, still quieter than the actual opening. |
| Chest opening and merge | Reserve the strongest motion for the payoff. Reuse stretching fibers, bands, stars, hearts and light from the reward art. Avoid unrelated crystals, constant flashes or a large aura. |

Aim for a smooth 60 fps on supported devices. Reuse decoded static layers and scope SVG IDs. Animate transforms and opacity where possible. Batch pointer movement per frame. Pause offscreen effects, let backgrounds settle and stop idle drawing loops. Keep one scene across album form changes and release it on close. Do not mount all eight animated landscapes in a grid.

Use one Calm mode switch in Settings. It applies to the whole app and persists on the device. Keep the colours, habitats and character art. Let friends rest between taps, shorten navigation and launch workouts directly. Hide water ripples and splash rings when the scenery is still. When a chest opens or a pair evolves, give the new friend one silent burst of stars and light lasting at most a second. Keep Done available throughout. Skip the burst with system reduced motion. Leave the normal celebrations intact when Calm is off. Preserve the instructor, timers, breathing phases, gestures and chosen practice audio. Dim screen remains a separate practice control. Saving a Mindfulness chest works with either setting.

Honor reduced motion, keyboard controls, readable accessible names and stable touch targets. A second action can interrupt a transition. Clean up overlays, timers, camera layers and pointer capture on navigation or backgrounding. A skipped effect must never delay a timer, lose a save, or duplicate a reward. Report measured performance with the device or browser and distinguish frame counts from battery measurements.

## Coaching, breathing and language

All Mindfulness players cover the viewport, including in landscape and dim mode. Keep the content aligned with the workout player and the catalog hidden at both edges. Before Start, use the workout detail card with the daily habitat, a back arrow, a prominent title, a short instruction and the selected timings. During practice, keep the compact title and countdown.

- Keep the workout controls at the bottom during playback. Give the instructor, current name and countdown the available space. Omit the separate next-move row in every phase. Keep the current side and the paused demonstration accessible.
- Keep the instructor legible throughout a full cycle. Show changes in hip height through the pose alone, without a separate dot or track. Preserve pose, side, timing and phase across previews and active moves. Pause for Settings and backgrounding. Respect manual pause on return. A paused demonstration can move without advancing the clock.
- Use [breath-patterns.js](../js/breath-patterns.js) for complete cycles. Standard, Long and Max use 5, 10 and 15 minutes for slow breathing (3 in, 3 out), longer exhale (4 in, 6 out), humming and own-pace practice. Box breathing uses 4, 8 or 12 rounds of 4 in, 4 hold, 4 out, 4 hold. Full-body shaking runs for 6:20. Show the duration on Start and omit the length heading and controls, including on Again.
- Humming defaults to Relaxed (5 seconds in, 7 humming). Steady uses 4 in and 6 humming. Petal leads the inhale and blends into a sustained hum for the full exhale. Invite a comfortable pitch and let the listener finish the hum when they like. Remember the humming guide setting separately.
- Offer Steady and Slower for the other paced breaths. Start on Steady. Remember the choice for each exercise. Slower uses 5 in and 5 out, 6 in and 9 out, or 6 seconds per box phase. Preserve the selected duration or box round count. Leave own-pace practice and closing breaths unchanged.
- Let Zenny rest on the flower in the captured habitat. Keep the scene still apart from the breath cue. Dim mode fades the habitat to near black and keeps Zenny faintly visible. The monochrome ring or square expands and brightens on inhale, holds its size, then shrinks and fades on exhale. Reduced motion keeps the guide still. The optional ending stays at three 4-in, 4-out breaths after cool-down or relaxation. Closing breaths belong to the completed workout and cannot earn another chest.
- Standalone Mindfulness, including guided shaking, follows the workout threshold, streak, fibers and chest trail. Count the time actually practiced and exclude skipped phases. End, Close and Back apply the same threshold once, including while paused. Show the same rounded, capped duration at the finish and in History. Keep the four existing daily bonus groups.
- Save the original roll with the practice habitat. Credit fibers and advance the trail on completion. Keep Zenny or the resting guide on screen with Done as the main action. Open now is optional. Leave the chest sealed on Home after Done, Back, Again, or an interrupted pull. Add the catch to the Album once, when the lid opens. Preserve unopened chests across backup and restore.
- Default to Petal for paced breathing and closing breaths, independently of workout speech. Use the humming track for Humming. A single Guide sound switch mutes the current guide. Remember explicit mute choices separately for breathing and humming. For paced breathing and humming, show three lengths, two paces, Guide sound, Dim screen and Start directly on the setup screen. Omit sound menus and previews. Own-pace has a minute bell switch and no pacer. Play one recording per complete cycle at the selected pace. Let each box chord decay into quiet through the hold. Show the timing before Start.
- Save workouts before any closing breaths. Relaxation workouts and those with closing breaths finish quietly, including on Skip. Leave time to rest without fanfare, vibration, automatic rewards or a delayed celebration on return. Show rewards only on request. Done and Back keep the saved progress.
- The flower, countdown, Petal and humming use one phase clock. Drop late cues. If clips are missing, continue visually. Keep the established Azure voice, pace and format per language. Follow [recorded voice](../DEVELOPING.md#recorded-voice) after spoken copy changes and check actual playback, interruption and resume.
- Write naturally for English, German, Spanish from Spain, French, Italian, Brazilian Portuguese and Slovenian. Localize the joke, rhythm, plurals and idioms. Prefer a short verb that tells the user what happens. Read the result aloud. Keep each friend’s personality across four distinct descriptions. A passing translation-key test cannot judge a joke.

### Guided movement

The [full-body shaking review](somatic-practices.md) lives in Mindfulness. Use localized captions and recorded coaching in all seven languages. Keep the standing and supported seated demonstrations distinct. Show the full spring of the knees and loose arm swings. Let the shake build from supported movement, stop for stillness and let the next track invite natural movement. Avoid choreography. Always play the two built-in tracks during their respective movements, with silence between them and a quiet return. The Voice switch controls coaching alone. Preserve the active habitat, quiet exit, visible captions and immediate access to Rest now. Respect reduced motion and pause on backgrounding. Apply the same history and saved chest rules as the other standalone Mindfulness practices.

## Examples to check

1. **Repeat the same warm-up four times** from an empty trail. Expect four chests of increasing rarity, one lit group and a daily multiplier of 1.25×. Pick a different warm-up from the catalog and the same group stays lit.
2. **Cross 02:00** with two trail steps earned. The next ordinary chest is epic. Check that one missing evolution still gives an Original, then complete that habitat and verify a wild catch. The new day starts with a fresh group bonus. A workout already running keeps its original habitat.
3. **Visit a moon friend on a reef day.** Switch between discovered forms and merge a pair. The album stays in the moon forest. Returning to the dashboard still shows the reef.
4. **Pin seven favorites** including the last workout. All seven remain reachable with the recent routine shown once. Tap a row to preview it. Drag the chest onto a friend and verify that the two swap without opening either sheet.
5. **Interrupt a launch.** Cancel a hold by moving off the button, try a quick tap, then background the app during the zoom. Check for one paused workout, working controls and no leftover flight or invisible input blocker. Resume and listen for exactly one preparation cue.

6. **Choose Hips.** Tight Hips appears first and in the full list of four across stretching and strength. Cycle through all four. Set the time filter to about five minutes. Tight Hips (5:14) still matches. Search for Core, then return to the filtered Hips list.
7. **Breathe with workout speech off.** Select Standard box breathing and verify Guide sound is on. Expect four complete rounds in 64 seconds. Pause on a hold and resume on an inhale. Turn Guide sound off and verify the next practice remembers it.
8. **Finish a relaxation workout.** Skip the optional breaths and wait. Progress is saved, the scene stays still and the chest opens only if requested. Repeat and leave with Done. Check that the earned chest remains in Rewards.
9. **Try the seated movement guide.** Verify Start shows 6:20 and there is no duration picker. Start and advance to shaking. Pause, then resume and skip to stillness. Expect a motionless figure, supported feet and no music until free movement. Stillness runs from 4:08 to 4:46. Choose Rest now and check the quiet exit.
10. **Change pace.** Choose Standard length and Slower box breathing. Verify 1:36 and a steady shape through each six-second hold. Switch back to Steady for 1:04.
11. **Hum with Zenny.** Choose Humming and Standard. Expect 25 complete Relaxed breaths in five minutes. Choose Steady for 30 breaths in the same time. Turn Guide sound off in Humming and verify that Longer exhale keeps its own audio setting.

12. **Save a Mindfulness chest.** In both Normal and Calm, finish Slow breathing and choose Done. No reward should open automatically. Check the count on Home and reload. Partially lift the lid and go Back. Open the same chest and check the Album, fibers and trail. Repeat with Open now. A skipped phase in guided shaking contributes no time.
13. **Check Calm mode.** Enable it in Settings. Visit the Album, open a friend, start a workout and inspect an evolution. Check for still backgrounds and a single silent burst at the moment of discovery. Check that the reveal stops on dismissal. Switch Calm off and confirm that the original motion returns. Repeat in Calm with system reduced motion and expect an immediate, still result.
14. **Compare lengths.** Open Runner’s Warm-Up and verify 4:52, 5:54 and 6:52. Check Tight Hips at 5:14, 6:22 and 7:31. Each choice updates Start and the individual move times. For HIIT 45/15, verify 23:14, 28:59 and 34:44 with the same intervals. In a fresh Firefox session open Full-body shaking and tap Dim once.
15. **Leave halfway.** Pause Standard box breathing at 32 seconds and go Back. Expect one chest on Home and 0:32 in History. Start again from History and verify that Standard is selected. Dismiss setup and check that the chest count stays the same.
16. **Compare rewards.** With other bonuses equal, 15 minutes of slow breathing earns three times the fibers and XP of five minutes. Restore a chest earned with the old Max bonus and check that opening it displays the original total without changing the balance.
17. **Choose a theme.** Set the device to Dark and Fibbies to Light. Reopen the app and check the light palette on Workouts, Album and Settings. Switch to System, then change the device theme and verify the app follows without a reload.
18. **Check the home scene.** Visit all eight habitats on a narrow phone. Check that the streak and level are readable over the sky and tap them to see progress. Try the guest and a full group. Swap the center friend with a smaller friend, then with the chest. Check that the tap targets and the count move with them. Open Rewards, return to Workouts, then open a routine. Keep the full-width scene on the landing screen and the rounded artwork on the routine.

## Review and delivery

For design exploration, show the requested options in the real app with realistic data and interactions. Keep preview work separate until approved. Compare against what people could do before the change. Preserve previously approved details when integrating work from other branches.

For a pair review, one reviewer walks through the change and its purpose. The other independently tries to break the flow. Check the integrated result, fix findings, add a regression for each bug and rerun affected tests. Use the [test map](../DEVELOPING.md#tests). Watch the actual interaction in both themes, narrow layouts, longer languages and reduced motion. Check Firefox as well as Chromium for navigation and gestures. Test empty, returning and heavily populated profiles where relevant.

Keep saves, backup codes, legacy forms, favorite order and history compatible. Test interrupted writes, retries, two tabs and offline relaunch where affected. Verify that a service worker update serves a consistent shell. Keep production credentials and signing files outside the repository. Follow the [release checklist](releasing.md) for authorized builds and publication.
