# Studio VFX switches: motion blur, film finish, impact frame, hit-stop (22 Dec 2026)

Why: the 22 Dec study of the "studio-level" Roblox animations (project files `research/2026-12-22-roblox-vfx/`) ranked the cheapest gaps between their
picture and ours: no motion blur (fast moves stutter), no anime hit timing (impact frames, freeze-on-hit), and no film finish (grain, lens edge).
Code: `web/src/engine/vfx.js`. **Everything is OFF by default.** Nothing changes for an episode that doesn't ask.

## Switch on (episode `shots.js`)
```js
export const vfx = { blur: 8, film: true };          // blur: true = 8 sub-renders; shutter: 0.5 (share of a frame); film: true or { grain: 0.035, fringe: 0.0016 }
export const fx = [
  { at: 'w:busted:busted', do: 'impactframe' },          // 2 frames: inverted, then black ink on white. mode: 'invert' | 'ink' | 'both' (default)
  { at: 'w:busted:busted', do: 'hitstop' },              // freeze the pose 4 frames (dur 0.13) while the camera shakes (size = shake), then jump back to real time
];
```
- Use impact frame + hit-stop together, on the one or two biggest hits of a Short (a reveal, "BUSTED!"). check-graphics fails two impact frames (or an impact
  frame and a `flash`) within a second, for photosensitive viewers. The voice and sound never pause; only the picture holds.
- A/B without editing the episode: `node tools/render-frames.mjs <ep> --blur 8 --film` (or `--nohit`, `--blur 0 --film 0` to force off), or the page URL `&blur=8&film=1&nohit`.
- Working example: `episodes/vfxdemo` = dec18 ("blames the DOG", untouched) plus the switches and two hits.

## What each does
| Switch | Picture | Cost |
|---|---|---|
| `blur: N` | Each frame is the average of N renders spread over half a frame (a 180-degree film shutter). Characters, props and the camera are re-posed for each, so arms, dashes and whip pans smear. Never across a cut (the samples stay inside the shot and camera take). Frozen hit-stop frames are sharp. | About N/2 times the frame time at N = 8 on the cloud machine (measured below). AO, focus, bloom, grade and effects still run once. |
| Squint soft renderer | With `softRender` (engine/accum.js) on, `blur` adds no samples: the soft renderer's own N sub-renders are spread over the shutter instead. | None extra beyond the re-posing. |
| `film` | Fine per-frame grain, strongest in mid-tones; a light red/blue fringe toward the frame edges (weaker in 16:9). After the grade. | Nothing measurable. |
| `impactframe` | 1 inverted frame + 1 black-ink-on-white frame (anime impact frame). Sticker effects are not drawn on those 2 frames. | None. |
| `hitstop` | The pose holds for `dur` while a small fast camera shake decays. | None. |

## Measured (cloud machine, 4 cores, software GL, dec18, 1080x1920)
See the PR for the final numbers of the before/after run.

## Notes
- Motion blur costs most in long Shorts. For a draft, leave it off (`--draft` frames are half size, no AO/DOF; add `--blur 4` for a quick look).
- Sub-renders call the episode's pose code at fractional frames (`setFrame(f + 0.3)`). Episode code that rounds time to whole frames still works; it just blurs less.
- Town background life is not re-posed per sample (it keeps the frame's centre pose), so crowds don't blur. The phone screen (`beforeRender`) is drawn once.
