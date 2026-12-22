# three: "When Mom counts to THREE"

Script: `research/2026-12-22-storytelling/scripts/w6-gag-counts-to-three/` (words and beats unchanged). 18.4 s, 551 frames, 11 shots.

## How it is built
- **One frame for everything:** 9:16 is ~1.7 m wide at the couch, so the cast is stacked in depth: crayons on the rug, pillows and kids on the couch, Mom behind the couch in the open door. Mom is cheated up 17 cm; her feet are never seen.
- **Living room set** (`set_livingroom.glb`) turned 90 degrees, door slid to the middle of the wall in `setup()`; TV, table, shelf, chair and throw pillows hidden so only three prop groups exist.
- **Props are pure functions of time** in `shots.js` (pillows, crayons, box, lamp). The held pillows' positions are read off the hands in `setup()`, so they leave and come back to the fists without a jump.
- **Exact loop:** `WIDE` uses the new `still: true` camera option (no push, no drift). The first and last second use the same pose functions, and everything is on its mark 0.35 s before the cut because the joint smoothing looks 10 frames back. Checked: last frame and frame 0 are pixel-identical.
- **Voice:** one take "one... two... two and a half... three." cut into L01-L04, so the counting builds like one performance. About 85 ElevenLabs credits in all.
- **Sound:** no music. One plucked note per number (rising), soft foley, and a barely audible room tone that stops dead for the 2.5 s after THREE, so the silence is a real stop.

## Changes from the script's staging
- In frame 1 each kid holds a pillow and the third is on the floor (the script has all three on the floor). On "One" the kids stop and the two pillows fly on without them, so the fight reads in a still.
- 18.4 s, not 17: the second line keeps its small sigh, and the props need the time to be followed.

## Listen to before posting
- The count, mainly "Two and a half" (0:06) and "THREE" (0:09).
- "I've never gotten this far" (0:13): should sound like a quiet admission.
