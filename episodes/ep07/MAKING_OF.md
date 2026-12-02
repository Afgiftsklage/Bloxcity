# EP07 — how this episode was chosen and made

Written by Claude on 2026-12-01, in the session that made the episode. The brief was: *make one video, use the research in the repo,
pick any concept that could go viral, and write down the thinking and the method.* This file is that write-up.
Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** "When your sister finds the HIDDEN presents 😭🎁", 47.9 s, 36 shots, 16 lines, the cozy room at night with the toy-style Bean, Dottie and Mom.

---

## 1. What I read first

| Source | What I took from it |
|---|---|
| [PUBLISHING.md](../../PUBLISHING.md) (Nov study, 883 Shorts) | The 10M+ titles are *situations every kid has lived*, told in the second person. "3 AM" alone is over-used. |
| [research/2026-12-overnight-findings.md](../../research/2026-12-overnight-findings.md) (1 Dec, 1,519 videos + our channel snapshots) | **This is the one that decided the episode.** Our own top four are all "When your sister…" or "In this town + monster". "POV" (5.2K median) and "3 AM" (1.9K) are now below the 8K baseline. Holiday words lift views; idea 1 on its list is *"When your sister finds the hidden presents"*. |
| [QUALITY.md](../../QUALITY.md) | The house recipe, and which experiments lost: long multi-location stories, vague titles, synthesised music. |
| Other branches (`ep06-kitchen`, `claude/laughing-planck-ma9txn`, `ep05-horror`) | What is already on the channel, plus three production lessons I reused (section 6). |

The overnight research lives on the branch `research/overnight-2026-12`, not on `main`, so this episode's branch is built on top of it.

I also re-queried the raw December data (`research/overnight/niche_dec.jsonl`) for the specific topic before committing to it:

| Title contains | n | Median views | > 1M |
|---|---|---|---|
| all December results | 1,530 | 7.7K | |
| present / gift | 71 | **20.9K** | 13 |
| mom + Christmas / Santa / present | 25 | **32.9K** | 5 |
| sister | 98 | 14.2K | 11 |

Closest existing hits: "I Found My Future Christmas Presents 🎁" 2.2M (uploaded this week), "CHILD VS TEEN TRYING TO FIND YOUR CHRISTMAS PRESENTS😭" 1.0M,
"Perfect Gift To Prank Siblings on Christmas 😭" 11.6M. The situation is proven, and nobody in the sample has told it as a "When your sister…" story.

Same caveat as the research files: these are public view counts from search results. They show direction, not cause, and nothing here can promise a hit.

## 2. Concepts I weighed

My first two ideas came from the November data alone, before I had found the December branch:
"your sister always steals your food" (114M reference title) and "siblings blaming each other" (27M).
Both turned out to be **already on the channel** ("…steals your cookies EVERY night" 29K and "…blames EVERYTHING on you" 22K, our two best videos).
That was useful: it confirmed the format, and ruled out repeating the topic.

| Candidate | For | Against | Verdict |
|---|---|---|---|
| **When your sister finds the hidden presents** | Research idea 1. Sister + 😭 + a December topic with a 20.9K median. One room at night (our best format). Very visual: shaking boxes, a box that shakes back, eyes in the dark. | Needs Christmas set dressing. | **Chosen** |
| When your sister tells Santa EVERYTHING | Reuses the blame format (22K). | Mostly a phone call: little to look at, and it needs a Santa. | Good second December episode |
| In this town, a green grump steals one thing from every house | Our fastest-growing format; "Grinch" has the best median (54K). | "In this town" is at 4.4K median in December; too close to an existing character; multi-location. | Not now |
| Elf on the shelf moves / fake Santa | Trending. | New character models; I had no Blender in this session. | Later |

## 3. How the story was built to be watched to the end and again

Each choice maps to something in the research.

1. **Frame 1 is the premise.** Dottie is already holding a present next to her face, the pile and the tree are behind her, and the first word is spoken at 0.1 s.
   The EP06 notes say people leave in the first seconds, and the outside guidance in the overnight file says the first 1–2 s decide the push.
2. **The title is on screen for the first 2.7 s** as a white card ("When your sister finds the HIDDEN presents 😭🎁").
   The "When your…" framing is what makes these videos relatable, and until now it existed only in the YouTube title. This is new for the channel and opt-in (`"hook"` in `script.json`).
3. **A forbidden thing, said in five words:** "But Mom said NO peeking!" The channel's best stories all have one clear rule to break.
4. **A running gag that plants the twist:** every present they shake is socks ("Hmm… socks." / "Mine's a ROBOT! …No. Socks." / "Why is EVERYTHING socks?!").
   It is three quick laughs, and it is also the clue that the pile is a decoy.
5. **The fake-out** from the research note: the biggest present shakes *back*. The music stops dead for it, then two eyes open under the lid.
   This is the mild-scare beat our fastest-growing video (the mom's-voice monster) is built on.
6. **The relatable punchline** is the 22K video in one line: the sister who started it turns instantly: "It was BEAN! He MADE me!" / "WHAT?! You woke ME up!"
7. **Mom catches them** (the ending of EP01, EP04 and EP05), popping out of the box in a Santa hat with a flat "Ho. Ho. Ho." in silence.
8. **A second reveal that pays for a rewatch:** "Shh… they NEVER find the real presents." She opens a plain cardboard box marked **HOMEWORK**.
   That box sits on the couch in the background from the second shot onward, readable behind Bean at 13 s, so a second viewing finds it.
9. **The loop:** the last line ("…they never find the real presents") runs straight into the first ("Bean! I found the hidden PRESENTS!"), now ironic.
10. **Short:** 48 s. Our shortest videos had the best average-viewed percentage, and everything over a minute is at the bottom of the table.
11. **Comment bait that costs nothing:** "Where does YOUR mom hide the presents?" (suggested pinned comment in publish.md).

## 4. Script

| # | Speaker | Line | Picture |
|---|---|---|---|
| L01 | Dottie | Bean! I found the hidden PRESENTS! | present by her face → wide on the whole pile |
| L02 | Bean | But Mom said NO peeking! | finger wag, glance at the door |
| L03 | Dottie | We're not peeking… we're SHAKING. | present to her ear, rattle |
| L04 | Dottie | Hmm… socks. | tossed over her shoulder, Bean ducks |
| L05 | Bean | Mine's a ROBOT! …No. Socks. | lifts it over his head, squeezes it, deadpan to camera |
| L06 | Dottie | Why is EVERYTHING socks?! | one in each hand, both go flying |
| L07 | Bean | Not… THAT one. | over their shoulders: the giant present |
| L08 | Dottie | The BIGGEST one is MINE! | gasp, run, hug, shake |
| — | | *(1.7 s, music stops)* | it shakes back |
| L09 | Bean | Dottie… presents don't shake BACK. | Dottie tiptoes backward to hide behind him |
| L10 | the box | Who… is… PEEKING? | the lid lifts, two eyes |
| L11 | Dottie | It was BEAN! He MADE me! | points, then shoves him forward |
| L12 | Bean | WHAT?! You woke ME up! | the eyes watch the argument like a tennis match |
| — | | *(1.4 s, silence)* | the lid flies off: Mom in a Santa hat |
| L13 | Mom | Ho. Ho. Ho. | sleigh bell on each "Ho", the kids frozen |
| L14–15 | both | AAAAAH! / RUN! | they run; Mom watches them go, a door slams |
| L16 | Mom | Shh… they NEVER find the real presents. | the HOMEWORK box opens, presents rise in a gold glow → loop |

## 5. How it was made (in order)

| Step | What happened |
|---|---|
| Voices | ElevenLabs `eleven_v4`, one take per line, the usual cast (Bean = Liam, Dottie = Jessica, Mom = Sarah). The box is Mom's voice at −4 semitones. **860 credits.** |
| Timings | `npm run voices`, then `npm run captions`. Whisper's word times were wrong on every slow line (it put "socks" 0.5 s early and the second "Ho" a full second early), so `words.json` is **hand-corrected from the loudness envelopes** in `voices.json`. Do not re-run `npm run captions -- ep07` without redoing that. |
| Set | No Blender in this session, so everything new is code-built in `setup()` in `shots.js` with `s.prim` / `s.label` / `s.addLight`: the tree and its twinkling lights, a second light string on the front wall, the presents, the giant present (four walls and a hinged lid, so Mom can stand inside), the eyes, the Santa hat, the HOMEWORK box. The table and cake are hidden. |
| Animation | 17 beats in `shots.js`. Two contact-sheet passes: the first had 11 flagged shots (cameras outside the room, heads cut off, a present over Bean's face, blown-out glow), the last has 0. |
| Music | **Reused the EP05 cue** instead of generating a new one. A music generation is a flat 1,500 credits and the account had 3,764 left until 27 Dec. Reusing it keeps enough for about two more December episodes' voices. The Christmas colour comes from three new synthesised effects instead: `sleigh`, `rattle`, `squish`. |
| Mix | `npm run audio` then `npm run check`: MIX CHECK PASSED, 66 words, worst margin 7.7 dB. |
| Frames | 1,438 frames at 1080×1920, software GL, 4 workers. |
| Assembly | Remotion with `concurrency: 1` (see below), captions as usual, plus the new premise card. |

## 6. Lessons reused from the other branches

- Remotion with 4 parallel tabs left black rectangles in about 1 frame in 400 on the kitchen episode, so `tools/render-video.mjs` now defaults to `concurrency: 1` here too.
- `s.prim()` records its rest scale and `reset()` restores it every frame: shape with geometry, animate scale per frame only.
- Hand props are code copies passed to `hold()`; every tossed present is a separate free copy that flies from the hand to its resting place.

## 7. New in the repo with this episode

- `script.json` → `"hook": { "text", "seconds" }` → `timeline.hook` → a premise card in `remotion/src/Episode.tsx`. Leave the field out and nothing changes.
- `tools/stills.mjs`: full-resolution stills of chosen frames, for checking a pose or a glow without a contact sheet.
- Effects `sleigh`, `rattle`, `squish` in `tools/synth-audio.mjs`.

## 8. What I am unsure about, and what to check after posting

- **The premise card is a guess.** It follows a convention of the niche, but the channel has never tested it. Compare this video's swipe-away and average-viewed numbers with the cookies and blame videos. If it hurts, remove `"hook"` from `script.json` and run `npm run video -- ep07` again; the frames do not need re-rendering.
- **The music is the video-game cue.** It fits the beats (sneak → spooky → comedy → panic → ending) but it is not Christmas music. A bespoke cue is a one-file swap and an audio-only rebuild.
- **I could not listen to the voices.** They were checked by transcript, level and envelope, not by ear. Listen once before posting; a single line can be regenerated for about 60 credits.
- The December study had no likes, dates or retention, and its medians mix channel sizes. The topic choice rests on our own top four more than on any one median.
