# dec18 — When your sister blames the DOG (Sister Stories #19), making of

Made 15 Dec 2026 for Fri 18 Dec 16:00. Mads: "take your time ... try to improve the previous style".

## Story (49.2 s, 16 lines)
- Frame 1: Dottie on the rug, cheeks full, folding a candy wrapper into a star; Mom's tin "XMAS CANDY / HANDS OFF!" open; Pepper asleep in his bed. Bean: "Dottie! Mom's SECRET candy?!"
- Plant: Dottie puts a foil star on the sleeping dog's nose and scatters stars round his paws ("Shh. The DOG ate it.").
- Mom comes in, Dottie points at Pepper, Mom: "BAD dog! No TREATS!" Pepper's sad puppy eyes + whimper (the second victim).
- Bean protests, fake sobs, "Good boy." pat behind Mom's back (Pepper side-eyes her).
- [REHOOK] ~27 s (55 %): Mom picks up a wrapper: "Every wrapper is a little STAR?"
- Trap = praise the scapegoat: "Pepper must be a GENIUS." Dottie's pride: "I'M the star-folding CHAMPION!" ... "Oops." "BUSTED!"
- Payoff: no candy for Dottie, TWO dog treats for Pepper. Loop: Mom puts the tin on the table, Dottie's hand creeps to it behind Bean's "Follow for more!".

## What is new vs earlier sister Shorts
- One continuous room set (one-scene engine) with everyone moving at once, plus 12 hard cut-ins (faces, the dog, the star) = a new picture every ~2 s.
- Pepper: the puppy rig recoloured black/white (so he is not the Secret Puppy), eyelids (sleep, side-eye), sad droop ears, big eyes, begging, trotting with his treat.
- Blocking was redone so faces read from the camera (Pepper's bed in front-right, Dottie stands behind the tin). Mom's scolding is an over-the-shoulder shot from behind Dottie.

## Voices (eleven_v4, ~400 credits)
Bean Liam +3.5, Dottie Jessica +3, Mom Sarah +1.5. Raw takes in voices_raw/ (copy in project files).

## Listen to before posting
- L02 "Shh. The DOG ate it." (mouth-full whisper; words hand-timed)
- L07 fake sob (about 1 s of sobbing before "Why would I lie?")
- L12 "...Oops."  L13 "BUSTED!"
- L01 gasp lead (~0.6 s before "Dottie!")

## Known nits
- A few frames of elbow-in-head flagged by the overlap check (hook 3 frames, Dottie's slump at "Dottie. NO candy", Bean jumping at "BUSTED"): tiny, left in.
- tools/dev/probe.mjs: a small dev tool that loads an episode and evaluates JS (positions, facing) for blocking work.

## Gotchas learned
- cam.near()/cam.insert(who) aim at the standing head height from the track, so a seated character gets the top of the head: use an explicit cam.F for seated close-ups.
- A character whose look target is behind them turns the head up to 60°, so a "3/4 front" camera can end up on the side of the head.
- 9:16 two-shots of people 1.5 m apart do not fit in this room: stack them in depth or use OTS/inserts.
