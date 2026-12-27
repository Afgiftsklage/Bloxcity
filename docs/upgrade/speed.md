# Render speed 2 (lane 4, 27 Dec 2026)

Code: `web/src/engine/speed.js` (switches, shader patches, scissor helpers), hooks in `web/src/main.js`, `web/src/squint2.js` (lens, mirror floor), `web/src/engine/fastpost.js` (shadow reuse), `tools/render-frames.mjs`.

## Who gets it
- **New episodes: on by default.** Every episode folder that existed on main or any origin branch on 27 Dec 2026 is listed in `OLD_EPISODES` and keeps the old path, so delivered and booked videos render exactly as before.
- Off for one episode: `export const speed = false;` in its `shots.js`. One part off: `export const speed = { shadows: false };`. An old episode can opt in with `export const speed = true;`.
- A/B without editing: page URL `&speed=0` / `&speed=1`, or `npm run frames -- <ep> --speed 0|1`. `&speed=lens,floor` turns on only the parts named.

## The parts
| Part | What it skips | Picture |
|---|---|---|
| `lens` | Squint's lens shows the room behind him from a second render of the whole scene. Only the patch the lens can read is drawn (scissor round the magnified lens disc + 48 px), nothing when the lens is out of view | same (max diff 2/255 at the patch edge) |
| `floor` | The kitchen's mirror floor: only the part of the mirrored room the visible floor reads is drawn | identical |
| `facing` | No shadow-map lookups for a light outside its spot cone or on a surface turned away from it (that light adds exactly 0 there). three's `?:` was evaluated on both sides by the software GPU | identical |
| `reuse` | The main render uses the shadow maps the mirror floor just drew (floor and prints cast none) | identical |
| `instances` | An instanced mesh whose last copies are zero-size (squint_p2: 400 of 420 wrappers until the burst) is drawn only up to its last visible copy, in the picture and in all 8 shadow-map views | identical |
| `shadows` | The soft-shadow filter takes every 3rd of its 26 taps first; when they agree on full shadow and the blocker search was unanimous, that is the answer | PSNR 52-113 dB per frame |
| `oneshadow` | **opt-in only** (`speed = { oneshadow: true }`): shadow maps drawn once per frame for all three renders | visible: Squint's own shadow appears in the room seen through his lens (33 dB on lens close-ups) |

## Measured (4-core box, software GL, other agents running; every run through `flock /tmp/render.lock`)
Quality bar, set before measuring and not changed: **every frame PSNR >= 45 dB and SSIM >= 0.995** against the old path (`tools/dev/frame-diff.py`).

| Test | Old s/frame | Speed 2 s/frame | Gain | Quality |
|---|---|---|---|---|
| squint_p3 kitchen, frames 900-935, 3 workers | 4.93 | 3.69 | 1.34x | |
| squint_p2 bedroom, frames 500-535, 3 workers | 5.23 | 3.98 | 1.31x | |
| squint_p3, middle frame of all 27 shots, 3 workers | 4.75 | 3.67 | 1.29x | min PSNR 52.1 dB, min SSIM 0.99904: PASS |
| squint_p2, middle frame of all 25 shots, 3 workers | 5.97 | 4.43 | 1.35x | min PSNR 60.1 dB, min SSIM 0.99965: PASS |
| one browser, frames 100/500/900 (`tools/dev/profile-parts.mjs`) | p3 13.6, p2 14.4 | p3 ~8.0, p2 ~8.0 | 1.7-1.8x | |

So a 40 s Short (1,200 frames) at 3 workers: about 1 h 35 min -> 1 h 15 min (kitchen), 1 h 45 min -> 1 h 20 min (bedroom). Lens close-ups and the p2 wrapper scenes gain the most.

**Where the rest of the time goes** (p3 frame 902, speed 2, one browser, 9.4 s): main render 7.6 s, of which the soft-shadow filter (16 search + 26 filter taps, 3 shadowed lights) is about 4.5 s (the same render with shadows off: 2.3 s); mirror floor 0.8 s; AO + focus + bloom + grade 1.1 s; shadow maps 0.3 s.
Tried and dropped: a min-max shadow-map pyramid to skip the filter where a block is surely lit or surely dark (bit-exact, but no gain: on a sloped floor the block always contains nearer texels); tap patterns from a table instead of sin/cos (slower in SwiftShader); look 2's normal 8 + 18 taps instead of the Squint sets' 16 + 26 (no extra gain and 44 dB: fails the bar). The next real step would be shadows worked out at half size into a screen mask with an edge-aware upscale (a bigger change, with its own quality test).

## Also changed
- **Frames no longer depend on the order a worker draws them** (speed 2 episodes): render-frames poses the frame before each frame first. Found in squint_p3: `boAct` reads `s.plate.position` before `things()` sets it for this frame, so frame 998 came out with Bo's arm in a different place depending on what that worker drew last (26 dB between two renders of the same frame). That episode keeps its old path; the one-line fix there would be calling `things()` before `boAct()` in `afterActing`.
- **`--stale` compares with a tolerance:** a probed shot counts as unchanged when no pixel channel is off by more than 2/255 (`--stale-tol N`, `--stale-tol 0` = the old byte-exact rule). Together with the point above, an edit to one shot no longer redraws shots whose pictures did not really change.
- Tools: `tools/dev/profile-parts.mjs` (time per part: lens, floor, shadow maps, each pass; `--eval` to try a change in the page), `tools/dev/ab-frames.mjs` (same frames with two settings, with wall time), `tools/dev/frame-diff.py` (PSNR / SSIM / max diff per frame, x8 difference pictures).
- `npm run frames -- <ep> --workers 4` is worth it when nothing else runs on the box: each browser uses one core (SwiftShader runs single-threaded here).

## Check a new part
```bash
flock /tmp/render.lock node tools/dev/ab-frames.mjs <ep> --frames mid --a "speed=0" --b "speed=1" --out /tmp/ab
python3 -I tools/dev/frame-diff.py /tmp/ab/a /tmp/ab/b --heat /tmp/ab/heat      # exit 1 if any frame is under 45 dB / 0.995
```
