# dec10 — making of

**What it is.** A wordless 13.0 s loop: Bean loses to Dottie at arm wrestling, trains for 30 days (DAY 1 / DAY 10 / DAY 30), comes back huge, Dottie tags in Grandma, Grandma beats him with one finger while sipping tea, he deflates like a balloon, lands back at the table and Dottie grabs his hand again, which is frame 1. 12 beats, 15 shots, a cut every 0.5 to 1 s, every cut on a beat of the 120 bpm cue.

**Why.** Idea 4 in `research/2026-12-03-reference-shorts.md` (the 13 s / 72M wordless gag). Genre test 5 of 5 for 10 Dec: no voice credits, plant (Grandma knitting in frame 1) and payoff, the strong one beaten by the weakest, looping end.

**New Blender assets** (`blender/library/armwrestle.py`, 1.4 s to build): `char_bean_buff.glb`, `char_grandma.glb` (first Grandma in the sister universe; scale 1.3), `prop_armwrestle.glb` (table, the two bent-forearm rigs, dumbbell, barbell (unused so far), tea cup, knitting, headband, juice box).

**How the arm wrestling works with rigid arms.** The character's own arm is aimed from the shoulder at an elbow point on the table and stretched to reach (`aimArm`), its hand mesh hidden; the forearm and fist come from a rig (`RigA` kids, `RigB` buff Bean vs Grandma's finger) that rotates about the line through both elbows. Positive angle = toward the camera = Bean loses.

**How the loop is exact.** `lockPose(s, tau)` poses everything as a function of tau = seconds from the loop point; the last 0.42 s of `again` and the first second of `lock` call it with the same camera (`still: true` = no handheld drift, no dolly), idle motion and blinking off. Frame 389 vs frame 0 differs as little as two neighbouring frames. Music: the last second plays 6.22–7.22 s of the cue and the first second 7.22–8.22 s, so the audio runs through the loop point too.

**Engine additions.** `export const props = { key: 'lib/x.glb' }` in shots.js loads library GLBs (`stage.lib`), `setup` may be async, camera `still: true`, sfx cues with `file:` play a recorded effect, `BT_GPU=1` renders frames on a real GPU, `tools/tile.mjs` tiles review stills.

**Sound.** ElevenLabs: one 30 s music cue (`eleven_music_v2_5`, 900 credits) and two sound effects (slam, deflating balloon, 17 credits each). The rest is the synthesised effect library. Nobody could listen in the session: please listen for (1) any singing in the music (the generation was not locked to instrumental), (2) the two slams, (3) the balloon.

**What went wrong.** A camera placed 2 m in front of the gym mark sat inside the front wall and rendered a grey frame (the lint only reports "camera outside the set" when bounds are set; keep cameras at z < 2.3). `teeth` with angry brows reads as a grin: strain is `wince` + `teeth` + blush + sweat.
