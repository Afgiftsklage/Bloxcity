# Making of: "When your sister calls DIBS on EVERYTHING" (dibs, Sister Stories #28)

Thread "Make the dibs sister Short", 27 Dec 2026. Script w1-dibs from the 22 Dec script bank, revised. Not booked; suggested slot Thu 31 Dec 16:00, waiting for Mads to watch it.

## What changed from the bank script, and why
- A cold reader failed it on STORY.md G7/G8 (not a reskin): the first seconds looked like the seat Short (Dottie takes Bean's seat in the cozy room, the cat). So the story moved to the **kitchen** (lib/set_kitchen.glb, kitchenNight), line 1 became "Dottie, NO! Not the FRIDGE!", and the cat is gone.
- "Fine. The FLOOR." was cut: Bean silently reaches for a banana and Dottie slaps a note on it first.
- The note on Bean's back got bigger, and the catch (the note flutters off his back into his hands) got its own close insert, so the turn reads at a glance.
- Notes are hot pink, not yellow: yellow vanished on Bean's shirt.
- The table was lowered (top 0.5 m) so it stops hiding the kids' faces.
- 15 lines, 59 words, 36.3 s, 29 shots. Ending: on-screen "Follow for more!" only.

## Voices
eleven_v4, 15 lines, 310 credits. Bean TX3LPaxmHKxFdv7VOQHJ (+3.5), Dottie cgSgspJ2msm6clMCkdW9 (+3), Mom EXAVITQu4vr4xnSDxMaL (+1.5). Raw takes in /mnt/project-files/dibs/voices_raw/. L01 was trimmed 0.72 s to drop a long gasp (untrimmed take: L01.take.mp3).

## Lines to listen to before posting
- L01 "Dottie, NO! Not the FRIDGE!" (trimmed take)
- every "DIBS" (L02, L04): should sound smug, not shouted
- L12 "Un-dibs! UN-DIBS!" (made-up word, could be misread) and L13 Mom "No UN-DIBS."
- L15 Mom "And your mom is THIRSTY." (the last laugh; needs a dry read)

## Lessons
- Fresh cloud machines lack pocketsphinx: `pip install pocketsphinx` before tools/align-words.py.
- both() two-shots at a table cut heads off; a free() camera from the front-left at about 1.6 m fixed every framing fail.
- Hold note colour against every shirt it lands on.
QA: QA PASSED: OK TO SHIP once the review pictures look right (36.3 s, 104 MB, 29 min render). framecheck vs seat: worst strip 6 s (Dottie runs past Bean's back), accepted.
