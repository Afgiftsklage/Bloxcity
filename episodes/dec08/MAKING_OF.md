# dec08 — making of

**Premise.** Non-holiday sister blame story for the Dec 8 baseline slot. Dottie shaves Muffin the cat with Dad's beard trimmer in the first 2 s (viewer sees the truth), hands Bean the trimmer as Mom walks in, blames him. Trap: Mom asks *Bean* "did you use my KITCHEN scissors?"; know-it-all Dottie can't stop herself correcting him ("it was DAD'S beard trimmer, obviously"). Loop: Dottie sneaks back for the trimmer, Bean's horrified face -> "Dottie, NO!".

**Picked to avoid the other threads:** Dec 3 secret ice cream (champion trap), Dec 6 wall drawing (sign-it trap), Dec 9 gems on Mom's phone (level brag). Pizza on Mom's phone was the first idea; dropped because Dec 9 had Mom's phone.

**New engine bits.**
- `export const props = [{ name, file }]` in shots.js: main.js loads extra library GLBs into `stage.lib[name]` before `setup()` (used for `lib/char_cat.glb`).
- Cat poodle cut in code: pink clone of the fur material on torso/legs/tail, thinner scales, fur pom spheres (top-knot, tail pom, ankle cuffs, chest ruff), stripes hidden, eye whites squashed for a glare.
- synth sfx `buzz` (beard trimmer, takes `dur`) and `meow`.
- Voice word timings: the ElevenLabs connector now returns per-word timings with each take; they go into `scribe.json` and `tools/words-from-scribe.py` (no pocketsphinx needed).

**Lessons.**
- Mom (scale 1.65) standing between the kids blocked half the shots: keep her on Bean's side (MB about [0.95, -0.38]) or next to Dottie.
- Held props: Dottie's arm needs a shorter offset than Bean's (-0.33 vs -0.46) or the prop floats past her fist.
- An arm raised straight at the camera hides the prop by foreshortening; raise it high (160+) so the prop sits above the head.
- The open door's spill light washes out Dottie's face in close-ups: keep the door open only for Mom's entrance.

**Listen before posting:** L02 (giggle), L08 (fake sobbing), L10 (whisper), L14 ("...oops"), L15 ("BUSTED!"). The synthesized meow is new.
