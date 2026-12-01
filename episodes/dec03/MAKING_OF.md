# DEC03 — how this episode was made

Written by Claude in the session that made the episode (1 December 2026). The brief: the December calendar's main story
"When your sister finds the advent calendar FIRST 😭🎄" (`research/dec-calendar/ideas.json`), 40–50 s, vertical, light voice, an existing set,
no title card, captions that do not spoil the twist. Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** 40.8 s, 30 shots, 14 lines, the cozy room at night with Bean, Dottie and Mom. Posts on 3 December.

---

## 1. The story, and why it should be watched to the end

The idea line was: "Bean wakes up on Dec 2 to find all 24 doors open and Dottie with chocolate on her face. Twist: one door is still shut, and it's Mom's."

1. **Frame 1 is the premise** (no card): the calendar with every door hanging open, wrappers still falling, and "Dottie! It's only December THIRD!" from the first frame.
2. **0–9 s, the crime:** chocolate all over Dottie's face ("I got hungry"), then "I saved you ONE" and the golden door 24.
3. **9–14 s, a physical gag:** Bean runs at the door, pulls, and flies backwards.
4. **14–22 s, the mystery builds:** the bite mark and the chipped tooth ("I even BIT it"), the spoon that bends, the bow that drops off and shows a padlock.
5. **22–24 s, the turn:** "Wait… is that a LOCK?" and the tag swings out: MOM ♥.
6. **24.5 s, the music stops.** The light goes on, Mom is in the doorway with the key: "Looking for THIS?"
7. **27–34 s, the payoff:** the key turns, the door opens on a glowing chocolate Santa ("Whoa…"), and Mom bites its head off: "Moms ALWAYS find it first."
8. **The loop:** Mom, chocolate on her own face, asks "Now… who ate the other twenty-three?" The kids point at each other, and the first line of the
   video ("Dottie!") is the answer.

Something new every 8–10 s (QUALITY.md): chocolate face (3 s), golden door (8 s), the pull (12 s), bite mark (17 s), spoon (20 s), lock and tag (22 s),
Mom and the key (25 s), the Santa (29 s), the chomp (33 s), the blame (37 s).

It follows the EP01 recipe that the hits share: toy characters, the cozy room at night, pitched-up voices at normal speed, Mom catches them.
It differs from EP07 and EP08 in that Mom is not the judge here: she is the one who planned it.

## 2. What was built

- **The calendar** (`shots.js`): a house-shaped box on the table with 23 hinged, numbered doors, a star cell, a snowy roof with bulbs, and the
  golden door 24 with its own canvas face (bite mark, chip), a bow that hides the padlock, and the MOM tag.
- **Chocolate on a face**: a new `choc` face state (0..1) in `web/src/engine/face.js`, used on Dottie from frame 1 and on Mom at the end.
- **`cutAt` on a beat** (`tools/retime.mjs`): explicit, beat-local cut times, so a cut can land on a word instead of an even split.
- Room, tree, bulbs and gifts are the EP08 set. No new location.

## 3. Voices

ElevenLabs `eleven_v4`: Bean = Liam (+3.5 st), Dottie = Jessica (+3 st), Mom = Sarah (+1.5 st), one take per line, about 626 credits. The idea was written for 2 December; when the calendar was re-cut to post it on the 3rd, the first line was recorded again as "December THIRD" (56 credits, `voices_raw/L01_second.mp3` is the old take) and only the opening shot was re-rendered.

- L02 ("I got hungry") came with 2 s of mumbling in front; the raw take was cut at 2.25 s (`voices_raw/L02_full.mp3` is the original).
- **Word timings are hand-set** in `words.json` against each take's loudness curve. The offline aligner failed on 5 lines, and Scribe's
  alignment of a speech node returns the prompt including the direction tags, so its times are skewed. Do not regenerate `words.json`
  with `tools/align-words.py` or `tools/words-from-scribe.py` without redoing them.
- **Nobody has listened to the voices by ear.** The mix check passes (worst word margin 7.6 dB), but the owner should listen once before posting.

## 4. Music

A new 60 s playful Christmas instrumental (ElevenLabs music, 900 credits), made to be reused by the other December videos:
`/mnt/project-files/music/xmas_cue_01_playful_60s.mp3`. It plays from frame 1, stops when the door opens, and its ending is laid under the last 13 s.
Scribe found no words in it. Note: transcribing a music node costs 330 credits; transcribing a speech node is free.

Credits used in this session: about 1,920 of 121,905.

## 5. Known limits

- Two shots in the door beat are outside the 1–2 s range (0.73 s for the kids' turn, 2.13 s for Mom's line). Kept: the first is a reaction, the second holds the key.
- The final MP4 and the frames are not in the repo; the MP4 is in `/mnt/project-files/dec03/`.

## 6. Rebuild

```
node tools/process-voices.mjs dec03
node tools/retime.mjs dec03
node tools/synth-audio.mjs dec03 && node tools/check-mix.mjs dec03
node tools/render-frames.mjs dec03 --workers 4
node tools/render-video.mjs dec03
```
