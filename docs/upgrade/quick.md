# One command: script to checked video (`npm run quick`)

Mads, 22 Dec 2026: "Yes do that" to "build a one-command draft that goes from script to finished video in under an hour" (research:
`/mnt/project-files/research/2026-12-22-roblox-animation-methods/00-summary.md`, gap 1: the fast channels get a finished Short in 1-1.5 h with a code-render kit).

```bash
npm run quick -- <ep> --draft      # script.json (+ voice takes) -> staging, camera, sound, draft MP4 + sheet. About 3 min for a 30 s Short
npm run quick -- <ep>              # ... then the full render and the qa gate. About 25-30 min for a 30 s Short on the 4-core cloud machine
npm run quick -- <ep> --deliver /mnt/project-files/<slot>     # also copy the MP4, draft and qa pictures there
```
Run it again after any edit: every step is skipped when its input did not change, and only changed frames are redrawn.

## What it does, in order
| Step | Tool | Notes |
|---|---|---|
| story gate | `preflight` | Only while voices are missing: a FAIL stops before any credit is spent (`--keep-going` overrides) |
| voices | ElevenLabs connector | No API access in the cloud (api.elevenlabs.io is not allowed and there is no key). `quick` writes `voice-jobs.json` and exits with code 10. Claude runs each job with `creative_generate_speech` (eleven_v4, 1 take, never retried), saves it to `voices_raw/<id>.mp3` and runs quick again |
| voice processing | `make --to voices` | Now makes up level a limiter took off a peaky take, so whispers no longer fail `LEVEL` in check-mix |
| word timings | `words-from-scribe.py` if `scribe.json` exists, else the offline `align-words.py` | Hand-check shouts and first words in the draft as before |
| music | | No `music` in script.json: the cleared library cue `mischief` (EP05 cue). Never a new paid cue |
| staging + camera | `autostage.mjs` | Only when there is no shots.js or its first line says AUTOSTAGED. A hand-made shots.js is never touched |
| repair loop | `retime` + `render-frames --lint` + `check-scene` + `autostage --fix` | Up to 4 rounds: every beat whose shot fails on most of its frames (head cut off, camera in furniture, a body as a foreground WALL, no readable face) gets the next framing from a fixed list. Choices are kept in `autostage.json`. Typically 2 rounds, 20 s each |
| draft | `make --draft` | Half size, every 2nd frame, sound, captions, yellow boxes for cards |
| render + gate | `make` | Frames, MP4, `qa`; must end `QA PASSED` |

## What autostage builds from a script
One continuous scene in the cozy room with the `edit()` camera grammar; acting.js adds eyes, blinks, listener reactions and lip-sync on top.
- One beat per line (`b:l03`, `w:l03:seat`), short pads, a longer pause after a question. The last line carries the on-screen "Follow for more!" card when `ending` is `follow-text`.
- Everybody on a floor mark, turned toward who they talk to but opened toward the viewer (`stage.cheat`, default 0.45; full profiles made every two-shot unreadable).
  The table, cake, blanket lump and toy blocks are hidden (they stood on the marks).
- A grown-up whose first line comes after line 2 (Mom) waits behind the door and walks in to arrive on her first line.
- Mood and one gesture per line from the tts tags (`[shouting]` furious + stomp, `[shocked]` shock + gasp, `[smug]`, `[nervous]`, `[giggles]` laugh, `[defensive]` shrug, `[sigh]` ...).
  "YOU" or "did it" in a caption points at the person addressed.
- Camera: frame 1 on the first speaker's face; a cut on every change of speaker (cu / mcu in turn); a two-shot or over-the-shoulder every 4th line;
  a lens punch on the stressed word of a shouted line; the walk-in as a medium shot. The grammar adds reaction cut-ins on long lines.
- Three or more 3D effects ('?' / '!' stickers, speed lines on a shout, an impact on the biggest one), so check-graphics passes.

Steer it from script.json instead of editing code, as long as you still want to regenerate:
```json
"stage": {
  "marks": { "bean": [0.4, -0.95], "mom": [-1.05, -1.3] },
  "enter": { "mom": "L09" },
  "keep": ["TableTop", "Cake"],
  "cheat": 0.45,
  "lines": { "L04": { "mood": "smug", "do": "laugh", "pose": "point", "to": [0.1, -1.2], "shot": "both", "look": "mom", "fx": "pop:!" } }
}
```
`after` (27 Dec): seconds of wordless action after the line (a silent loop or gag; the beat just runs longer).
`shot`: cu, mcu, ms, ws, both, ots. `pose`: point, hips, shrug, think, wave. `to`: walk there during the line.

## Inspector Squint scripts (27 Dec 2026)
A script whose `story.format` is `"squint"` (or with Squint in the cast) is staged the same way, with the Squint cast and rooms. Nothing else to set:
`"room": "kitchen"` or `"bedroom"` picks the set (pilot 1's kitchen, pilot 2's bedroom; anything else = kitchen). Runtime half: `web/src/squint-auto.js`.
- **Cast:** squint, wren (wren3), mom (mom3 rig, mom4 look), bo (pilot 3's stand-in: the third Wren model at a six-year-old's size). Pets **moss** and **pebble** stand on a mark and turn to whoever talks (no walk);
  a pet's line is framed as an object. Moss comes from the bedroom props file, so he works in the kitchen too.
- **Look:** the clay rooms with the dusk light (`dressKitchen` / `dressBedroom`, `kitchenLight` / `bedroomLight` aimed at the middle of the group), the family's clay looks,
  Squint's pointing finger. Render speed 2 and the film finish are on (new episode), captions v2, the "Follow for more!" end card over the last line (`ending: follow-text`).
- **Squint stands on the furniture** (the duvet, the table top) with the family in front of it, so his lens is at a kid's face height: big in every two-shot and never
  under the captions. On the floor (`"stage": { "perch": false }`) he was at 75 % of the picture's height in every wider shot and check-scene failed CAPTION 14 times.
- **His lens is flat,** so he never gets a head `look` (it tipped up to Mom and went edge-on) and he is opened further to the camera (cheat 0.72); his pupil follows
  whoever he talks to. Face: pilot 2's presets picked from the line's mood (talking) or the other line's mood (listening); lips from the voice. The family's faces and lips are acting.js (`gaze: 1`).
- **Camera:** the `edit()` grammar with the room's walls and furniture as `bounds` / `avoid`, the real face width of each character (`w`; the grammar's default 0.27 m head
  made Mom tiny), no Squint + Mom two-shot (one of them would be tiny: an over-the-shoulder instead), and `maxHold: 1.6` = a new picture every ~1.4 s.
- **Gestures (from the script):** Squint points on an accusing line ("him", "her", "monster" ... with "!"); `stage.lines.L03.pose: "point"` forces one.
  The tag gestures (gasp, stomp, laugh ...) are OFF in Squint scripts: the clay family's gasp moved the hands 30 cm in one frame (snaps check). Held props and inserts:
  ```json
  "stage": { "lines": { "L09": { "hold": "Wrapper", "insert": true } } }
  ```
  `hold`: a mesh name from the room's files (pilot 2's `Wrapper`, `JarGlass2` ...) or anything else = a red clay evidence card; both hands bring it up to the chest for the line.
  `insert: true` cuts to it big on the stressed word (`insert: [x, y, z]` = any point, `insertW` its width).
- **Still hand work:** the evidence gags (prints, wrapper bursts, jam, the view through his lens), Squint being carried, Bo's own voice. Delete AUTOSTAGED in line 1 of shots.js and add them in `setup` / `afterActing`.
- **Before voices:** `npm run quick -- <ep> --estimate` stages on ESTIMATED line lengths (tools/estimate-voices.mjs), writes voice-jobs.json and stops after a silent draft.

Measured: see `/mnt/project-files/council/2026-12-27-leftover-usage/wave2-quick-squint.md` (pilot 2's real takes in `episodes/qsq_p2`, pilot 3's script on estimates in `episodes/qsq_p3`).

Also new for every episode: the one-frame snaps check (`tools/dev/snaps.mjs`) runs after `make --draft`, inside `npm run quick` and in `npm run qa` (check `snaps`, warn level),
and the overlap lint no longer counts the clay family's own collar/tee/towel or Squint's sleeve tubes as "inside the head". `quick` waits for `/tmp/render.lock` (flock) before
the draft and the full render (`--lock <file>`, `--lock none`). The offline aligner needs `pip install pocketsphinx` (in setup.sh; a fresh cloud box may not have it).

## What it does NOT do (where the hour goes)
- **The story's props and physical gags.** Autostage makes people talk well in a room. The whoopee cushions, a flood, a stolen present: Claude adds those
  to shots.js after the first draft (then delete the word AUTOSTAGED in line 1 so nothing overwrites it). This is the creative part and where the rest of the hour goes.
- Other sets (town) and other casts. It stops with a clear message for a speaker it has no rig for. (Squint's kitchen and bedroom: see above.)
  Pilot 2 on real takes (`episodes/qsq_p2`, 26 s): takes to QA PASSED in 71 min wall clock, of which ~40 min was the full render (2.65 s per frame at render speed 2 + film finish, 3 workers) and part was waiting on the render lock.
- Inserts (the object the story is about, big). retime warns "no insert"; add a `prop()` shot by hand.
- It does not judge. The draft and the qa pictures still need eyes, and the voices still need ears.

## Measured (22 Dec 2026, cloud, 4 cores) on the seat-prank script with its existing voices (28 s as autostaged)
| | time |
|---|---|
| autostage + 2-3 repair rounds | 20 s |
| draft (422 half-size frames) | 2.3-2.6 min |
| full frames (844) | 15-18 min (1.05-1.1 s per frame) |
| encode + qa | 5 min |
| **total, voice takes to QA PASSED** | **23-26 min** |

Voices through the connector add about 3-5 min of Claude's calls for 15 lines. A camera change redraws every shot (the eye line of the shots around it moves too).
Details: `episodes/qseat/MAKING_OF.md`; files in `/mnt/project-files/one-command-draft/qseat/`.

## New check: WALL (check-scene)
A body closer than 1 m to the lens that is not the shot's subject and fills a quarter of the picture or more for 0.5 s is a FAIL. Found on the first autostaged draft
(Mom's legs in front of Dottie's close-up). No false hits on seat, dec18 or camdemo.
