# DEC06B: how it was made

"In This Town, You Swap Bodies With Whoever You Hug": genre test 3 of 5 (owner, 3 Dec 2026). About 101 s, 25 lines, 62 shots, town set by day, 20 townspeople.
Follows the lessons from the four reference Shorts (research/2026-12-03-reference-shorts.md): the premise is spoken and shown in the first 3 s, no title card, a list of everyday gags first
(the hug counter, the wedding, the mayor's dog, Poppy and grandma), a side rule planted early (Gary the goat hugs everyone), an underdog whose weakness wins (Max runs from Brick every day,
so he outruns him into the pen), a villain beaten by his own rule, and the last shot is frame 1 again ("Because..." runs into "In this town, if you hug someone...").

## Owner rules used here (3 Dec)
- Outside narrator: nobody on screen describes what happens. Five short in-character lines are kept for gags only (L07, L08, L14, L18, L20, L21).
- Voices and music from ElevenLabs, never the owner's voice. Final render on the owner's Windows PC.

## Voices (ElevenLabs, eleven_v4, one take each, about 1,960 credits)
| Role | Voice | Pitch |
|---|---|---|
| Narrator (new) | Ben Chamsou `Exv6tD1bSqqEOJlb8Ez7` | 0 |
| Max | Liam `TX3LPaxmHKxFdv7VOQHJ` | +3.5 |
| Poppy (speaks from grandma's body) | Jessica `cgSgspJ2msm6clMCkdW9` | +3 |
| Grandma (speaks from Poppy's body) | `vFLqXa8bgbofGarf6fZh` | +1 |
| Brick (new; speaks from the officer's body, then from the goat) | Tate / Michael Dalton `QZ1okeFI43NQd6lXAzQ5` | +1.5 |

Voices follow the soul, lips follow the body: `as` in script.json names the rig whose mouth moves (L21 `as: goat` drives Gary's jaw through `c.level('goat')`).
Word timings come from the ElevenLabs output (scribe.json -> `python3 tools/words-from-scribe.py dec06b`), not from pocketsphinx.

Music: one new ElevenLabs cue (900 credits), `audio/music_src.mp3`, 100 s, about 120 bpm, four sections: sneak 0 s, villain 30 s, chase 55 s, happy 80 s. The last cue uses `endAt: 97.3`
so the track's own ending lands on the last frame. Copy: /mnt/project-files/dec06-swap-bodies/music_swap_caper_100s.mp3.

## Listen before posting (nobody can listen inside a session)
- The music: the prompt asked for no vocals, but the generator showed "Instrumental: Off". Check there is no singing.
- L07 "No more SCHOOL!" (a cheer first), L14 (an evil laugh, then "I'm the LAW now!"), L18 (Max shouts), L20 "No no no no NO!", L21 (a scream, then "I'm a GOAT!").
- The narrator is a new voice: check the tone on L01 to L05.
- L03 ends on "who is WHO": check that it is not spelled out as letters.

## New library assets (blender/library/swap_props.py)
- `lib/char_goat.glb`: Gary. Pivots: GoatHip (rears up), GoatLegFL/FR (swing, spread for a hug), GoatLegBL/BR, GoatNeck, GoatHead, GoatJaw, GoatEarL/R, GoatTail. Driven by `goat()` in shots.js.
- `lib/prop_swap_pack.glb`: GoatPen (+ sign label), NoticeBoard (+ label), JailCage (+ label), Lectern, WeddingArch, Veil, Bouquet, TopHat, Ticket.
- New synthesized effects in tools/synth-audio.mjs: `bleat`, `bark`.

## What went wrong, and the fix
- The park has trees and a bench between the plaza and the pen: a camera from the south-west sees only leaves, and one from straight south sees the bench. The pen is shot from the south-east (43.6, 11.7).
- Cameras south of Main Street near the centre end up inside houses (grey frames): keep z below about 3.6 there.
- The swap flash blew the frame out at point-light intensity 120; 34 with a fast decay reads as a flash.
- A crowd running at the camera must stop short of it, or one of them fills the frame (a red frame in the "nobody hugs back" shot).
- Full-size frames take about 3.7 s each in the cloud (about 3 h for this video), which is why the final render runs on the owner's PC.
