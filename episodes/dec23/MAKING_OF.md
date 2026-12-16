# dec23 — When your sister steals YOUR Christmas present (Sister Stories #20), making of

Made 16 Dec 2026 (thread "Make next sister blame Short"). Mads: "Could you make the new reel?" Suggested slot Wed 23 Dec 16:00 (Cadence decides).

## Story (47.0 s, 16 lines)
- Frame 1: Dottie on the rug by the big red present, blue marker in hand, writing a tag "To: DOTTIE" with a pink heart over the i. Bean (off): "Dottie! That's MY present!"
- "Not anymore. Read the TAG." She slaps her tag on the present (tag insert), then sticks Mom's "To: BEAN" tag on a sock-shaped package (insert). Bean: "You put MY name on the TINY one!"
- Mom comes in; Dottie: "Bean's trying to STEAL my present!"; Bean: "She SWITCHED the tags!"; fake sobs + peek; Mom: "Bean. Hands OFF your sister's present."
- Behind Mom's back (she bends to straighten the tag) Dottie whispers: "Enjoy your SOCKS."
- [REHOOK] ~29 s (~57 %): Mom holds the tag, her thumb smears the ink: "Hmm. This tag is still WET." (insert on the smeared tag)
- Trap = praise the forgery: "Whoever drew this HEART is an ARTIST." Dottie: "Thanks! I ALWAYS dot my i's with a HEART!" (DOTtie dots her i's) ...Oops. BUSTED!
- Payback with her own words: Mom turns to Dottie, gestures at the sock package on the rug: "Dottie? Enjoy your SOCKS." Dottie hangs her head.
- Ending B: Bean "Send this to your sister who STEALS presents!" + "Follow for more!" on screen; behind him Dottie tiptoes back to the present with the marker -> loops to frame 1.

## Build
- One-scene engine (tracks + one camera take with handovers) + 11 hard cut-ins (faces, the two tags, the sock package). Props are code-built: tags are canvas labels (`tagDraw`: Mom's neat red "BEAN", Dottie's blue marker with a heart over a dotless i, and a smeared variant), the marker, the sock-shaped present.
- Voices eleven_v4, one take each, ~440 credits (Bean Liam +3.5, Dottie Jessica +3, Mom Sarah +1.5). Word timings from the connector's per-word timings (scribe.json -> tools/words-from-scribe.py). MIX CHECK PASSED (worst 7.5 dB).
- Rendered in the cloud (4 workers, ~0.85 s/frame).

## Listen to before posting
- L07 fake sobbing (~1.1 s of sobbing before "He ALWAYS does this!")
- L12 "i's" is voiced as "eyes" (TTS text) so it is not spelled out
- L13 "...Oops."  L14 "BUSTED!"
- L01 gasp lead (~0.6 s before "Dottie!")

## Gotchas learned
- The connector's word list splits a direction tag with a comma ("[calling from the hallway, suspicious]") into words: drop tokens shorter than ~25 ms before matching words to the caption.
- A label held in a hand shows its back (mirrored) or upside down depending on the forearm: fix with rotation.x = PI (flip) and/or rotation.z = PI, then check a still.
- cam.near az is WORLD azimuth; cam.insert(who, { side }) is relative to the character's facing. For a character facing another one across the frame, use an explicit cam.F from the side the face points to, or turn the character toward the camera for the line.

## Late fixes (after framecheck on render 1)
- The sock hand-off (Mom picks up the package and gives it to Dottie) was dropped: the package covered Dottie's face and Mom's head filled the frame. Mom now gestures at it on the rug.
- The payback wide was shot from behind Mom (her face hidden). Moved the camera to the front of the room (cam.F([0.35,1.15,1.2] -> [0.15,0.68,-0.9]), fov 64): Mom's smug face, the sock package and Dottie with her head hung all read in one frame.
- A cut-in on Dottie's sad face at "SOCKS" was tried twice and removed: with her head pitched down at the package, every insert camera saw the top of her hair.
- Bean leaves for the send line at e:payback-0.4 (not b:payback) so he doesn't cross half-cut through the payback frame.
- WET insert: Mom's head swung in front of the tag (the heart vanished on "WET"). Insert cut to 0.65 s (ends with the word) and the static frame kept (no drift); Mom's look at Dottie moved to b:artist+0.4.
- Whisper insert re-aimed (dist 1.25, up -0.09) so the caption no longer sits on Dottie's mouth.
