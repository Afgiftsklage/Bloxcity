# Making of: almost (Sister Stories #29, 28 Dec 2026)

Premise from the 28 Dec trend research ("Ahh almost almost", /mnt/project-files/research/trends/2026-12-28-trends.md): Dottie carries Mom's whole cookie jar right behind Mom's back; Bean whispers "almost… almost…"; Mom was taking cookies the whole time and says the last "ALMOST." herself.

## Script
- 10 lines, 40 words, about 33 s. Cold reader scorecard 9/14 before fixes (gut 7/10); fixes: line 1 became Bean's protest "Dottie! Not Mom's WHOLE jar!", "SEVEN times" became "LAST time", the video ends on Mom's verdict plus Bean silently taking a cookie (an extra Bean "almost" line was cut), Mom only tilts her head at the lamp freeze, the jar is plastic.
- Preflight OK (40 words is under the 50-75 budget, on purpose for a gag Short).

## Voices (eleven_v4, one take each, 255 credits)
Bean Liam, Dottie Jessica, Mom Sarah (same as every sister Short). L03 raw take kept as voices_raw/L03.take.mp3; 0.55 s of silence cut after the opening sigh.

Listen to before posting:
- L03 Bean "Ahh… almost… ALMOST." (the trend groan; whispered, could sound flat)
- L06 Bean "Almost… ALMOST…" (slow grinning whisper)
- L08 Mom "ALMOST." (one word, the punchline; must sound calm, not cross)
- L09 Dottie "Mommy! I was bringing it TO you!" (asked for sweet and too fast)

## Staging lessons
- Autostage `stage.lines.Lxx.to` walks the line's speaker, not the prop owner, so shots.js was written by hand.
- `until` is not a gag field; a hold with no `dur` lasts forever and a later hold of the same prop never takes over. Give holds a `dur`.
- A second hold of a prop that was placed on a head kept the jar inside the head; a `place` at `{on: who, hand: 'R', up}` follows the hand and works.
- Gag `insert: true` produced floor shots here; set false.
- Track keys without `pose` drop back to the default arms: repeat the pose on every key.
- Walk `leave` must come before the arrival time or the walk starts late (Dottie missed her mark on l07).
- Opening frame must be a readable face or the object: `on('dottie','ms')` with the jar in her arms.

## QA
v1 (28 Dec): QA PASSED; weak cookie-steal shot (15-17 s, mostly Mom's back) and a dark object across L09. v2 (28 Dec, /mnt/project-files/almost-almost/v2/sister-almost-gets-away-v2.mp4): Dottie stops side-on in front of Mom (D2 [0.28,-1.42], face -85), camera from Mom's back-left so her hand going into the jar shows, cookie placed on her hand (size 1.6), L09 camera re-aimed. QA PASSED: OK TO SHIP once the review pictures look right. Accepted: Bean's hand inside the jar in the last beat (on purpose). Mom's arm can't lift above about hand height 0.6 m (aimArm limit), so a cookie raised high is not possible.
