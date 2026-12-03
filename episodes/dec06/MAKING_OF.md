# dec06 — making of

- Premise: Dottie draws on the wall, tosses Bean the marker, and blames him. Mom makes Bean scrub, then praises the drawing ("BEST drawing I've ever seen"); Dottie claims it ("I worked SO hard on it!"), "...Oops", "BUSTED!". Loop: Dottie whispers "...one more" and starts drawing again.
- Set: room.glb at night. The drawing is a canvas texture (sun, rainbow, house, crowned princess, tiny stinky stick-Bean) on a plane at z -2.385 (the plane at -2.435 sat behind the wall surface and was invisible).
- Voices: ElevenLabs eleven_v4, Liam / Jessica / Sarah (family cast), about 720 credits. Raw takes also in /mnt/project-files/dec06-wall-drawing/voices_raw/.
- Music: the EP05 cue (non-Christmas, already cleared). Stops for Mom's entrance, the trap and "Oops".
- Word alignment: pocketsphinx needed `pip install pocketsphinx` in a fresh container.
- Camera lessons: an `on:` camera computed while a character faces the wall ends up behind the wall: use explicit cameras or instant turns. Dottie's "behind Mom's back" spot first stood inside the bed (x -1.35); moved to x -0.98.

## Listen before posting
- L04 Mom "What is THAT?!" (gasp)
- L07 Dottie fake sobbing
- L13 Dottie "...Oops."
- L16 Dottie whisper "...one more."

## Against the PR #8 hit analysis (3 Dec)
Premise in the first line at 0 s over a moving shot, no title card; a cut every 1-2 s; the drawing is planted in frame 1 and pays off in the trap; ironic ending (the blamer's own pride convicts her); loop back to the drawing. Big on-screen numbers don't fit this story and were left out.
