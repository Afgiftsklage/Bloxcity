# newyear: "When your sister's New Year's resolution lasts 3 SECONDS" (Sister Stories #30)

Status 28 Dec 2026: script passed the gate (see research/2026-12-28-newyear/), silent draft on ESTIMATED voice lengths
(26.97 s; real takes will be longer, expect ~32-36 s). Draft: /mnt/project-files/newyear/newyear-silent-draft.mp4.
Voices wait for the ElevenLabs reset (Fri 1 Jan 2027 ~18:30 Copenhagen) and Mads' OK on the script.

## Staging
- Mom lies on the couch (gag `lie`, head -1 = face at the left end by the couch arm), big blanket over her; the loot goes in a separate
  `lump` (blanket preset) that appears, grows with the hat, shrinks and hides when Bean finds the empty bowl.
- New gag kit presets in web/src/engine/gags.js: `popcorn` (empty: true = crumbs only), `pillow`, `partyhat`, `tv`; new action `count`
  (`{ prop: 'tv', do: 'count', at: 'w:l06:one', from: 10 }`): the screen shows the seconds left until that time, capped at `from`,
  then flashes HAPPY NEW YEAR.
- shots.js is hand-edited (no AUTOSTAGED word): Mom's eyes shut until L10 (track expr), puffed cheeks on L11, chewing on L12;
  frame 1 = both(['bean', 'dottie', TV point], { az: 30 }) so the "10" sits between the kids; L08 is a cu on Dottie so the
  HAPPY NEW YEAR screen is behind her lie; mom removed from `react` (a sleeping listener).
- Mom's autostaged `POSES.think` on L07 raised her arm straight up while lying: never give a lying character a pose.

## Before the voiced run
- Move the estimate voices.json / words.json / timeline.json aside (gag-kit lesson: they are marked up to date).
- `pip install pocketsphinx` on a fresh box.
- Lines to listen to: L07 (Mom sleepy "Mm."), L11 (Dottie's outrage), L12 (Mom with her mouth full).

## Voiced run (1 Jan 2027)
- Voices: 12 lines, eleven_v4, one take each, 556 credits (more than the 275 estimate). Raw takes in voices_raw/ and /mnt/project-files/newyear/voices_raw/.
- Voiced length 34.4 s (silent estimate was 27 s).
- Fixes after the voiced draft: the popcorn preset is smaller (bowl radius 0.15 -> 0.11, it clipped heads); L07 Mom shot tighter (0.42) so Dottie's head left the caption band; the empty-bowl insert is now on('bean','ms') so his face shows (the prop camera saw him from behind).
- qa-accept.json: small held-bowl/hat overlaps and hair crops in close-ups, with reasons.
- Full render: QA PASSED: OK TO SHIP once the review pictures look right. 34.4 s, 98 MB (just under Windsor's 100 MB cap; re-encode crf 22 for Cadence if its disk is full).
