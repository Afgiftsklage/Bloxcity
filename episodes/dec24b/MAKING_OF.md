# dec24b — making of
- Asked 17 Dec 2026 (Mads: "make something about christmas eve ... we kinda need more videos out ... look at the numbers"). Numbers check (Windsor, 17 Dec): classic kid blame Shorts still win by 10x, so no new format here.
- Branch claude/project-thread-b8q3pp, from claude/project-thread-no33zm (dec24 candy canes; one-scene engine + quest chain).
- Voices: eleven_v4, one take per line, ~525 credits (12,437 left before). Inner pauses over 0.28 s cut to 0.2 s (originals in voices_orig/), except L04, L09, L15.
- Engine add (opt-in, web/src/engine/face.js): face state `milk` (0..1) + `milkCol` draws a milk (or cocoa) mustache on the upper lip.
- Gulp shots: a hand-held glass would not reach the mouth with the toy arms (it ends up beside or above the head). Fix: a second glass/mug placed in HEAD space every frame (`atMouth`, rim at the lips, tipped sideways so it reads as a glass, not a nose), swapped with the hand prop during a cut.
- cam.near az is WORLD azimuth: inserts on Dottie while she faces Mom must sit on the open side (az about 60-70 deg off her facing, away from Mom), or the camera ends up inside Mom.
- Kneeling face inserts need the camera about 1.2 m away (0.9 m showed only a forehead).
- Mom's sip pose put her elbow in her head; dropped (she just holds the mug, smug). Her walk to the end mark crossed Dottie; she now stays put.
- Listen before posting: L01 (gasp lead), L07 whisper "Quick, hold this!", L09 fake sob, L14 shout "FIVE seconds", L15 "...Oops.", L16 "BUSTED!".
