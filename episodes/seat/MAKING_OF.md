# seat — making of

Sister Stories #26, 37.3 s, 15 lines, 56 spoken words, 20 beats, 36 shots (about 1 s per shot, like our hits). First Short made with the 22 Dec story rules
(script w1-bean-plan, `research/2026-12-22-storytelling/scripts/w1-bean-plan/`), picked by Mads on 22 Dec. The spoken script is unchanged.

**Story.** Dottie takes Bean's seat every time he stands up. He hides six whoopee cushions under it and stands up on purpose. She sits: one toot, two toots,
blames the couch, Mom sits down herself. All six go off, land in a row on the rug, quiet, one tiny seventh toot. "That was the COUCH."

**Length.** The plan said 39-42 s. The voices came in faster than preflight's average, and I kept the holds as written instead of padding.

## Built for this episode (all in shots.js)
- Six whoopee cushions (rubber disc, rim, flat nozzle) under the blue seat cushion, and six flying ones that land in a row (`ROW_Z`, `ROW_DX`).
- The big one: curtains hinged at the rod, a spinning striped lampshade, hair blown back, wind streaks and puffs. Duchess stays asleep with closed eyes.
- Four toots, ElevenLabs sound effects (`sfx_src/cand/` holds all 16 takes): small, medium, big (2.5 s, layered from six takes), tiny (0.4 s).
- "Follow for more!" is a card over the last line for the last 1.5 s. Nobody says it.

## Two versions
1. **Old engine** (rendered 05:55 on 22 Dec): `seat-v1-old-engine.mp4` in project files, a backup only. Its "pfft" cards sat on top of a caption and "PPFFFFFFT!" ran off both sides.
2. **Upgraded engine** (PR #21, merged the same morning): the version to use. New light, eyes and listener reactions, gold key words, the gold Follow button, four 3D effects
   (`fx`: "?" on Dottie, "!" when Mom calls, speed lines on "WAIT.", the starburst on the big one), automatic footsteps and room tone.

## Sound
Music stops for every toot. Between the big one and the tiny one there is 1.2 s of nothing but faint room tone (-46 dB), so the seventh toot (-13 dB) stands about 32 dB clear.
Mix check passed: -14 LUFS, true peak -1.4 dBTP in the finished file, worst word 7.6 dB above the bed.

## Final check
`npm run qa -- seat`: QA PASSED: OK TO SHIP once the review pictures look right. The review pictures were looked at. One accepted flag: the speed lines on "WAIT." (`qa-accept.json`).
Render in the cloud: 42.5 min frames (4 workers) + 8.8 min encode, 102 MB.

## Lessons
- `snap` track keys need `turn: 0.01`, or the turn from the old facing shows after the cut.
- Poses lag about 0.15 s behind the key (smoothing), never across a cut. Start a reaction a little before the sound.
- A held mug: check it from behind too. The first offset looked right from the front and floated off the fist from the back.
- Puffs that look soft in the wide shot hang as flat circles in front of faces in a close-up: hide them there.
- Standing up from the couch: an intermediate pose (scoot off the edge, `back` negative) before the legs drop, or they pass through the cushion for 2-10 frames.
- For quick looks, render about 25 small frames without depth of field in parallel browsers (30 s) instead of the full contact sheet.
- A card that starts while the last caption is still up lands on it: start it 0.2 s later or put it at y 56 (`node tools/check-graphics.mjs seat` finds it).
- `tools/check-files.mjs words` blamed a line for the first word of the next one when the lines come fast; it now goes by the caption's own line id.

## Listen to these before posting
The four toots (above all the last tiny one), "Moved your feet, lost your SEAT" (sing-song), and the one-word lines "One." and "Two.".
