# Pipeline upgrade (December 2026)

## The new order of work
```bash
npm run preflight -- <ep>          # before voices (unchanged)
#   ElevenLabs takes -> voices_raw/;  npm run voices;  npm run words (offline timings), then hand-check words.json
npm run make -- <ep> --draft       # timing, sound, mix check, checks before the render, then a watchable half-size video: out/<ep>_draft.mp4 + draft_sheet.jpg
#   fix shots, run it again (only changed code is redrawn); repeat until the draft is good
npm run make -- <ep>               # full frames, MP4, qa. Run the same command again after a crash or an edit
npm run compare -- old.mp4 new.mp4 out.mp4 --labels "before,after"
```
`make` skips steps whose input did not change, stops at the first failure, prints an ETA, refuses a second run of the same episode, and never makes voices or word
timings itself. `--to audio`, `--force video`, `--workers 3`, `--wide`, `--dry`, `--keep-going` (render although a check before it failed; the final qa still fails).

## The gate: `npm run qa -- <ep>`
Exit code 0 is needed before an MP4 is delivered. It writes `episodes/<ep>/qa/`: `review.jpg` (the video as phone-size pictures), `first.jpg` (frame 1), `flags.jpg` (each flagged moment), logs.
`--pre` runs only what needs no render. FAIL blocks; WARN means look at the picture. A FAIL that was looked at and is fine goes into `episodes/<ep>/qa-accept.json` **with a reason**:
`{ "scene": [{ "match": "FIRST", "why": "her hands hide the sweets, that is the joke" }] }`

| Check | Stops |
|---|---|
| timing, words | an outdated timeline.json; captions that miss a word or run past the voice |
| mix | check-mix |
| scene | FAIL: the first line spoken by someone we never see, an unreadable first frame, 0.8 s or more of only backs of heads during a line, a caption over more than a third of a face. WARN: lighter versions |
| framing, overlaps | the lint at 5 points per shot; hands or props inside a body for 0.4 s or more |
| frames | missing, half-written or outdated frames |
| upload | size, codec, length, sound format, fast start, 300 MB and 25 Mb/s limits |
| picture | black fragments, wrong frames (each MP4 frame against its PNG), a black or empty frame 1 |
| motion | framecheck: FAIL on black, frozen or stuck frames, WARN on pops |
| shots, graphics | the camera and graphics lanes' tools, used as soon as `tools/shotlint.mjs` and `tools/check-graphics.mjs` exist |

**Add a check:** append `{ name, what, cmd: c => ['node', 'tools/my-check.mjs', c.ep] }` to `tools/qa.config.mjs`. Exit code 0 = pass. Lines that start with `FAIL ` or `WARN ` are listed, and a time
like `12.4 s` in the line puts that frame on the flag sheet. Other output formats: give a `read(text, code, c)`. Fields are explained at the top of that file.

## Rendering
- `web/src/engine/fastpost.js` removes work that never reached the picture: shadows drawn 3 times per frame, 4x MSAA on full-screen passes, lamps at intensity 0, full matrix products in the AO. Pixels are identical (`?nofast` = off).
- Every worker used its own random noise for the ambient occlusion, so two renders of one frame never matched. The noise is fixed now, so a frame is reproducible to the bit. Use a seeded random in new effects, never `Math.random` per frame.
- `frames/stamps.json` holds a fingerprint of shots, timing, engine and models per frame. `npm run frames -- <ep> --stale` probes old frames and redraws only shots that changed. Without the flag old frames are kept, with a note.
- Frames are written whole or not at all; a crashed browser is replaced and the frame retried. Each process has its own Vite cache and free ports, so episodes can render side by side.
- `render-video` refuses missing frames, renders to `.tmp.mp4`, checks the frame count, then moves it into place (the old MP4 is kept).
- `node tools/dev/profile-frame.mjs <ep> 60,400` shows where a frame's time goes (`tools/dev/profile-parts.mjs` splits it further).
- Render speed 2 (`engine/speed.js`, on for episodes made after 27 Dec 2026, `export const speed = false` = off): see [speed.md](speed.md).

## Encoding
Half-second closed GOP, 2 B-frames, full BT.709 tags, at most 22 Mb/s and about 270 MB. Quality stays CRF 12.
YouTube asks for H.264 High, 2 B-frames, a closed GOP of half the frame rate, 8 Mb/s for 1080p30, moov at the front (https://support.google.com/youtube/answer/1722171).
Instagram Reels: closed GOP, 4:2:0, 25 Mb/s and 300 MB at most, moov at the front (https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media).
Both were read through search results on 22 Dec 2026 (the pages themselves are blocked in the cloud session).

## Draft text for QUALITY.md "Episode workflow", steps 3 to 8
> 3. **Draft** → `npm run make -- <ep> --draft`. Watch the draft MP4 and its sheet. Fix every FAIL and every shot without a clear face. Repeat until the draft works on its own.
> 4. **Render** → `npm run make -- <ep>` (frames, video, qa). After a crash or an edit, run the same command.
> 5. **Gate** → it must end with `QA PASSED`. Open `qa/review.jpg`, `qa/first.jpg` and `qa/flags.jpg` and look at them. A FAIL you accept needs a reason in `qa-accept.json`.
> 6. **Deliver** the MP4 only after 5. Put the last line of the qa output in MAKING_OF.md.

## Draft changes for the skill `bloxcity-episode-pipeline`
- Section 3: steps 1, 3 and 5 become `npm run make -- <ep> --to audio`. Step 2 is `npm run words`; never run `npm run captions` on a hand-fixed words.json (it overwrites it, and its model cannot download in the cloud).
- Section 4: replace steps 1 to 4 and 6 by the draft loop, `make`, and "must end with QA PASSED".
- Section 4, step 4: remove the PC render instructions. Renders run in the cloud or on a Mac (Mads, 12 Dec).
- Section 6: attach `qa/review.jpg` next to the MP4.
