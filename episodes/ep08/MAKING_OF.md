# EP08 — how this episode was chosen and made

Written by Claude in the session that made the episode (December 2026). The brief: *one 45–60 s vertical short in Blox City, a concept from the research
that does not repeat a recent one, no synthesised music, captions for YouTube and Instagram, and notes on the thinking.* This file is those notes.
Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** "When your sister tells Santa EVERYTHING 😭🎅", 46.5 s, 36 shots, 17 lines, the cozy room at night with the toy-style Bean, Dottie and Mom,
and Santa on a video call.

---

## 1. Why this concept

- [PUBLISHING.md](../../PUBLISHING.md) and [research/2026-12-overnight-findings.md](../../research/2026-12-overnight-findings.md) say the same thing:
  our top four are all "When your sister…" or "In this town + monster", and holiday words lift views in December.
- The research file lists three next ideas. Idea 1 (hidden presents) is EP07. Idea 3 (the green grump) scored badly on "In this town" in December and needs several locations.
  **Idea 2, "When your sister tells Santa EVERYTHING", is the blame format of our 22K video with Santa as the judge**, in one room, at night.
- EP07's notes held it back for one reason: "mostly a phone call: little to look at, and it needs a Santa". So the work of this episode was to make the call the most
  watchable thing in the frame (section 3).
- It does not repeat EP07: there the kids break a rule together and Mom is the twist; here they turn on each other in front of an authority, and the authority turns on Mom.

## 2. How the story was built to be watched to the end and again

1. **Frame 1 is the premise.** Santa is already on the screen waving, the first word ("Santa!") is spoken at once, and the title sits on a card for 2.7 s.
2. **A physical gag inside 5 seconds:** the list unrolls across the whole floor and bonks into the wall.
3. **Three accusations, each with its own picture:** the empty FOR SANTA plate (Bean still has the last cookie, and eats the evidence on "checking for poison"),
   the shiny, dripping candy cane on the tree, and Santa, who has been licking a candy cane since "Go on…", freezing on "…and put them BACK".
4. **The flip:** "Oh yeah? SHE found the hidden presents!" / "That was OUR secret!" The snitch gets snitched on (and it points at EP07).
5. **The mild scare** our fastest-growing video is built on: the music stops, the screen turns red, "Kids… I see EVERYTHING." Then NAUGHTY is stamped next to both names.
6. **Mom catches them** (the ending of EP01, EP04, EP05 and EP07), and for once it backfires: Santa has a card for her too. "…It was Bean." / "I was a BABY!"
7. **The button and the loop:** "Santa… I have a list TOO." Her list is twice as wide and rolls over the kids' one; Santa puts his hand over his face.
   The last word runs straight into the first line ("Santa! I wrote down EVERYTHING Bean did!").
8. **Something new every 8–10 s** (QUALITY.md): list (3 s), plate (11 s), cane (17 s), Santa's turn (20 s), the flip (22 s), red screen (28 s), stamps (32 s), Mom (34 s), Mom's card (38 s), Mom's list (45 s).
9. **Rewatch bait:** both lists are readable when paused ("ate glue (again)", "socks in the fridge", "glitter. why."), and the call's small picture-in-picture shows the kids.

## 3. The Santa problem

No Blender in the session, and a fourth 3D character built from boxes would have looked worse than the cast. So Santa is **a 2D drawing on the tablet's screen**:
`santa.js` draws him on a canvas from a small state object (mood, where he looks, how far he leans in, the cane, the cards, a red tint), and `base()` in `shots.js`
redraws the canvas on every frame from the beat and the time. That makes him cheap to animate, he lip-syncs from the voice level like everyone else,
and a call screen is a look every kid knows. Close-ups of the screen fill the frame, so a third of the video is "Santa's shots" and the call is never a small rectangle in the back.

## 4. Script

| # | Speaker | Line | Picture |
|---|---|---|---|
| L01 | Dottie | Santa! I wrote down EVERYTHING Bean did! | Santa waves → Dottie lets the list fall open |
| L02 | Bean | Dottie, NO! Not the list! | he grabs for it, she holds it out of reach |
| — | | *(1.6 s)* | the list unrolls across the floor and hits the wall |
| L03 | Santa | Ho ho ho! Go on… | glasses on, candy cane out |
| L04 | Dottie | He ate YOUR cookies! | the empty FOR SANTA plate |
| L05 | Bean | I was… checking for poison! | holds up the last cookie, eats it |
| L06 | Dottie | He licked the candy canes… and put them BACK! | the wet cane on the tree → Santa stops mid-lick |
| L07 | Santa | Ewww. BEAN! | the cane flies off screen |
| L08 | Bean | Oh yeah? SHE found the hidden presents! | |
| L09 | Dottie | That was OUR secret! | both realise who is listening |
| L10 | Santa | Kids… I see EVERYTHING. | music stops, the screen goes red, slow zoom |
| L11–12 | both | NOOOO! | NAUGHTY stamped twice |
| L13 | Mom | WHO are you talking to? | the door, the light |
| L14 | Santa | Mom! You ate my cookies LAST year. | a card: NAUGHTY 2025 · MOM · COOKIE THIEF |
| L15 | Mom | …It was Bean. | |
| L16 | Bean | I was a BABY! | |
| L17 | Mom | Santa… I have a list TOO. | her list rolls over theirs; Santa face-palms → loop |

## 5. How it was made (in order)

| Step | What happened |
|---|---|
| Voices | ElevenLabs `eleven_v4`, one take per line: Bean = Liam, Dottie = Jessica, Mom = Sarah, Santa = the "Mr. Claus" library voice. **716 credits**; about 905 were left afterwards (until 27 Dec). |
| Getting the files | The cloud session could generate the takes but not download them (the audio host was not on the network allow-list). A cloud environment called **"Bloxcity"** now allows it; a session running there fetched the 17 files. Start voice work in that environment. |
| Timings | Whisper could not be downloaded here either, so word times come from a new offline aligner, `tools/align-words.py` (pocketsphinx forced alignment on the raw take, with a loudness-envelope fallback for words it does not know, like "Ewww" and "NOOOO"). I then corrected four first words and all of L04/L07/L11/L12 by hand against the envelopes. Do not regenerate `words.json` without redoing that. |
| Santa | `santa.js`, tested as still sheets before it went into the scene (section 3). |
| Set | Code-built in `setup()`: EP07's tree plus candy canes, the tablet with its live screen and a spot light that turns red with the screen, the FOR SANTA plate and note, crumbs on Bean's face, two paper lists that unroll (a textured plane whose scale and texture window grow together, plus a shrinking roll). |
| Animation | 17 beats. Three review passes: the first contact sheet had 8 flagged shots (a washed-out screen, cameras inside the tree on Mom's close-ups, heads cut off), then stills until the framing held. |
| Music | **The EP05 cue again**: a new one is a flat 1,500 credits and the account had 1,621. Not synthesised music; sleigh bells and hits are effects. |
| Mix | `npm run audio`, `npm run check`: MIX CHECK PASSED, 79 words, worst margin 7.7 dB. |
| Frames / assembly | 1,395 frames at 1080×1920, software GL, 4 workers; Remotion with `concurrency: 1`. |

## 6. What I am unsure about, and what to check before and after posting

- **I could not listen to the voices.** They were checked by level, envelope and alignment, not by ear. Listen once before posting, Santa's lines first (a new voice for the channel). One line costs 20–60 credits to redo.
- **Caption timing rests on a fallback aligner** plus hand corrections. If a word lights up early or late, fix its time in `words.json` and run `retime`, `audio`, `frames`, `video` again.
- **Santa is flat on purpose.** If it reads as cheap rather than as "a video call", the next step is a 3D Santa bust in Blender, not more canvas detail.
- The music is still the video-game cue. A bespoke Christmas cue is a one-file swap and an audio-only rebuild once credits renew.
- Same caveat as the research: public view counts show direction, not cause.
