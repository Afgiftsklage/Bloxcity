# Inspector Squint, pilot 3: "When a Little Kid Won't Stop Asking WHY"
Voiced, retimed and rendered 27 Dec 2026 from the silent draft of 23 Dec (PR 36). Script and panel notes: `/mnt/project-files/squint/pilots/`. Titles and captions: [publish.md](publish.md).

## State
15 lines, 56 words, 40.2 s, 27 shots. Final video: `/mnt/project-files/squint/pilot-3/squint-pilot3.mp4`. Not booked: Mads watches it first (1 Jan or later; never right after pilot 1, Squint is the culprit in both).
**Nobody has listened to it.** Voices were checked by length, loudness, pitch and word alignment only.

## Voices (eleven_v4, one take per line, 242 credits)
Squint `gp2rSbqxEecjPRwvTPCw` as in pilots 1 and 2. **Bo is new:** ElevenLabs library voice "Valf - Young, Playful & Sarcastic" `loY1uopAz31XyhAEhNSa`, pitched up 2 semitones in `process-voices` (raw takes sit around 320 Hz; Wren after her +3.5 st is around 415 Hz). Raw takes also in `/mnt/project-files/squint/pilot-3/voices_raw/`.
Listen to: whether Bo sounds like a six-year-old in L03, L05 and L15; Squint's shout in L10 "Because I'M a DETECTIVE!"; the four short "WHY?" takes (L03, L07, L09, L14), which are under a second each.

## Changes from the draft
- `pop` beat 1.0 s -> 0.5 s, so the first word lands at about 0.5 s (was 1.07 s). Squint's head is hidden in the cake for those first frames.
- `scrub` camera pulled back: Bo's head was cut off at the frame edge.
- `flip` camera pulled back and left: Squint and Bo are now both in the picture when Bo takes the plate.
- L05 caption key `i'` removed (breaks check-graphics, as in pilot 2).

- Plate order (found by the engine thread, 27 Dec): `boAct` read the plate before `things()` moved it, so a frame depended on the frame the worker drew before. Now `things()` runs before and after `boAct`; frames 1010-1100 redrawn.
- After merging main's Squint-aware scene check: opening reframed (his face was cut off at the top while he says L01), his turn to face us moved to the first word of L10, the hole close-up pulled back. Those three shots redrawn.

## Weak spots to watch
- 22-25 s: two wide shots where Squint is small while he staggers and Bo climbs.
- 31 s: a close insert of the Squint-shaped hole; it reads as an orange shape for a moment before the next shot explains it.
- First 0.4 s: Squint's head is hidden behind the end of the cake, not visibly in a hole.

## Learned
- This kitchen with the cake and jam blobs renders at about 8-9 s a frame with 4 workers in the cloud (pilot 1's kitchen was about 3 s), so 40 s is close to 3 h of frames.
QA: QA PASSED: OK TO SHIP once the review pictures look right (27 Dec, after the plate fix and the three reframed shots; accepted flags with reasons in qa-accept.json).
