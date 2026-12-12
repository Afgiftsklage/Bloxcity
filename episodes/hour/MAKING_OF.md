# Making of "One Extra Hour ⏰" (hour)

Narrated-run test 2 of 3 (Mads, 12 Dec: "3 videos with the narrated run, fastened speech and longer"). Branch `claude/project-thread-row85x` (from sp03). Files: `/mnt/project-files/dec-hour-one-extra-hour/`.

## Why this topic
From the findings: a precise town rule stated with its consequence in line 1, a loved one with a wish, the win coming from the exact wording of the rule ("per FAMILY, spent TOGETHER": it doesn't say per house), three planted clues re-read at the twist (two rods, the circled date, the penny jar), a re-hook at ~50 % ("After that, Grandpa got WEIRD"), and a last line that repeats line 1. Wholesome rather than a monster, as a contrast to the other two tests.

## Voices (ElevenLabs eleven_v4, `[fast-paced]`)
- Kid narrator: Liam TX3LPaxmHKxFdv7VOQHJ, pitch +3.5. Grandpa: George JBFqnCBsd6RMkjVDRZzb, +0.5. Grandma (new): "Grandma Muffins Oxley" vFLqXa8bgbofGarf6fZh, 0.
- About 4.1 words/s. No time-stretching. Pauses are cut by the new opt-in `script.tighten` in tools/process-voices.mjs (min 0.12 s, keep 0.09 s); it removes silence only. L26 (the rule) is read slowly on purpose.
- Music: one new ElevenLabs cue (eleven_music_v2, 150 s, 450 credits), cued in sections (play / pondday / night / hush / tender). Copy in /mnt/project-files/music/hour_clocktower_150s.mp3.

## Listen to these before posting
- L34, Grandma's only line ("Did somebody save me a ROD?"), because it's a new voice.
- L18 and L41, Grandpa's "Rules are rules, kiddo", with a sigh and a chuckle.
- L26, the slow rule read.
- L05 and L32, the most tightened lines (check that no word is clipped).

## Staging
- One-scene engine. 14 takes, 13 cuts, all at place changes. Camera check OK (0 FAIL). Some pans run at 61-63°/s, just over the 60°/s warning.
- New code-built sets: the clock tower inside (gears, crank, glowing clock face, the family wheel with 8 name plates, the plaque, a night version) and the living room clues (1976 photo, June calendar with the circled 12, two rods by the door, penny jar).
- Gotcha: when the main set is the living room, the camera far plane is 40 m, so wide town shots lost the whole town past 40 m. base() now sets far = 260 in town places (any multi-set episode whose main set is a room needs this).

## Numbers
153.1 s (4,594 frames), 3 s over the 110-150 s target. Mix check passed (worst margin 7.5 dB). Rendered in the cloud (Mads, 12 Dec: never on his PC).
