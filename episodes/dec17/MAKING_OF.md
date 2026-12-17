# dec17 — When your sister drinks Mom's SECRET hot cocoa (Sister Stories #22), making of

Made 17 Dec 2026 (thread "Make and post a Short today"), cloud only. Built on the dec24 one-scene blocking (same room, marks, camera helpers), new object, new loops, new trap.

## Numbers check that picked the premise (Windsor, lifetime views on 17 Dec)
- Family sister Shorts, Mom's SECRET food / blame, 40-51 s: 19-34K, 86-109 % viewed.
- Newer concept tests (teen phone, crypto bro, roast, wordless loop): 1.3-1.8K. Town tests 1.3-2.9K at 49-67 %.
- Secret Puppy Ep 1-2: 118 / 187 after 1-2 days (too early).
- Reading: the premise (family + secret food + blame) drives views, the look alone does not. Keep the new look, use the winning premise.

## Build
- Face decal additions (web/src/engine/face.js): `stache` (0..1, cocoa mustache, shrinks toward the middle as it is licked off) and `dot` (the spot she missed). Driven from base() via `s.dottie.expr({...})` every frame (expr is Object.assign, so values persist).
- Mug: code-built (mkMug), held in the right fist with rotation [-PI/2,0,0]; three copies (Dottie, Bean, Dottie for the loop) switched with hold(...).
- L01 gasp lead cut from 0.62 s to 0.40 s (silence removed in voices/L01.wav, words.json + voices.json shifted by hand; don't re-run `npm run voices` without redoing it).
- Voices eleven_v4, one take each, ~430 credits.

## Gotchas
- Dottie facing Mom (behind her, -z) turns her back to every camera. Keep Mom at the dec24 mark M_ST and Dottie at face 40 during the trap; Dottie close-ups from az ~100.
- The door insert from [0.9,1.2,-1.0] is blocked once Dottie stands near Bean; film the entrance from the tree corner [0.12,1.25,-1.75].

## Listen to before posting
- L07 fake sobbing ("He drank it ALL, Mommy!")
- L13 "EASY! Cinnamon, THREE marshmallows and whipped cream!" (fast)
- L14 "...Oops."  L15 "BUSTED!"
