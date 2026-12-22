# seat — making of

Sister Stories #26, 37.0 s, 15 lines, 56 spoken words, 20 beats, 36 shots (about 1 s per shot, like our hits). First Short made with the 22 Dec story rules
(script w1-bean-plan, `research/2026-12-22-storytelling/scripts/w1-bean-plan/`), picked by Mads on 22 Dec. The spoken script is unchanged.

**Story.** Dottie takes Bean's seat every time he stands up. He hides six whoopee cushions under it and stands up on purpose. She sits: one toot, two toots,
blames the couch, Mom sits down herself. All six go off, land in a row on the rug, silence, one tiny seventh toot. "That was the COUCH."

**Length.** The plan said 39-42 s. The voices came in faster than preflight's average, and I kept the holds as written instead of padding.

## Built for this episode (all in shots.js)
- Six whoopee cushions (rubber disc, rim, flat nozzle) under the blue seat cushion, and six flying ones that land in a row (`ROW_Z`, `ROW_DX`).
- The big one: curtains hinged at the rod, a spinning striped lampshade, hair blown back, wind streaks and puffs. Duchess stays asleep with closed eyes.
- Four toots, ElevenLabs sound effects (`sfx_src/cand/` holds all 16 takes): small, medium, big (2.5 s, layered from six takes), tiny (0.4 s).
- "Follow for more!" is a card over the last line for the last 1.5 s. Nobody says it.

## Sound
Music stops for every toot. Between the big one and the tiny one there is 1.2 s of digital silence, so the seventh toot stands alone (about -15 dB rms).
Mix check passed, worst word 7.6 dB above the bed.

## Lessons
- `snap` track keys need `turn: 0.01`, or the turn from the old facing shows after the cut.
- Poses lag about 0.15 s behind the key (smoothing), never across a cut. Start a reaction a little before the sound.
- A held mug: check it from behind too. The first offset looked right from the front and floated off the fist from the back.
- Puffs that look soft in the wide shot hang as flat circles in front of faces in a close-up: hide them there.
- The grey shapes on the rug are the characters' own moonlight shadows, not a rendering fault.
- Standing up from the couch: an intermediate pose (scoot off the edge, `back` negative) before the legs drop, or they pass through the cushion for 2-10 frames.
- For quick looks, render about 25 small frames without depth of field in parallel browsers (30 s) instead of the full contact sheet.
- Render time: 47 min for 1109 frames with 4 cloud workers (about 2.6 s per frame, slower than earlier episodes).

## Listen to these before posting
The four toots (above all the last tiny one), "Moved your feet, lost your SEAT" (sing-song), and the one-word lines "One." and "Two.".
