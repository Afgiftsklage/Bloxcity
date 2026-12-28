# Repo map

_Made by `node tools/docs-index.mjs` from the first line of each file; `npm test` warns when it is out of date. Start with [README.md](../README.md)._

## Rule books (repo root)

- [CHARACTERS.md](../CHARACTERS.md): CHARACTERS.md — the family and the recurring extras
- [GRAPHICS.md](../GRAPHICS.md): GRAPHICS.md — look & graphic-design notes
- [LIBRARY.md](../LIBRARY.md): Set & prop library
- [PUBLISHING.md](../PUBLISHING.md): PUBLISHING.md — titles, descriptions and tags (YouTube Shorts + Instagram Reels)
- [QUALITY.md](../QUALITY.md): QUALITY.md — Blocky Tales house style
- [README.md](../README.md): Blocky Tales — 3D story shorts pipeline
- [STORY.md](../STORY.md): STORY.md — how we write and judge a script (22 Dec 2026)

## Docs

- [branches.md](branches.md): Branch report (2026-12-28)
- [ci.md](ci.md): CI: the safety net (27 Dec 2026)
- [retention.md](retention.md): Shorts retention check
- [upgrade/acting.md](upgrade/acting.md): Acting layer (web/src/engine/acting.js)
- [upgrade/camera.md](upgrade/camera.md): Camera and editing: grammar v2, shot lint, taste book
- [upgrade/gags.md](upgrade/gags.md): Gag kit (27 Dec 2026)
- [upgrade/graphics.md](upgrade/graphics.md): Graphics: captions, overlays, end line, 3D effects
- [upgrade/look.md](upgrade/look.md): Look 2: the render look (lane `look`, December 2026)
- [upgrade/pipeline.md](upgrade/pipeline.md): Pipeline upgrade (December 2026)
- [upgrade/quick.md](upgrade/quick.md): One command: script to checked video (`npm run quick`)
- [upgrade/sound.md](upgrade/sound.md): Sound: how it works now
- [upgrade/speed.md](upgrade/speed.md): Render speed 2 (lane 4, 27 Dec 2026)
- [upgrade/squint-lookfix.md](upgrade/squint-lookfix.md): Squint look fix (22 Dec 2026, keep-going run 1)
- [upgrade/town.md](upgrade/town.md): Town: moods, surfaces and background life
- [upgrade/vfx.md](upgrade/vfx.md): Studio VFX switches: motion blur, film finish, impact frame, hit-stop (22 Dec 2026)

## Tools (`tools/`, run from the repo root)

- [align-words.py](../tools/align-words.py): Offline fallback for tools/transcribe.py: forced alignment of the known caption text with pocketsphinx (model ships inside the pip package,
- [autostage.mjs](../tools/autostage.mjs): Script -> a first shots.js, with no hand staging. The draft that the one-command line (tools/quick.mjs) renders when an episode has no shots.js yet.
- [branch-report.mjs](../tools/branch-report.mjs): Stale-branch report: every branch on GitHub with its last commit, how far it is ahead of / behind main, and its pull request.
- [check-files.mjs](../tools/check-files.mjs): Three file checks used by the qa gate: node tools/check-files.mjs <ep> timing / words / frames [--wide] / upload [--video file.mp4]
- [check-graphics.mjs](../tools/check-graphics.mjs): Graphics check: captions, badge, cards, end line and 3D effects of an episode, in a second and without rendering.
- [check-mix.mjs](../tools/check-mix.mjs): Tests the finished soundtrack from the files on disk and fails loudly (exit 1). What it tests and why:
- [check-picture.mjs](../tools/check-picture.mjs): Looks at every frame of the finished MP4 (small copies, about 20 s per minute of video):
- [check-scene.mjs](../tools/check-scene.mjs): What the camera really shows while someone talks, worked out from the 3D scene (no rendering, about a minute):
- [compare.mjs](../tools/compare.mjs): Labelled before/after. A and B are each an MP4, a folder of numbered frames (episodes/<ep>/frames) or one picture; any mix works.
- [docs-index.mjs](../tools/docs-index.mjs): Writes docs/INDEX.md: a map of the repo (rule books, docs, tools, episodes, research), each with its own first line.
- [draft.mjs](../tools/draft.mjs): A quick watchable version of the whole episode, to judge timing, blocking, camera and jokes before the full render: half size, every 2nd frame, no ambient occlu
- [estimate-voices.mjs](../tools/estimate-voices.mjs): Stage an episode before any voice exists: writes ESTIMATED voices.json and words.json from the captions in script.json, so retime, camera, mouths and captions a
- [family-compose.py](../tools/family-compose.py): Sheets of the Inspector Squint family from the stills of tools/family-stills.mjs:
- [family-jobs.mjs](../tools/family-jobs.mjs): What tools/family-stills.mjs shoots. `shared` runs once per page: the studio helper every sheet panel uses.
- [family-stills.mjs](../tools/family-stills.mjs): Stills of the Inspector Squint family (episodes/squint_family), one PNG per job:
- [fetch-assets.mjs](../tools/fetch-assets.mjs): Downloads CC0 PBR textures + HDRI from Poly Haven (1k). Run once: node tools/fetch-assets.mjs
- [framecheck.py](../tools/framecheck.py): Frame-to-frame check of a finished Short (or a folder of frames), plus a camera-calm number.
- [gagcheck.mjs](../tools/gagcheck.mjs): The gag kit's check (27 Dec 2026): did the scripted gags make it into the video, with no hand staging?
- [golden.mjs](../tools/golden.mjs): Golden frames: a few fixed frames of delivered episodes, rendered exactly like a full render and compared with references in test/golden/.
- [make.mjs](../tools/make.mjs): Script -> checked MP4 in one command. Runs the steps in the right order, skips what is already up to date, and carries on where it stopped after a crash.
- [montage.mjs](../tools/montage.mjs): Quick montage of rendered frames (or video stills) for review: node tools/montage.mjs out.jpg file1.png file2.png …
- [music-info.mjs](../tools/music-info.mjs): Profile of a music file, for picking cue points: loudness per second, tempo, beat grid, where the track really ends.
- [mux-audio.mjs](../tools/mux-audio.mjs): Puts the finished master (audio/mix.wav) into a rendered MP4 without touching the picture (video stream is copied, no re-render).
- [pc-check.ps1](../tools/pc-check.ps1): Read-only check before a Bloxcity render on the shared Windows PC ("madsifr"). It changes nothing and stops nothing.
- [pose-track.mjs](../tools/pose-track.mjs): Pose track: where the camera is, its full orientation (aim and roll), its lens, and every visible head, on every frame of delivered episodes,
- [preflight.mjs](../tools/preflight.mjs): Preflight a script BEFORE spending voice credits: estimated length per line, hook and long-line flags, re-hook position.
- [process-voices.mjs](../tools/process-voices.mjs): Raw ElevenLabs takes -> trimmed, pitched-up, normalized voice clips (+ lip-sync envelopes).
- [qa.config.mjs](../tools/qa.config.mjs): The checks `npm run qa -- <ep>` runs, in this order. To add one, append an entry; nothing else changes.
- [qa.mjs](../tools/qa.mjs): The gate between a finished video and the audience. Runs every check in tools/qa.config.mjs, prints one table and writes the review pictures.
- [quick.mjs](../tools/quick.mjs): Script -> finished, checked Short in one command (Mads 22 Dec 2026: "Yes do that": a one-command line from script to video in under an hour).
- [render-frames.mjs](../tools/render-frames.mjs): Renders caption-free PNG frames (1080x1920 @ 30 fps) from the Three.js scene with headless Chromium.
- [render-lib-clip.mjs](../tools/render-lib-clip.mjs): Renders an animated library view (a view with frame(stage, t)) to an MP4 through the episode pipeline.
- [render-lib.mjs](../tools/render-lib.mjs): Renders library thumbnails / smoke tests through the episode pipeline (web/lib.html).
- [render-video.mjs](../tools/render-video.mjs): Remotion assembly: frames + voice clips + ducked music/effects + word-by-word captions -> H.264 CRF 12 MP4.
- [research-titles.py](../tools/research-titles.py): Title research: scrape public YouTube search results (Shorts filter) -> titles + view counts.
- [retime.mjs](../tools/retime.mjs): Retime the shots to the real voice timings -> episodes/<ep>/timeline.json
- [shorts-retention.py](../tools/shorts-retention.py): Shorts retention check: where viewers of a published Short left, and which spoken line was on at that moment.
- [shotlint.mjs](../tools/shotlint.mjs): Shot lint for ANY episode (cut-driven, one-scene takes or camera grammar v2): measures the real camera against the real heads in the page,
- [squint-compose.py](../tools/squint-compose.py): Lays the panels from tools/squint-sheets.mjs out as sheets: python3 tools/squint-compose.py <panel dir> <deliver dir>
- [squint-cover-compose.py](../tools/squint-cover-compose.py): python3 tools/squint-cover-compose.py <stills> <out>: frame1.png at 1080x1920 and squint-mouth.png (rest, speaking, full eye swell) from tools/squint-cover-jobs
- [squint-cover-jobs.mjs](../tools/squint-cover-jobs.mjs): The first frame of pilot 1 and Squint's mouth, for tools/squint-wren2-stills.mjs
- [squint-lift-stills.mjs](../tools/squint-lift-stills.mjs): Pictures and numbers of the Inspector Squint lift test (episodes/squint_lift), FILM frame numbers (0-299):
- [squint-red-audit.py](../tools/squint-red-audit.py): Only the evidence is red: find every strongly red pixel in the given frames and list the blobs.
- [squint-sheets.mjs](../tools/squint-sheets.mjs): Character sheet panels for the Inspector Squint look test (plain background, same clay and lights as the shot).
- [squint-stills.mjs](../tools/squint-stills.mjs): Review stills of the Inspector Squint look test, as full-resolution PNG:
- [squint-wren2-compose.py](../tools/squint-wren2-compose.py): Sheets of the second Wren from the stills of tools/squint-wren2-stills.mjs (drawn at --ss 1.5): python3 tools/squint-wren2-compose.py <stills dir> <out dir>
- [squint-wren2-jobs.mjs](../tools/squint-wren2-jobs.mjs): What tools/squint-wren2-stills.mjs shoots for the second Wren (sheets are put together by tools/squint-wren2-compose.py)
- [squint-wren2-stills.mjs](../tools/squint-wren2-stills.mjs): Stills of the second Wren and the pilot 1 cover, all in the kitchen and light of episodes/squint_lift:
- [squint2-finish.py](../tools/squint2-finish.py): Finishing steps for the Inspector Squint v2 look test (PIL + numpy only).
- [squint2-sheets.mjs](../tools/squint2-sheets.mjs): Character sheet panels of Inspector Squint v2, and the v1 / v2 comparison (same clay light, plain background):
- [stills.mjs](../tools/stills.mjs): Full-resolution review stills of chosen frames (no captions): node tools/stills.mjs ep07 <out dir> 5,30,120
- [synth-audio-v1.mjs](../tools/synth-audio-v1.mjs): The sound chain as it was before the December 2026 upgrade. Used only by episodes with "sound": { "version": 1 } in script.json (see synth-audio.mjs).
- [synth-audio.mjs](../tools/synth-audio.mjs): The whole soundtrack of an episode, mixed and mastered: voices (tools/lib/voice-chain.mjs), music from cleared cues, effects and automatic
- [tastebook.py](../tools/tastebook.py): Taste book: the editing rhythm and camera of finished Shorts in one table, so a new cut can be compared with the best ones BEFORE it ships.
- [tighten-voices.py](../tools/tighten-voices.py): Narrated-run test (Dec 12 2026): close the pauses INSIDE each ElevenLabs take (no time-stretch).
- [transcribe.py](../tools/transcribe.py): Word-level timings for captions: whisper word timestamps aligned to the known script text.
- [words-from-scribe.py](../tools/words-from-scribe.py): Word timings from ElevenLabs Scribe (free; run on each generated take through the connector) -> episodes/<ep>/words.json.

### tools/lib/

- [ambience.mjs](../tools/lib/ambience.mjs): The sound of a place: a quiet bed that never stops (so a pause in the talking is a pause, not a dead speaker) and a small shared reverb.
- [browser.mjs](../tools/lib/browser.mjs): Shared by every tool that opens the renderer: the Vite server on a free port and the software-GL Chromium.
- [cast-framing.mjs](../tools/lib/cast-framing.mjs): Cast framing: the faults a cold viewer sees first, measured on the REAL outline of each face (any cast: the blocky sister family, Inspector Squint's lens
- [dsp.mjs](../tools/lib/dsp.mjs): Small audio DSP kit shared by synth-audio, process-voices, check-mix and mux-audio (48 kHz Float32, plain JS, no dependencies).
- [foley.mjs](../tools/lib/foley.mjs): Foley built from physical parts instead of single tones: contact noise + the ringing modes of the thing that is hit, many small grains for
- [media.mjs](../tools/lib/media.mjs): Small shared helpers for the review tools (compare, qa, make): ffmpeg/ffprobe calls, frame access, labels.
- [mix-signature.mjs](../tools/lib/mix-signature.mjs): Fingerprint of everything the mix was built from (timing, cues, voice files): check-mix and render-video use it to spot a master that no longer fits the timelin
- [scene-sound.mjs](../tools/lib/scene-sound.mjs): What the picture says about the sound: where each moment takes place, and which feet, turns and arm moves the character tracks contain.
- [signature.mjs](../tools/lib/signature.mjs): A short fingerprint of everything that decides what the frames look like: the shots, the timing, the lip-sync, the engine and the models.
- [squint-lift-check.js](../tools/lib/squint-lift-check.js): Runs inside the page (tools/squint-lift-stills.mjs <out> check): every number is measured on the finished poses, film frames 0-299.
- [squint-lift-lineup.js](../tools/lib/squint-lift-lineup.js): For tools/squint-lift-stills.mjs --js: both puppets at rest, side by side and front on, in the light of the lift test (lineup-v3.png)
- [voice-chain.mjs](../tools/lib/voice-chain.mjs): Voice chain for the final mix (synth-audio runs it on voices/*.wav, so every existing episode gets it without new takes or new timing).
- [wav.mjs](../tools/lib/wav.mjs): decode any audio file to mono Float32 @48k (optionally through an ffmpeg filter chain)

### tools/dev/

- [ab-frames.mjs](../tools/dev/ab-frames.mjs): Render the same frames with two page settings, for a speed / picture A/B (lane 4, Dec 2026).
- [frame-diff.py](../tools/dev/frame-diff.py): Picture difference between two folders of frames (same file names): PSNR and SSIM per frame, on 8-bit RGB / luma.
- [probe.mjs](../tools/dev/probe.mjs): 
- [profile-frame.mjs](../tools/dev/profile-frame.mjs): Where does the time of one frame go? node tools/dev/profile-frame.mjs dec18 60,400,900 [--query "nofast"]
- [profile-parts.mjs](../tools/dev/profile-parts.mjs): Finer split of one frame's time than profile-frame.mjs: posing, the extra scene renders an episode makes in beforeRender (Squint's lens
- [snaps.mjs](../tools/dev/snaps.mjs): Finds one-frame snaps: node tools/dev/snaps.mjs <ep> [from] [to] (about 20 s for 40 s of film, draws nothing)

## Tests and CI

- [ci.md](ci.md): what CI checks, how to run it, how to update the references
- [test/browser/pose.test.mjs](../test/browser/pose.test.mjs): Camera, aim, lens and every head on every frame of the delivered episodes match test/pose/ (tools/pose-track.mjs). Draws nothing, ~40 s.
- [test/browser/scene.test.mjs](../test/browser/scene.test.mjs): Every pre-render check of the qa gate (tools/qa.config.mjs: scene, framing, overlaps, shots, graphics, snaps), run on the delivered
- [test/cast-framing.test.mjs](../test/cast-framing.test.mjs): tools/lib/cast-framing.mjs (NECK / TINY / HIDDEN in the scene check) on made-up frames, right at each limit.
- [test/checks.test.mjs](../test/checks.test.mjs): The qa gate's file checks (mix, words, timing) keep giving the same verdicts on every episode in the repo,
- [test/coverage.test.mjs](../test/coverage.test.mjs): Which test guards each check of the qa gate. A check added to tools/qa.config.mjs without a test here is printed as a warning
- [test/data.test.mjs](../test/data.test.mjs): The data files every tool reads: they parse, and the delivered episodes have what the renderer and the gate need.
- [test/docs.test.mjs](../test/docs.test.mjs): docs/INDEX.md (the repo map) is up to date. Only a warning: a new tool from another thread must not turn main red.
- [test/dsp.test.mjs](../test/dsp.test.mjs): The audio maths the mix gate trusts (loudness, true peak, filters), checked against numbers worked out by hand.
- [test/edges.test.mjs](../test/edges.test.mjs): Every rule of the mix gate tested right at its limit: just past the limit must FAIL, just inside must not.
- [test/framecheck.test.mjs](../test/framecheck.test.mjs): tools/framecheck.py (the qa "motion" check) on small made-up videos: a clean moving picture has no events, and a one-frame pop,
- [test/helpers.mjs](../test/helpers.mjs): Shared by the tests in test/: run a tool the way the qa gate does, and make throwaway episodes.
- [test/media.test.mjs](../test/media.test.mjs): The checks that judge the finished MP4 and the frames folder (qa: upload, frames, picture), on small made-up files built for a copy of
- [test/qa-gate.test.mjs](../test/qa-gate.test.mjs): tools/qa.mjs (the gate): a failed check makes it NOT READY with exit 1, a flag accepted in qa-accept.json (with a reason) is let through,
- [test/syntax.test.mjs](../test/syntax.test.mjs): Every JavaScript and Python file in the pipeline at least parses (a half-merged PR or a stray bracket fails here in seconds, not in the middle of a 3-hour rende

## Episodes (`episodes/<id>/`)

| id | title | files |
|---|---|---|
| `acttest` | Acting demo: gestures, moods, walks (not for upload) |  |
| `camdemo` | When your sister blames the DOG |  |
| `cardtest` | When it's warm in bed but FREEZING on the floor |  |
| `dec02b` | When your sister tells Mom the story WAY worse | [publish.md](../episodes/dec02b/publish.md), [MAKING_OF.md](../episodes/dec02b/MAKING_OF.md) |
| `dec02c` | When your sister eats Mom's SECRET chocolate | [publish.md](../episodes/dec02c/publish.md), [MAKING_OF.md](../episodes/dec02c/MAKING_OF.md) |
| `dec03` | When your sister finds the advent calendar FIRST | [publish.md](../episodes/dec03/publish.md), [MAKING_OF.md](../episodes/dec03/MAKING_OF.md) |
| `dec08` | When your sister gives the CAT a haircut | [publish.md](../episodes/dec08/publish.md), [MAKING_OF.md](../episodes/dec08/MAKING_OF.md) |
| `dec11` | When your sister eats your LAST SLICE | [publish.md](../episodes/dec11/publish.md), [MAKING_OF.md](../episodes/dec11/MAKING_OF.md) |
| `dec12` | When your sister's PHONE snitches on her | [publish.md](../episodes/dec12/publish.md), [MAKING_OF.md](../episodes/dec12/MAKING_OF.md) |
| `dec14` | When your sister EXPOSES the crypto bro | [publish.md](../episodes/dec14/publish.md), [MAKING_OF.md](../episodes/dec14/MAKING_OF.md) |
| `dec18` | When your sister blames the DOG | [publish.md](../episodes/dec18/publish.md), [MAKING_OF.md](../episodes/dec18/MAKING_OF.md) |
| `dibs` | When your sister calls DIBS on EVERYTHING | [publish.md](../episodes/dibs/publish.md), [MAKING_OF.md](../episodes/dibs/MAKING_OF.md) |
| `dibs_b` | When your sister calls DIBS on EVERYTHING | [publish.md](../episodes/dibs_b/publish.md) |
| `ep01` | NEVER touch the cake at 3 AM |  |
| `ep02` | We found a wallet with $100 |  |
| `ep03` | I broke Mr. Pickle's window |  |
| `ep04` | When your sister pretends to be the Tooth Fairy | [publish.md](../episodes/ep04/publish.md) |
| `ep05` | NEVER play video games at 3 AM | [publish.md](../episodes/ep05/publish.md) |
| `ep06` | POV: You ate your sister's SECRET cookie | [publish.md](../episodes/ep06/publish.md) |
| `ep07` | When your sister finds the HIDDEN presents | [publish.md](../episodes/ep07/publish.md), [MAKING_OF.md](../episodes/ep07/MAKING_OF.md) |
| `ep08` | When your sister tells Santa EVERYTHING | [publish.md](../episodes/ep08/publish.md), [MAKING_OF.md](../episodes/ep08/MAKING_OF.md) |
| `ep09` | When your sister blames the broken ornament on you | [publish.md](../episodes/ep09/publish.md), [MAKING_OF.md](../episodes/ep09/MAKING_OF.md) |
| `gagseat1` | When your sister guards the LAST cookie |  |
| `gagseat2` | When your sister hides a WHOOPEE cushion |  |
| `hour` | One Extra Hour ⏰ | [publish.md](../episodes/hour/publish.md), [MAKING_OF.md](../episodes/hour/MAKING_OF.md) |
| `kg` | Kindness Grows 🐹 | [publish.md](../episodes/kg/publish.md), [MAKING_OF.md](../episodes/kg/MAKING_OF.md) |
| `mugfell` | "It fell. By ITSELF." 😳 | [MAKING_OF.md](../episodes/mugfell/MAKING_OF.md) |
| `onefry` | Mom's "Just ONE" Fry 🍟 | [MAKING_OF.md](../episodes/onefry/MAKING_OF.md) |
| `onescene` | One scene, no cuts: engine demo |  |
| `qseat` | When your sister steals your SEAT every single TIME | [MAKING_OF.md](../episodes/qseat/MAKING_OF.md) |
| `qsq_p2` | When Mom Helps You Look for the Candy SHE Ate |  |
| `qsq_p3` | When a Little Kid Won't Stop Asking WHY |  |
| `quiet` | Who can stay quiet the LONGEST? 🤫 | [MAKING_OF.md](../episodes/quiet/MAKING_OF.md) |
| `seat` | When your sister steals your SEAT every single TIME | [publish.md](../episodes/seat/publish.md), [MAKING_OF.md](../episodes/seat/MAKING_OF.md) |
| `sick1` | When your sister FAKES being sick 🤒 (part 1: The Bell) |  |
| `sick2` | When your sister FAKES being sick 🤒 (part 2: Cocoa Fever) |  |
| `sick3` | When your sister FAKES being sick 🤒 (part 3: No Arms) |  |
| `sick4` | When your sister FAKES being sick 🤒 (part 4: The Best Nurse) |  |
| `sick5` | When your sister FAKES being sick 🤒 (part 5: Healthy People) |  |
| `sp01` | When your sister hides a PUPPY in her closet | [publish.md](../episodes/sp01/publish.md), [MAKING_OF.md](../episodes/sp01/MAKING_OF.md) |
| `sp02` | When your sister blames the chewed shoes on me | [publish.md](../episodes/sp02/publish.md), [MAKING_OF.md](../episodes/sp02/MAKING_OF.md) |
| `sp03` | When your sister walks a puppy in a BABY stroller | [publish.md](../episodes/sp03/publish.md), [MAKING_OF.md](../episodes/sp03/MAKING_OF.md) |
| `sp04` | When your sister floods the house giving a puppy a bath | [publish.md](../episodes/sp04/publish.md), [MAKING_OF.md](../episodes/sp04/MAKING_OF.md) |
| `sqcat` | Why Do Cats Knock Things OFF Tables? 🐈 | [MAKING_OF.md](../episodes/sqcat/MAKING_OF.md) |
| `squint_blink` | Why Does Your Cat SQUINT at You? | [publish.md](../episodes/squint_blink/publish.md), [MAKING_OF.md](../episodes/squint_blink/MAKING_OF.md) |
| `squint_cover` |  |  |
| `squint_family` |  |  |
| `squint_lift` |  |  |
| `squint_look` |  |  |
| `squint_look2` |  |  |
| `squint_p1` | WHO Walked on Mom's CLEAN Floor? | [publish.md](../episodes/squint_p1/publish.md), [MAKING_OF.md](../episodes/squint_p1/MAKING_OF.md) |
| `squint_p2` | When Mom Helps You Look for the Candy SHE Ate | [publish.md](../episodes/squint_p2/publish.md), [MAKING_OF.md](../episodes/squint_p2/MAKING_OF.md) |
| `squint_p3` | When a Little Kid Won't Stop Asking WHY | [publish.md](../episodes/squint_p3/publish.md), [MAKING_OF.md](../episodes/squint_p3/MAKING_OF.md) |
| `three` | When Mom counts to THREE | [publish.md](../episodes/three/publish.md), [MAKING_OF.md](../episodes/three/MAKING_OF.md) |
| `vfxdemo` |  |  |

## Research (`research/`)

- [2026-11-shorts-titles.csv](../research/2026-11-shorts-titles.csv)
- [2026-12-01-benchmark-shorts.csv](../research/2026-12-01-benchmark-shorts.csv)
- [2026-12-01-studio-shorts.csv](../research/2026-12-01-studio-shorts.csv)
- [2026-12-03-reference-shorts.md](../research/2026-12-03-reference-shorts.md): Four multi-million Shorts Mads shared (watched 2026-12-03)
- [2026-12-17-george-alexander-nobody-watches.md](../research/2026-12-17-george-alexander-nobody-watches.md): "If nobody watches your videos, do this." (George Alexander)
- [2026-12-in-this-town-top60.csv](../research/2026-12-in-this-town-top60.csv)
- [2026-12-in-this-town.md](../research/2026-12-in-this-town.md): "In this town…" Shorts: what goes viral (research, 2 Dec 2026)
- [2026-12-overnight-findings.md](../research/2026-12-overnight-findings.md): Overnight research — 30 Nov → 1 Dec 2026
- [queries.txt](../research/queries.txt)
- `2026-12-22-storytelling/` (10 files): [01-sister-script-audit.md](../research/2026-12-22-storytelling/01-sister-script-audit.md), [02-long-format-audit.md](../research/2026-12-22-storytelling/02-long-format-audit.md), [03-premise-and-hook-research.md](../research/2026-12-22-storytelling/03-premise-and-hook-research.md), [03-title-attributes-output.md](../research/2026-12-22-storytelling/03-title-attributes-output.md), [04-character-comedy-dialogue.md](../research/2026-12-22-storytelling/04-character-comedy-dialogue.md), [05-endings-and-reactions.md](../research/2026-12-22-storytelling/05-endings-and-reactions.md), [06-scorecard-and-panel.md](../research/2026-12-22-storytelling/06-scorecard-and-panel.md)
- `2026-12-27-drop-atlas/` (8 files): [README.md](../research/2026-12-27-drop-atlas/README.md)
- `2026-12-27-script-bank/` (1 files): [README.md](../research/2026-12-27-script-bank/README.md)
- `2026-12-28-growth-playbook/` (5 files): [README.md](../research/2026-12-28-growth-playbook/README.md), [contradictions.md](../research/2026-12-28-growth-playbook/contradictions.md), [review-spotcheck.md](../research/2026-12-28-growth-playbook/review-spotcheck.md), [rules.md](../research/2026-12-28-growth-playbook/rules.md)
- `2026-12-28-longform/` (3 files): [script.md](../research/2026-12-28-longform/script.md)
- `council/` (1 files): [2026-12-10-relatable-premise.md](../research/council/2026-12-10-relatable-premise.md)
- `dec-calendar/` (3 files): [CALENDAR.md](../research/dec-calendar/CALENDAR.md)
- `overnight/` (5 files)
- `retention/` (1 files)
- `series/` (1 files): [secret-puppy-season-1.md](../research/series/secret-puppy-season-1.md)

## Other folders

- `web/`: the Three.js renderer (Vite); engine parts in `web/src/engine/`
- `remotion/`: frames + voices + captions -> MP4
- `blender/`: headless asset builds
- `music/`: shared cues and `library.json`
- `brand/`: channel name, logo, banner
