# dec07 — making of "When your sister starts a ROAST battle"

Genre test #4 of 5 (3 Dec 2026): a sibling comeback battle where Mom gets the last word. Slot Mon 7 Dec 16:00.

## What is new
- **Outside narrator** (owner, 3 Dec: "no characters describe what is happening, but a narrator"). Reading chosen: the narrator (ElevenLabs "George", `JBFqnCBsd6RMkjVDRZzb`, pitch 0) tells the story (L01, L09, L12, L14); the characters only throw their roast lines. Nobody on screen explains the plot.
- **Reference-Shorts lessons applied**: premise in the first sentence (the rule: loser does the dishes), no title card, 37 shots in 53 s (avg 1.4 s), a plant (the baby photo hangs on the kitchen wall from frame 1 and is in the potato shot), the villain beaten by her own rule ("last word WINS" -> Mom gets the last word), and the last line "Okay. NEW rule!" loops into "Dottie and Bean had ONE rule."
- **Kitchen set** from the Blender library (`lib/set_kitchen.glb`), table pushed 0.8 m back so the kids can square off in front of it.
- **New Blender prop pack** `blender/library/roast.py` -> `web/public/models/lib/prop_roast_pack.glb`: dish tower (17 pieces), goldfish bowl, potato with eyes, two socks on legs, dog bowl, framed baby photo, wash tub with foam, sponge, clean plate. Thumbnail view `roast_props`.
- **Engine**: an episode can `export const props = [{ file }]`; main.js loads each GLB, puts every named node in `stage.lib` and registers it for the per-frame reset.
- **Music**: a new ElevenLabs cue (hip hop battle beat, 60 s, 96 bpm) because no cleared cue fits a roast battle: `/mnt/project-files/music/battle_beat_01_hiphop_60s.mp3`. It stops for "Not ANYMORE.", the crickets and Mom's entrance.

## Credits
Voices about 1,000 credits (15 lines, one take each), music 900.

## What went wrong / hand fixes
- L09 and L12 (narrator) started with a stray burst: trimmed 1.45 s / 0.9 s off the raw take (originals in `voices_orig/`).
- L10 had a 0.7 s gap: 0.43 s removed; the last two word times in `words.json` are hand-set. Don't regenerate `words.json` without redoing this.
- The kids (0.86 m) can't reach the counter, so the dishes are washed in a tub on the table.
- Kitchen lighting has to be set in `base()` every frame (`stage.reset()` restores the room rig). Door spill above about 5 blows out Mom's face.
- Insert shots hide the kids, otherwise the camera lands inside a head.

## Listen before posting
- The narrator voice (new for the channel): L01, L09, L12, L14.
- L10 "Well... your FACE is... a FACE!" (edited pause).
- L08 "Not ANYMORE." and L13 "I changed BOTH your DIAPERS." (the two big laughs).
- The music: it was asked for as instrumental; check there is no singing in it.

## Render
Rendered in the cloud (29 min frames + 5 min video): the owner was away from his PC and the PC could not send files back. `npm run frames -- dec07`, `npm run video -- dec07`.
