# Inspector Squint, pilot 1: "WHO Walked on Mom's CLEAN Floor?"
Staged 22 Dec 2026 on ESTIMATED line lengths. No voices, no credits, no final render yet: those wait for Mads' OK on the look and the voice cast.
Script: `/mnt/project-files/squint/pilots/1-clean-floor/` (this folder holds the working copy). Show bible: `/mnt/project-files/squint/00-show-bible.md`.

## State
16 lines, 38 s, 31 shots (0.7-1.9 s, average 1.2 s). Squint, Wren and Mom in one kitchen. Preview: `/mnt/project-files/squint/pilot-1/`.

## When the voices are approved
1. Takes into `voices_raw/L01.mp3 ...`, then `npm run voices -- squint_p1`, `python3 tools/align-words.py squint_p1`, `npm run retime -- squint_p1`. This replaces the estimated `voices.json` and `words.json` (made by `tools/estimate-voices.mjs`). Everything on screen is timed on words, so it follows.
2. `npm run audio`, `npm run draft`, and look at the lift ("Hold STILL"), the stamp ("He's") and the hand-over of the mop ("MOP") first: those three have the tightest timing.
3. Music: the bible asks for tiptoe pizzicato that starts and stops with his feet, and silence while he is held. No cue for that exists yet (about 900-1,500 credits).

## How it is built
- `web/src/squint-kitchen.js` = the room, light, jam, shiny floor and the print finder, for every kitchen episode (pilot 2 and 3 can start there).
- `shots.js`: `scene.tracks` = who walks where; `marks()` = every moment as a word or beat; `mopAt()` = where the mop is; `wrenAct / momAct / carried / squintHead` = the acting; `CUTS` = one line per picture.
- The prints are not placed by hand. The whole film is posed once, and each time a sole that was in the air is down again it leaves a print there. The film start gets the prints of his run-in. Older prints under the two stamped pairs are left out so that the stamp reads.
- Only the evidence is red: jam, prints, soles, jar. Shouted caption words are gold through `key` in script.json, because the engine colours shouts red.
- Caption rule: faces above 60 % of the height; captions sit at 68 %.

## Three fixes from the look test
- Prints are boot soles (tread bars, arch, heel) instead of blobs: `sole: true` in `jamPrint` (squint2.js).
- Wren: warmer, cleaner skin and a hair puff 30 % smaller (`FAMILY.wren3`). Mom: the same skin, a slightly bigger head (`FAMILY.mom3`). The older looks are untouched.
- Mom stands on one leg with a hip out (`stance()` in squint-carry.js) and carries, points and hands over with her arms.

## Learned
- His arms are 12 cm long in the scene: anything he holds must be within 12 cm of a shoulder, so the mop is brought to him.
- `drawBehind()` (the room seen through his glass) was 60 % of the render time of a small frame. The draft now draws it small: 1.5 s a frame with 3 workers instead of 5-6 s.
- A character that snaps to a new place on a cut needs `blend: 0.001, turn: 0.001`, or the first frames still show the old pose.
