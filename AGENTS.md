# Working on Fibbies

Read [Fibbies design and product rules](docs/fibbies.md) before changing the app. It records the approved experience and the reasons behind it. Use [DEVELOPING.md](DEVELOPING.md) for implementation, motion, voice and test instructions. For a release, also read [docs/releasing.md](docs/releasing.md).

- Start with the current app and the relevant tests. Check the branch, diff and recent changes from other conversations. Preserve unrelated work. Old previews and screenshots may predate approved changes.
- Keep the three tabs, daily workout suggestions, repeatable chest trail and each Fibbie’s own album habitat distinct. See the [worked examples](docs/fibbies.md#examples-to-check) before touching those flows.
- Every player-facing line should sound native in its locale. Check all seven languages, all four stages of a new Fibbie and any affected voice clips.
- For visual changes, open the real app and watch the interaction. Test the affected paths and add regression coverage for fixes. Report what you actually checked and any gaps.
- Respect the requested scope. Keep preview-only work separate. A request to build does not authorize publishing. When explicitly asked for a pair review, have a second reviewer independently check the integrated result.
- When the owner changes a product decision, update the relevant rule, examples and tests together. Keep the durable rules here and in the linked guide, independent of chat history.
