# dec09b — making of
- Slot B (19:30) of the Wed 9 Dec double-post test. Premise checked against the other threads making sister Shorts the same day (Dec 3 ice cream, Dec 6 wall drawing, Dec 8 cat haircut).
- Built on branch claude/project-thread-s4kco1 (dec02c engine). Room at night with NO tree (non-holiday). Music: the EP05 cue (sneak / comedy / panic), not the Christmas cue.
- Voices: usual family (Liam / Jessica / Sarah), 18 lines, about 850 credits. Raw takes also in /mnt/project-files/dec09-sister-gems/voices_raw/.
- words.json hand fixes: L06 (fake sobs before "BEAN" ~1.27 s), L14 (gap before "I'm the best player ever" at 2.28 s). Do not regenerate without redoing them.
- New props in shots.js: Mom's phone (pink case) with 4 canvas screens (GEM SHOP, pressed BUY, 1,000,000 GEMS thank-you, DRAGON BOSS DEFEATED), gem sparkles, Dottie's thumb.
- Lesson: over-the-shoulder phone shots put the camera inside the big toy heads. Instead the phone inserts float the phone in clear air mid-room (INS) with a fixed straight-on camera, switched in act() by the same quantised cut time (qf(word time)) the retime uses.
- Lesson: emissive canvas screens bloom to white; emissive about 0.16 with tone mapping keeps text readable.
- Lesson: a camera `on: 'mom'` resolves at the shot start, so it fails if Mom appears mid-shot; use `track: true` for a walking Mom.
- Listen before posting: L06 fake sobbing, L02 giggle, L14 the proud shout, L15 "...oops", L18 the "A MONTH?!" scream.
