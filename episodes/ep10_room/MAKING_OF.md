# EP10 (room version, NOT published) — how this episode was made. The published version is in ../ep10/

Written by Claude in the session that made the episode (1 December 2026). The brief came from the December calendar (`research/dec-calendar/`, 4 Dec):
*"In this town every lie lights your nose red. Bean blames Dottie for the mess and glows like a lamp. Twist: Mom's nose at the end."*
No title card, existing sets only, 40–50 s, captions that do not give the twist away. Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** "In This Town, Your NOSE Glows When You Lie 🔴😳", **41.6 s, 30 shots, 14 lines**, the cozy room in the evening with the toy-style Bean, Dottie and Mom.

---

## 1. Why it is built this way

- [PUBLISHING.md](../../PUBLISHING.md): "In this town" is a story format, not a title. The whole short has to be rule → a kid breaks it → consequence → twist.
  So the rule is shown before it is said: Bean lies in the first second and his nose switches on with a buzzer, and only then does Dottie say the rule.
- The rule is a **visible meter**. Each lie is one step brighter and one note higher on the buzzer, so the viewer can see the story escalate with the sound off.
- Mom catching the kids is the ending of our best videos. Here she catches Bean, forgives him, and the rule catches *her*.
- No title card (the council's call after EP07's first numbers), no new set, no Christmas: this is one of the calendar's evergreen format tests.

## 2. How the story was built to be watched to the end and again

1. **Frame 1:** the broken vase is on the table and Bean says "I didn't do it!". At 1.2 s his nose lights up. No intro.
2. **The rule in one line** (1.8 s), on an extreme close-up of the nose.
3. **Three lies, three levels:** the wind (the window is closed), a ghost, and "…Yours?" when Dottie holds up his ball. By the third the room is red.
4. **A prop gag at 11 s:** Dottie puts on sunglasses.
5. **Bean hides the nose with both hands** (17 s). Mom opens the door.
6. **"DOTTIE did it!"** (21 s): the biggest lie, a white flash and a siren.
7. **The confession** (26 s) switches the nose off with a power-down sound. The music stops. It looks like the end.
8. **The twist** (30 s): "It's okay, sweetie. I'm not mad." Her nose blinks on. Dottie puts the sunglasses back on, "Bean… RUN."
9. **Button and loop:** "Okay. A LITTLE mad." burns the frame out to white, and the white cuts straight to the first frame's "I didn't do it!".
10. **Something new every 8–10 s** (QUALITY.md): nose on (1 s), rule (2 s), window (6 s), ghost (9 s), sunglasses (11 s), ball (12 s), full power (15 s),
    hands (17 s), Mom (18 s), flash (21 s), off (27 s), Mom's nose (31 s), run (36 s), burnout (39 s).

## 3. Script

| # | Speaker | Line | Picture |
|---|---|---|---|
| L01 | Bean | I didn't do it! | broken vase, his nose buzzes on |
| L02 | Dottie | In this town your nose GLOWS when you lie. | close-up of the nose |
| L03 | Bean | It was the WIND! | level 2 |
| L04 | Dottie | The window is CLOSED. | the window |
| L05 | Bean | Then it was a GHOST! | level 3 |
| — | | *(1.2 s)* | Dottie puts on sunglasses |
| L06 | Dottie | Then whose BALL is this? | she holds up the ball |
| L07 | Bean | …Yours? | level 4, the room turns red |
| — | | *(1.4 s)* | Bean covers his nose; the door opens |
| L08 | Mom | WHO broke my vase? | |
| L09 | Bean | DOTTIE did it! | white flash, siren |
| L10 | Mom | Bean. Your NOSE. | |
| L11 | Bean | Okay! It was ME! I'm sorry! | the nose flickers and goes out |
| L12 | Mom | It's okay, sweetie. I'm not mad. | her nose lights up |
| — | | *(1.6 s)* | the kids look at it; sunglasses back on |
| L13 | Dottie | Bean… RUN. | they run |
| L14 | Mom | Okay. A LITTLE mad. | her nose burns out to white → loop |

## 4. How it was made (in order)

| Step | What happened |
|---|---|
| Voices | ElevenLabs `eleven_v4`, one take per line, the usual three voices and pitches. **576 credits** (about 8,050 of the month's 121,905 used afterwards). L11 began with a sniff and 0.9 s of silence: the first 0.62 s is cut from `voices_raw/L11.mp3`; the untouched take is in `voices_raw_untrimmed/`. |
| Timings | `tools/align-words.py`, then L02, L06, L08, L11 and L14 corrected by hand against the loudness envelopes. Do not regenerate `words.json` without redoing that. |
| The nose | A small sphere on each head, **hidden until it lights** (section 5), a point light that reddens the room, and a new face state `glow` in `web/src/engine/face.js` that paints a red blush around the nose on the face decal. |
| Set | The cozy room as built; `setup()` adds only props: the broken vase (stub, neck, puddle, shards, flowers), the ball in Dottie's hand, the sunglasses. |
| Sound | Three new effects in `tools/synth-audio.mjs`: `buzz` (the lie buzzer; `note` raises the pitch per lie), `siren`, `powerdown`. `tools/retime.mjs` now takes sfx times like `'w:mad+0.42'`. |
| Music | **The EP05 cue again**, re-cut (sneak → comedy → stop → spooky → panic). A new cue is 1,500 credits and is now affordable; it is a one-file swap and an audio-only rebuild. |
| Animation | 17 beats. First contact sheet: 11 flagged shots (Mom's head cut off, a camera inside Bean's head, Mom's body blocking Bean, backs to camera, an empty run shot). Fixed over several still passes. Two lint flags are left on purpose: the nose extreme close-up and the run. |
| Mix | MIX CHECK PASSED, 60 words, worst margin 7.6 dB. |
| Frames / assembly | 1,247 frames at 1080×1920, software GL, 4 workers; Remotion with `concurrency: 1`. |

## 5. What went wrong on the way (worth knowing for the next glowing thing)

- **Bright red turns orange.** The ACES tone curve desaturates strong emissive red. A deep red base colour with a low emissive (0.3–0.7) stays red; the bloom does not pick up pure red, so the "glow" has to be drawn.
- **No helper planes in front of faces.** A translucent halo sphere read as a flat disc, and an additive plane left a visible box because the depth-based passes (ambient occlusion, depth of field) see it. The blush painted on the face decal has neither problem.
- **Unlit noses must be invisible.** A skin-coloured nose on Dottie caught Bean's red light and looked like she was lying too.
- **The room light must stay away from the head** (0.75 m in front): closer than that it bleached Bean white.
- **Mom needs distance.** Her head is 0.48 m wide: put the camera about 2 m away. `on:'mom'` and close cameras cut her head off.

## 6. What I am unsure about, and what to check before and after posting

- **I could not listen to the voices.** They were checked by level, envelope and alignment, not by ear. Listen once before posting, L11 (the trimmed confession) and L14 first. A line costs 20–60 credits to redo.
- **Caption timing rests on the fallback aligner** plus hand corrections. If a word lights up early or late, fix its time in `words.json` and run `retime`, `audio`, `frames`, `video` again.
- **The December research says "In this town" titles are weaker this month** than "Every Mom only has…"-style rule titles. The calendar keeps this title as a test; publish.md has a "When your…" fallback.
- The burnout to white at the end is strong. If it reads as a glitch rather than a joke, lower the last `flash` in `noseState()` and re-render the final beat only.
- Same caveat as always: public view counts show direction, not cause.
