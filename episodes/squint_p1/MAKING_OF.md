# Inspector Squint, pilot 1: "WHO Walked on Mom's CLEAN Floor?"
Staged on estimated line lengths in the morning of 22 Dec 2026, voiced, scored and rendered the same day after Mads' "Ok to everything" (11:49 Copenhagen).
Script: `/mnt/project-files/squint/pilots/1-clean-floor/` (this folder holds the working copy). Show bible: `/mnt/project-files/squint/00-show-bible.md`. Titles and captions: [publish.md](publish.md).

## State
16 lines, 66 words, 41.3 s, 32 shots (average 1.3 s). Final video and cover: `/mnt/project-files/squint/pilot-1/`. Nothing is booked; Mads watches it first and the channel is still open.
**Nobody has listened to it.** Voices and music were chosen and checked by measuring (pitch, loudness, word timing), never by ear.

## Voices (ElevenLabs, eleven_v4, one take per line, none repeated)
| who | voice | id | pitch in our pipeline |
|---|---|---|---|
| Squint | "Inspector Squint", custom-designed for the show | `gp2rSbqxEecjPRwvTPCw` | 0 (L06 +2) |
| Wren | library "Emma - Wry, Gritty Hero" | `dmWfLQZJq7wNPv9WmtiM` | +3.5 (L08 +5) |
| Mom | library "Lena - Engaging and Relatable Mom" | `roYauZ4bOLAKvVZTPLre` | 0 |

ElevenLabs refuses to design a child's voice (a safety rule, not something to word around), so Wren is a young adult actor pitched up.
Listen to: the whispers L02 "Wren did! I have proof!" and L09 "He's gone!", the low L06 "Too big to be a clue", the quiet L13 "Squint. Look down.", and whether Wren sounds like a child in L05, L08 and L11.
Checking the words: ElevenLabs' own transcript repeats the prompt, direction tags included, so it proves nothing. A free offline decoder (pocketsphinx without the script) heard matching sounds and no spoken tags; the whispered L02 is the least clear.

## Music
`music/squint-tiptoe.mp3` (ElevenLabs, 60 s, 450 credits): tiptoe pizzicato, a chase, a return and a button. Cues are in script.json. It is silent from the moment Wren holds him until "He's wearing MY shoes".

## How it is built
- `web/src/squint-kitchen.js` = the room, light, jam, shiny floor and the print finder, for every kitchen episode (pilot 2 and 3 can start there).
- `shots.js`: `scene.tracks` = who walks where; `marks()` = every moment as a word or beat; `mopAt()` = where the mop is; `wrenAct / momAct / carried / squintHead` = the acting; `CUTS` = one line per picture.
- The prints are not placed by hand. The whole film is posed once, and each time a sole that was in the air is down again it leaves a print there. The film start gets the prints of his run-in. Older prints under the two stamped pairs are left out so that the stamp reads.
- Only the evidence is red: jam, prints, soles, jar. Shouted caption words are gold through `key` in script.json, because the engine colours shouts red.
- Caption rule: faces above 60 % of the height; captions sit at 68 %.

## Three fixes from the look test
- Prints are boot soles (tread bars, arch, heel) instead of blobs: `sole: true` in `jamPrint` (squint2.js).
- Wren: warmer, cleaner skin and a hair puff 30 % smaller (`FAMILY.wren3`). Mom: the same skin, a slightly bigger head (`FAMILY.mom3`). The older looks are untouched.
- Mom stands on one leg with a hip out (`stance()` in squint-carry.js) and carries, points and hands over with her arms.

## Learned
- His arms are 12 cm long in the scene: anything he holds must be within 12 cm of a shoulder, so the mop is brought to him.
- `drawBehind()` (the room seen through his glass) was 60 % of the render time of a small frame. The draft now draws it small: 1.5 s a frame with 3 workers instead of 5-6 s.
- A character that snaps to a new place on a cut needs `blend: 0.001, turn: 0.001`, or the first frames still show the old pose.
- Real voices ran 3 s longer than the estimate. Because everything is timed on words, only two things had to be moved by hand: the cut to the camera under the table (0.5 s with nobody in the picture) and one long shot (split into Squint's close-up and Mom's silent stare).
- `npm run qa -- <ep> --pre` found what the eye missed in the draft: captions on Squint's face (he is so small that a standing Mom pushes him down into the caption band; a lower camera with a wider lens lifts him out of it) and two cuts between near-identical pictures.
- Run `npm run audio` after every `retime`, also when only a camera cut moved: the mix check fails on the old mix.
- **One-frame snaps.** The first full render had nine: Mom missing from the doorway for four frames, the mop and her hand switching one frame before a cut, Wren's hand jumping off the bowl, her head flipping sides when Squint ran behind her, and Squint teleporting 21 cm into her hands. Run `node tools/dev/snaps.mjs <ep>` on the draft, before the full render. Rules: whatever changes ON a cut uses the frame the cut lands on (`cut()` in `marks`); a prop taken from a moving puppet starts where the puppet is SEEN (about four frames behind its path); heads that follow a target round the back use `aim(..., { around: true })`.
- `render-frames --stale` samples every 8th frame, so a one-frame fix can be missed: delete those PNGs by hand.
- A one-frame white dot came from a broken pixel smeared by the depth blur (fixed in `look.js`).
