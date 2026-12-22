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
`shot`: cu, mcu, ms, ws, both, ots. `pose`: point, hips, shrug, think, wave. `to`: walk there during the line.

## What it does NOT do (where the hour goes)
- **The story's props and physical gags.** Autostage makes people talk well in a room. The whoopee cushions, a flood, a stolen present: Claude adds those
  to shots.js after the first draft (then delete the word AUTOSTAGED in line 1 so nothing overwrites it). This is the creative part and where the rest of the hour goes.
- Other sets (town, kitchen, Squint's clay house) and other casts. It stops with a clear message for a speaker it has no rig for.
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
