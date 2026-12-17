# dec24 — When your sister eats ALL the candy canes (Sister Stories #21), making of

Made 17 Dec 2026 (thread "Make quest-chain sister Short"). Mads asked for a new video built on the Danny Why lessons (PR #15: quest chain = at least 3 small problem -> payoff loops; Related video link).
Suggested slot Thu 24 Dec 16:00 (free in Cadence on 17 Dec).

## Story (~55 s, 19 lines, 4 loops)
- Frame 1: Dottie on the rug by the bare tree (empty silver hooks), crunching the last candy cane, sitting on the wrapper pile. Bean: "Dottie! You ate ALL the candy canes!" She panics and hooks the cane in her bun.
- LOOP 1: "Me? I don't even LIKE candy canes." / "Then why is one in your HAIR?" (insert) / "...It's a hair clip."
- LOOP 2: "And what are you SITTING on?" She stands: the pile (insert). Flip: "Wow, Bean. You're SO messy." Bean goes to yell "MOM!"; behind his back she stuffs the wrappers into the BEAN stocking on the couch arm (insert).
- LOOP 3: Mom: "Okay. Who ate the CANDY CANES?" Fake sobs: "Bean did! He ate them ALL!" Bean: "NO! Check EVERYWHERE!" Mom pulls the wrappers out of BEAN's stocking: "Bean. They're in YOUR stocking." [REHOOK ~54 %]. Whisper: "Merry Christmas, Bean."
- LOOP 4: trap = greed: "Shame. Those were MAGIC candy canes. Whoever ate all TWELVE gets a WISH." / "ME! I ate all TWELVE! I wish for a PONY!" ...Oops. BUSTED! Payback = callback to loop 1: Mom plucks the cane from her bun: "Nice hair CLIP." and gives it to Bean.
- Ending A: Bean "Follow for more!"; Dottie snatches the cane from him and crunches it -> loops to frame 1 (crunch).

## Build
- One-scene engine, one camera take + 13 hard cut-ins. Props code-built: striped candy cane (mkCane), wrapper pile / handfuls (mkWrapper), stockings with BEAN / DOTTIE labels on the couch's left arm (x 0.5, z -1.5).
- Hair cane is placed in head space every frame (head world quaternion + headPos + offset), not parented to the head.
- Voices eleven_v4, one take each, ~475 credits (Bean Liam +3.5, Dottie Jessica +3, Mom Sarah +1.5; ~12.9K credits left before). Pauses inside takes > 0.28 s shortened to 0.2 s (except L04 "...hair clip" and L16 "...Oops") before processing; originals in voices_orig. Word timings: tools/align-words.py (pip install pocketsphinx). MIX CHECK PASSED (worst 7.5 dB).
- Rendered in the cloud (4 workers).

## Gotchas learned
- A prop placed after s.prim()/group creation must have its rest pose re-recorded (`s.rest.set`), or reset() snaps it back every frame: the whole wrapper pile collapsed to one point under the rug.
- cam.near() aims at the track's standing head height: for a character sitting on the floor it frames the top of the head. Use an explicit cam.F for floor-sitting inserts.
- Held canes: rotation [PI,0,0] extends the prop past the fist along the forearm; with the hand at chest height (arm [30,-26], elbow 88) it reaches the mouth.
- Mom walking in from the door, filmed from the front, is a back view. Film her entrance from the tree corner (cam.F([0.12,1.2,-1.75], 'mom')) so she walks toward the camera.

## Listen to before posting
- L09 fake sobbing (~1 s before "Bean did!")
- L15 "ME! ... I wish for a PONY!" (shouted, ~1 s gap after "ME!")
- L16 "...Oops."  L17 "BUSTED!"
- L01 gasp lead (~0.5 s before "Dottie!")

## Fix 17 Dec: Mom no longer says the name
Mads reported that Mom says "Ben" instead of "Bean". Only Mom's line 11 used the name, so it was cut from the take (no new voice credits): "They're in YOUR stocking." Mom's turn and Bean's reaction moved to b:stocking+0.55, and the beat pad grew to 1.1 s so she arrives and straightens before the insert. Frames 880-1637 re-rendered; new length 54.66 s. Cadence reels re-pointed to the new file.
