# dec11 — When your sister eats your LAST SLICE (Sister Stories #16)

Made on Mads's MacBook Air (8 GB), 2026-12-10, one render job at a time. Branch `claude/sister16-mac`.

## Why this premise
Council on 2026-12-10 (`research/council/2026-12-10-relatable-premise.md`), built on our own Shorts' numbers and the market research:
the last slice of pizza is the most relatable everyday sibling fight. Dropped for safety: "whole slice in one bite" (choking stunt; Dottie takes two bites)
and any food for the cat. Fallback premise if this one underperforms: "steals the TV remote EVERY night".

## Story
Night, the cozy room. The pizza box is open, "FOR BEAN ♥" in the lid, one slice left with a pepperoni smiley. Frame 1: Dottie grinning with the slice.
Bean shouts from the hall; Dottie eats it in two bites. Bean runs in to an empty box. Dottie (sauce dab on her face, the viewer's clue) blames the
sleeping cat, who opens one offended eye; Mom: "Muffin is ASLEEP", so Dottie fake-cries and blames Bean. Mom punishes Bean; Dottie gloats.
Re-hook (~55 %): Mom sees her note in the empty box, "I made that slice SPECIAL." Trap: "Only a pizza EXPERT would know what was on it."
Dottie: "Easy! A pepperoni SMILEY face! I'm the BEST!" ...Oops. BUSTED. Crusts for Dottie, a fresh smiley slice for Bean.
Ending B: Bean's send line + "Follow for more!" on screen; Dottie's hand creeps toward his slice and it loops to frame 1.

## Production notes
- 18 ElevenLabs takes (eleven_v4, one generation each, no retries, ~1,000 credits). Word timings from the takes go to scribe.json -> words.json.
- Music: the EP05 cue, as in dec08. MIX CHECK PASSED (worst word margin 7.8 dB). Length 48.9 s, 37 shots.
- New engine bit: face decal `sauce` (tomato sauce round the mouth, like `choc`).
- The coffee table is moved back between the kids every frame (room.glb parts); the box, slices and crust are code-built.
- Held slice: crust at the fist, tip up, face toward the camera: rotation (-90, 180, -6) in the hand; the slice must stay beside the face, not over it.
- Library cat: its head is along local +z (facing -22 here). Asleep = body lowered, eyes scaled shut, floating "z" labels.
- Mac setup: Homebrew `ffmpeg-full` for rubberband (`PATH=/opt/homebrew/opt/ffmpeg-full/bin:$PATH`), Playwright Chromium,
  numpy for words-from-scribe; tools/stills.mjs now falls back to Playwright's own Chromium when /opt/pw-browsers is missing.

## Listen to before posting
- L08 fake sobbing ("Then it was BEAN!"), the sob lead-in before the words.
- L02 whispered "Too late." and L11 whispered "Mmm. So good."
- L15 "...Oops." and L16 "BUSTED!"
- L01 Bean shouting from another room.

## Finish (cloud, 2026-12-10 afternoon)
The Mac Remote Control session froze after the draft frames, so the episode was copied to the cloud (branch `claude/project-thread-oyye67`) and finished there.
Polish: shot 2 ("Too late") camera moved to yaw 28 so the slice sits beside Dottie's face instead of over it; loop shot 36 now has Dottie at
DC [0.02, -1.02] peeking past Bean's slice with a smirk (before, her arm read like a hug from behind). Final render: cloud, 4 workers.
