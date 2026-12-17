# dec25 MAKING OF — When your sister breaks your NEW Christmas toy

- Asked 17 Dec 2026 (Mads: "make something about Christmas Eve on the 24th and 25th ... look at the numbers"). This thread: the 25 Dec Christmas morning Short; the 24th is the candy canes Short (dec24).
- Numbers first (Windsor, uploads since 5 Dec): classic sister blame Shorts 19-34K at 86-106 % viewed; teen, crypto, roast, town tests and the wordless loop all 1.3-1.8K. So: classic Bean/Dottie/Mom, ~48 s, cozy night room, dec24 one-scene engine and look.
- Branch claude/project-thread-oifpig (from dec24, claude/project-thread-no33zm). Set: dec24 room + tree, 46 wrapping-paper pieces, open boxes incl. "ROBO-PAL", code-built robot (head, two arms, eyes, chest lights) covered in canvas heart stickers. The arm is one prop handed robot -> Dottie -> Bean -> Mom -> Dottie -> robot; the head pops off at the end.
- Voices eleven_v4, 19 lines, ~468 credits (~12.4K left before). Pauses over 0.28 s shortened to 0.2 s except L04, L11, L16 (keep_pauses). Speech 40.25 s, video 48.5 s. MIX CHECK PASSED (worst 7.7 dB).
- Rendered in the cloud (4 workers, ~1.2 s/frame).

## What went wrong (and the fixes)
- cam.near az is WORLD azimuth (0 = from +z), not relative to the character: several inserts first showed backs of heads.
- Bean stands between the camera and Dottie for most +x views in the second half; fixed by turning Dottie to the front for "ME!" and "...Oops." (face 20 / 10) and shooting from az 0-10, and putting the "STRONGEST" insert on Mom.
- Mom's give/take poses pushed her hand and the held arm into Dottie's head: lowered MOM_GIVE (armR 36) and turned Mom 30° toward Bean for the take.
- Removed the "It came like that" insert (top-of-head shot); the wide covers it.
- The aligner misplaced words in L09, L12, L13: fixed by hand from the ElevenLabs word timings.
- Mads heard Mom's "Bean" as "Ben" (17 Dec): L11 re-voiced as "beeean." (27 credits), silences trimmed so the line kept its length; only frames 730-960 re-rendered.
- Retime still warns about a 0.32 s hold at 17.5 s and pans of 60-62°/s at 17.97 and 22.52 s (minor).

## Lines to listen to before posting
L01 gasp + shout, L09 fake sobbing, L12 whisper "Best Christmas EVER.", L15 "ME! I did it with ONE hand!", L16 "...Oops.", L17 "BUSTED!"
