# DEC05B making-of: "In This Town, Gravity Turns Off at Noon"

Genre test 2 of 5 (owner, 3 Dec 2026): one Short per new idea to see which topics work for this channel. This one is a rule town with no monster, and the story is told by an outside third-person narrator (the owner asked for a narrator instead of characters describing the action). Rules from the reference Shorts (PR #8): premise in the first sentence, no title card, a list of everyday jokes, a plant that pays off (the sneeze), a villain beaten by his own rule, a big on-screen clock, an ending that loops.

## What is in it
- 31 lines, 79 shots, about 118 s. Narrator = Liam at natural pitch, mayor = Callum, grandma = Grandma Muffins Oxley, Poppy = Jessica. Max never speaks.
- Music: one ElevenLabs cue made for this episode (`audio/music_src.mp3`), four sections (float, tense, hero, tag). The music stops for the sneeze.
- New Blender asset `lib/prop_gravity_pack.glb` (`blender/library/gravity.py`): the net on four poles with a tipping pivot and two knots, iron boots with buckles, soup blob, feather, bowler hat, tether ring.
- New in the pipeline: `tempo` per character and `cut_at` per line (`tools/process-voices.mjs`); `clock: 'hh:mm'` on a beat goes to `timeline.hud` and is drawn as a clock pill with GRAVITY ON / OFF by `remotion/src/Episode.tsx`; floating helpers `fl`, `hold`, `tie`, `rope` in `shots.js`.

## Listen before posting (nobody can listen inside a session)
- L24 "Ah... ah... ACHOO" (Poppy): the sneeze must sound like a sneeze.
- L16 "Max? Max!" (Poppy): should sound scared, not read.
- L26 "Ha! Whatever lands in my net is mine!" (mayor): the laugh.
- L09 the mayor's first line (new voice).
- The music: check there is no singing in it.

## What went wrong, and the lessons
- South of Main Street a camera at z > about 5.5 is inside a house: the frame is white. The family's lamp post was moved to the edge of the square (0, -5.4).
- Looking up toward the north at more than about 20 degrees puts the sun in the lens. Shots of the net from the ground were moved further back or up to net height.
- A character who hugs a pole has the pole in front of the face from straight ahead: shoot from the side the body is on.
- A body that trails from one hand like a flag needs more than 90 degrees of roll, or it hangs down.
- Somebody who is thrown away from the camera is tiny within 0.3 s: throw up and across the frame, not away.
- The render ran in the cloud (the owner's PC could not send files back).
