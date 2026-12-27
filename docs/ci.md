# CI: the safety net (27 Dec 2026)

Every pull request and every push to `main` runs `.github/workflows/ci.yml` on GitHub's free runners (no secrets). Two jobs:

| job | what it runs | time | stops |
|---|---|---|---|
| `npm test` | `test/*.test.mjs` | ~3 min | a file that does not parse; broken JSON; a delivered episode whose timeline, script and voices disagree; wrong audio maths (LUFS, true peak, filters, limiter); a check tool (mix, words, timing) that judges any episode differently than before; a check that no longer catches a broken file |
| golden frames + scene checks | `node tools/golden.mjs`, `npm run test:browser` | ~15 min | an engine, look or camera change that alters a delivered episode (seat, three, squint_p1); scene, shot-lint or graphics checks changing their verdict on those episodes |

The golden job uploads its renders (and `DIFF_*.png` pictures: reference | new | difference x4, failing tiles outlined red) as the `golden-frames` artifact of the run.

## Run it yourself
```bash
npm test                    # ~1 min on 4 cores
npm run test:browser        # scene / shot / graphics checks (FULL=1 adds the 13-minute squint_p1 scene check)
npm run golden              # golden frames; waits for /tmp/render.lock, so it never runs beside a real render
```

## When a change is meant
A test that fails because the change is deliberate is updated in the same PR, with the reason in the PR text:
- check verdicts: `UPDATE_BASELINE=1 npm test` (rewrites `test/check-baseline.json`), `UPDATE_BASELINE=1 npm run test:browser` (`test/browser/baseline.json`)
- golden frames: `node tools/golden.mjs --update` rewrites `test/golden/*.png`. Make the references from the CI renders when the local Chromium differs: download the `golden-frames` artifact of a run on the new code and copy its PNGs into `test/golden/`.
- the golden frames and limits are in `test/golden/frames.json`. A frame fails when the whole picture drops under the PSNR/SSIM limits or any one of its 6 x 8 tiles does (a change in one corner is not averaged away).

## Other tools
- `node tools/branch-report.mjs > docs/branches.md`: every branch with how far it is ahead of / behind main and its PR. Report only; it deletes nothing.
- `node tools/docs-index.mjs`: rewrites the repo map `docs/INDEX.md` (npm test warns when it is stale).

## Not covered
- Full renders and the MP4 checks (picture, motion, upload): too heavy for free runners; `npm run qa` still gates every video.
- Episodes other than the three delivered ones get the file checks (mix, words, timing) only.
- CI does not block a merge by itself: GitHub only blocks when the repo's branch protection requires these checks.
