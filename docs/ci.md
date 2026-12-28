# CI: the safety net (27 Dec 2026)

Every pull request and every push to `main` runs `.github/workflows/ci.yml` on GitHub's free runners (no secrets). Two jobs:

| job | what it runs | time | stops |
|---|---|---|---|
| `npm test` | `test/*.test.mjs` | ~3 min | a file that does not parse; broken JSON; a delivered episode whose timeline, script and voices disagree; wrong audio maths (LUFS, true peak, filters, limiter); a check tool (mix, words, timing) that judges any episode differently than before; a check that no longer catches a broken file; a mix rule that moved its limit (each tested just past and just inside: DEAD, START, LOUD, PEAK, LEVEL, WORD); the frame-glitch checker missing a one-frame pop, a doubled frame or a stuck picture; the MP4 checks (upload: size, fps, colour format, frame count, sound drift, stereo, bitrate, fast start; frames folder; picture) each on a made-up file just past its limit; the scene check's framing rules (cut-off head, tiny face, hidden face) at their limits; the gate's accept file |
| golden frames + browser checks | `node tools/golden.mjs`, `npm run test:browser` | ~10 min | a look change that alters a delivered episode's picture (seat, three, squint_p1), down to a 1 % colour-grade shift; any camera position, aim, roll, lens or head position change on any frame of those episodes (`tools/pose-track.mjs`); any of the gate's pre-render checks (scene, framing, overlaps, shots, graphics, snaps) giving those episodes another status or other flags |

The golden job uploads its renders (and `DIFF_*.png` pictures: reference | new | difference x4, failing tiles outlined red) as the `golden-frames` artifact of the run.

## Run it yourself
```bash
npm test                    # ~1 min on 4 cores
npm run test:browser        # scene / shot / graphics checks (FULL=1 adds the 13-minute squint_p1 scene check)
npm run golden              # golden frames; waits for /tmp/render.lock, so it never runs beside a real render
```

## When a change is meant
A test that fails because the change is deliberate is updated in the same PR, with the reason in the PR text:
- which test guards which qa check: `test/coverage.test.mjs`
- check verdicts: `UPDATE_BASELINE=1 npm test` (rewrites `test/check-baseline.json`), `UPDATE_BASELINE=1 npm run test:browser` (`test/browser/baseline.json`)
- camera and blocking: `node tools/pose-track.mjs --update` rewrites `test/pose/*.json`.
- golden frames: one reference set per Chromium build, in `test/golden/<chromium version>/` (one build renders bit for bit the same; two builds differ by a hair). `node tools/golden.mjs --update` rewrites the set of the Chromium on your machine. For GitHub's runner: start the CI workflow by hand on your branch with `update_golden` ticked (Actions > CI > Run workflow, or `gh api -X POST repos/Afgiftsklage/Bloxcity/actions/workflows/ci.yml/dispatches -f ref=<branch> -F inputs[update_golden]=true`); it pushes the new set to the branch `ci/golden-refs`, which you merge into your branch. A build with no set of its own is compared with the nearest set using loose limits, and says so.
- the golden frames and limits are in `test/golden/frames.json`. A frame fails when the whole picture drops under the PSNR/SSIM limits or any one of its 6 x 8 tiles does (a change in one corner is not averaged away).

## Other tools
- `node tools/branch-report.mjs > docs/branches.md`: every branch with how far it is ahead of / behind main and its PR. Report only; it deletes nothing.
- `node tools/docs-index.mjs`: rewrites the repo map `docs/INDEX.md` (npm test warns when it is stale).

## Not covered
- Known gap in `tools/framecheck.py` (found 27 Dec, not changed): a single black frame inside a bright shot is counted as two cuts, not flagged BLACK. `check-picture` still looks for black frames in the MP4.
- Full renders and the MP4 checks (picture, motion, upload): too heavy for free runners; `npm run qa` still gates every video.
- Episodes other than the three delivered ones get the file checks (mix, words, timing) only.
- CI does not block a merge by itself: GitHub only blocks when the repo's branch protection requires these checks.
