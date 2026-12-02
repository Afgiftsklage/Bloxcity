# EP09 — how this episode was made

Written by Claude in the session that made the episode (1 December 2026). The brief: *the 5 December slot of the December calendar,
"When your sister blames the broken ornament on you 😭", 40–50 s, no title card, existing sets only, built on the EP08 pipeline.*
Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** 47.9 s, 39 shots, 18 lines, the cozy room at night with the toy-style Bean, Dottie and Mom, and the EP07/EP08 tree.

---

## 1. The premise and what was added to it

The calendar entry (`research/dec-calendar/ideas.json`, 12-05 A): *a secret pillow fight knocks Mom's favorite ornament off the tree. Dottie points at Bean.
Twist: Mom asks one question only the guilty one can answer.* It is the blame format of the channel's 22K video with a Christmas object.

Three decisions on top of that:

1. **The viewer sees who did it.** The first five seconds show Dottie throw and Bean duck, so every later line is unfair to Bean. Being wrongly blamed is the
   feeling the title promises, and it is what makes someone wait for the pay-off.
2. **The question is a trap for a show-off, not a quiz.** Mom picks up the pillow, looks across the room and asks "Wait… who can throw THAT far?"
   Dottie cannot help it: "ME! I'm the best thrower EVER!" … "Oops." A child can follow it without any explaining.
3. **The loop is the same mistake again.** Mom says "Dottie… MY turn," winds up with the pillow right in front of the tree, her backswing hits it and the tree
   starts to tip while Bean shouts "Mom, NO! Not near the tree!" The video cuts there and the first line is "Dottie, NO! Not near Mom's ornament!"

## 2. Built for the two hit tests (stayed to watch ≥ 70 %, average watched ≥ 90 %)

- **No title card** (owner's call after EP07). Frame 1 is Bean shouting with the BEST MOM ornament over his shoulder; the first word is spoken at 0.07 s;
  the ornament gets its own close-up at 2.1 s, on the words "Mom's ornament".
- **The crash is at 6.3 s**, inside the window where people decide to stay: pillow hits the tree (4.8 s), the ball swings, slips, bounces off a branch, breaks.
- **Something new every few seconds:** ornament close-up (2 s), throw (3 s), crash (6 s), the split BEST | MOM piece (8 s), "You broke it" (11 s), "And YOU ducked" (15 s),
  Mom and the light (17 s), the blame (20 s), fake tears with a peek (25 s), "Go to your room" (28 s), "Night night, Bean" behind Mom's back (30 s),
  the question (32 s), the brag (35 s), "Oops" (39 s), "BUSTED!" (40 s), "MY turn" (42 s), the tree (46 s).
- **Length:** 47.9 s, inside the 40–50 s target and under the channel's 61 s ceiling for hits. Shots average 1.23 s (0.80–1.67 s).
- **Captions in publish.md** name the situation and stop at "Then Mom asked ONE question."

## 3. Script

| # | Speaker | Line | Picture |
|---|---|---|---|
| L01 | Bean | Dottie, NO! Not near Mom's ornament! | Bean in front of the tree → Dottie winding up → the BEST MOM ball |
| L02 | Dottie | Take THIS! | she throws at the lens |
| — | | *(2.6 s, music stops on the crash)* | pillow hits the tree, Bean dives, the ball swings, slips, bounces, breaks |
| L03 | Bean | That was Mom's FAVORITE! | the pieces: BE│ST MOM split in two |
| L04 | Dottie | Wow, Bean. You broke it. | |
| L05 | Bean | ME?! YOU threw it! | |
| L06 | Dottie | And YOU ducked. | shrug |
| L07 | Mom | WHAT was that noise? | door, light |
| L08 | Dottie | Bean broke your ornament! | both arms pointing; Mom gasps |
| L09 | Bean | She's LYING! She threw the pillow! | |
| L10 | Dottie | *(sobbing)* I told him to stop! | she peeks to see if it works |
| L11 | Mom | Bean! Go to your room! | |
| L12 | Dottie | *(whisper)* Night night, Bean. | little wave behind Mom's back |
| L13 | Mom | Wait… who can throw THAT far? | Mom picks up the pillow; no music |
| L14 | Dottie | ME! I'm the best thrower EVER! | |
| L15 | Dottie | …Oops. | music stops, crickets |
| L16 | Bean | BUSTED! | |
| L17 | Mom | Dottie… MY turn. | pillow goes up |
| L18 | Bean | Mom, NO! Not near the tree! | her backswing hits the tree; it starts to tip → loop |

## 4. How it was made

| Step | What happened |
|---|---|
| Voices | ElevenLabs `eleven_v4`, one take per line, the usual cast (Bean = Liam, Dottie = Jessica, Mom = Sarah), pitched up as in EP08. **753 credits** for 18 lines; about 113,700 of 121,905 were left afterwards. The files downloaded directly in this session. |
| Timings | `tools/align-words.py` (offline pocketsphinx): all 18 lines aligned. Three corrections by hand against the loudness envelopes (first words of L05 and L13, "I'm the" in L14). Do not regenerate `words.json` without redoing them. |
| Set | No new set. The cozy room with the table hidden to clear the floor, the EP07/EP08 tree (now a group that can shake and tip), gifts moved off the acting marks. |
| Props (all code-built in `setup()`) | Mom's ornament: a big red ball with gold BEST MOM lettering on a thread; it swings from its hook, falls, bounces and is replaced by two open half shells with a silver inside, 18 flat pieces, the cap and the lettering split in two. Pillows are clones of the room's own cushion and bed pillow. 22 feathers. |
| Animation | 20 beats. Three still passes: the first contact sheet had 7 flagged shots (kids cut off in the two-shot, Mom seen from behind, a camera inside Dottie's legs, blown-out faces next to the tree light and in the door light), then stills until the framing held. Final lint: 3 soft warnings (an arm passing a face, Mom bending out of frame while she picks up the pillow, Mom at the edge of the wide shot). |
| Music | **The playful Christmas cue from the project files** (`music/xmas_cue_01_playful_60s.mp3`, ElevenLabs music, 60 s), the first episode with Christmas music instead of the EP05 game cue. No new credits. It stops for the crash, the door, Mom's question and "Oops", and its own ending lands on the last frame. Bells, hits and the crash are synthesised effects. |
| Mix | `npm run audio`, `npm run check`: MIX CHECK PASSED, 74 words, worst margin 7.6 dB, mix peak −1.7 dBFS. |
| Frames / assembly | 1,438 frames at 1080×1920, software GL, 4 workers; Remotion with `concurrency: 1`. |

## 5. What I am unsure about

- **Nobody has listened to the voices.** They were checked by level, envelope and alignment, not by ear. Listen once before posting: L10 (the fake crying starts with
  about a second of sobs), L16 (a laugh before "BUSTED!") and L15 ("Oops") are the ones most likely to sound off. One line costs 30–60 credits to redo.
- **Bean's dive.** When the pillow comes he drops flat on the rug. It reads as a dive in motion, but it is a hard pose for these rigs.
- **The ending shows the tree starting to fall, not landing.** That is on purpose for the loop; if comments ask "what happened to the tree", that is a sequel hook.
- The episode number is EP09 in this repo; EP06 lives on another branch and the calendar uses dates, not numbers.
