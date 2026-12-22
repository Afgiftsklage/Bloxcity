# qseat — test of the one-command line (not for upload)

The seat-prank script (`episodes/seat`, Sister Stories #26) with its existing voice takes and Scribe timings, but NO shots.js: everything else made by
`npm run quick -- qseat` on 22 Dec 2026 (cloud, 4 cores, no new ElevenLabs credits). Compare with the hand-staged `seat` to see what autostage leaves to Claude.

| Run | What happened | Time |
|---|---|---|
| 1 | voices, words, music cue, autostage + 3 repair rounds (2 beats re-framed), draft, full render, qa | 23.1 min; qa stopped it: Mom's legs filled 47 % of Dottie's close-up at 20.8 s (the new WALL check) |
| 2 | the same command: repair loop re-framed that beat in one round, draft, re-render, qa | 25.9 min, **QA PASSED** |

Inside run 2: autostage + repair 20 s, draft 2.3 min, frames 18 min (1.05-1.1 s per frame), encode 4 min, qa 1 min. The re-render redrew all 17 shots,
because a camera change moves the eye line of the shots around it, so count a full render after every camera edit.
A real episode adds the voice calls (15 lines, about 3-5 min of connector calls) before this.

What autostage gave: readable faces 100 % of the time, a new picture every 1.65 s, close-ups 82 %, Mom walks in from the door on her first line, moods and
gestures from the tags, 3 effects, the Follow card. What it could not give: the whoopee cushions, the toots, the big blow-out, an insert. That is the story's
physical comedy and stays Claude's work in shots.js after the first draft (the seat episode's hand staging took a whole thread).
Files: /mnt/project-files/one-command-draft/qseat/.
