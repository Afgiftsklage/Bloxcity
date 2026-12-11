# Making of sp03 — Secret Puppy Ep 3 "baby stroller"

Built 11 Dec 2026 on branch claude/project-thread-3gvmi9 (from sp02's branch). Skills used: video-craft, blender-pro-look, afgiftsklage-reels, afgiftsklage-reel-preflight, bloxcity-episode-pipeline, bloxcity-sister-episode. Where Afgiftsklage rules clashed with Bloxcity/series rules (recap first, no spoken CTA), the Bloxcity rules won.

## Story
Recap (Ep 1 rc1-rc3) -> Dottie pushes Waffles down Main Street in Bean's old baby stroller, bonnet on. Grandpa coos ("very HAIRY"), the mailman hears a bark (re-hook ~50 %), Dottie makes Bean bark to cover it, Mom comes out of Pickle's shop and gives Dottie a gold star for "babysitting". Tease: Waffles leaps into a mud puddle, "tomorrow… it needs a BATH." + "Ep 4 tomorrow!".

## Engine
- One take from the end of the recap to the last frame: 17 camera moves, 0 cuts, 0 whips. The take starts close on the stroller canopy right where the recap's closet push ends, then pulls back (smoother recap join, Mads OKed improving it).
- New `townDay` lighting preset in web/src/locations.js (day HDRI, own sun aimed at the hero each frame, sky rim, transparent shop glass). `env()`/`put()` now also save/restore scene.environment, bg/env rotation and bloom.
- Code-built stroller parented to Dottie (wheels spin by walk distance, rocks on the bark), bonnet on Waffles, mail bag, puddle with splash drops. Waffles rides in stroller space and is reparented to the scene for the leap.
- Background townspeople (mum + kid, jogger, florist) keep moving with town-life idle/stroll/lookAt even out of frame.

## Lessons
- Anything you scale or hide after `s.prim` is undone by the rest map on reset(): re-register it (the `fix()` helper).
- Clipping planes are world-space: they don't follow a parented prop. Use a partial SphereGeometry for a canopy.
- Mom's door path: walk out past the open door panel, then turn, or she clips the door.

- framecheck caught a 62°/s handover at 0:37 (camera check WARN): slowed to 1.9 s and re-rendered only frames 1088-1160 (`--from --to --force`).
- Speech check: faster-whisper model download is blocked (huggingface.co not allowed); per-line pocketsphinx alignment against the script was used instead.

## Listen to
L15 "…Woof." (possible sigh before it), L16 "O-kay then." (two parts), L06 (gap after "Smile."), the bark/growl SFX, and the two new voices: George (grandpa) and Charlie (mailman).

## Numbers
69.7 s, 2092 frames. Mix check passed (worst margin 7.5 dB). Overlap check passed. ~520 ElevenLabs credits.
