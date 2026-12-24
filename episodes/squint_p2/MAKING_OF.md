# Inspector Squint, pilot 2: "When Mom Helps You Look for the Candy SHE Ate"
Voiced, retimed and rendered 24 Dec 2026 from the silent draft of 23 Dec (PR 37). Script and panel notes: `/mnt/project-files/squint/pilots/2-candy-mom-ate/`. Titles and captions: [publish.md](publish.md).

## State
12 lines, 57 words, 40.0 s, 25 shots (average 1.6 s). Final video: `/mnt/project-files/squint/pilot-2/squint-pilot2.mp4`. Booked in Cadence Wed 30 Dec 2026 16:00 Copenhagen: YouTube post_ddf1c9420850, Instagram post_0c270d7a6e79.
**Nobody has listened to it.** Voices were checked by length, loudness and word alignment only.

## Voices (eleven_v4, one take per line, 245 credits)
Same cast as pilot 1: Squint `gp2rSbqxEecjPRwvTPCw`, Wren `dmWfLQZJq7wNPv9WmtiM` (+3.5 semitones), Mom `roYauZ4bOLAKvVZTPLre`. Raw takes also in `/mnt/project-files/squint/pilot-2/voices_raw/`.
Listen to: L01 Wren's gasp before "Somebody ate ALL my candy!" (the first word lands at 0.5 s), L10 Mom's squeezed "Careful! Not so TIGHT!" (long pause inside the take), and whether Wren sounds like a child in L07, L09 and L12.

## Changes from the draft
- Ambience "bedroom" does not exist: `room`.
- Caption key `i'` breaks check-graphics: `i'll`.
- New cut `slurp` on "SOCKS!": a front close-up of Moss with the sock in his mouth (it also fixes a 4 s "nothing new" gap). Angles from Wren's side are blocked by Wren; this one is from the front right.
- `squeeze` now shows the bulging pocket with red wrappers while Wren hugs (the old one showed the back of Mom's head).
- `tip`: wider lens so Wren's hair is not cut off.

## Learned
- In this bedroom a full-quality frame takes about 5.5 s with 4 workers (pilot 1's kitchen: 3 s), so 40 s is about 2 h of frames.
- `render-frames --stale` compares PNGs byte for byte; after a one-shot camera edit it wanted to redraw 20 of 25 shots. Delete the PNGs of the changed shot and run `render-frames` without `--stale` instead; the qa frames flag is then accepted with its reason in qa-accept.json.
- A half-size draft took about 30 min and starts over after a kill.

QA: nothing failed (frames flag accepted, see qa-accept.json).
