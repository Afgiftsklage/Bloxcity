# sp02 — making of

**Ask (Mads, 11 Dec):** "make episode 2, now try with the new engine" + "also animate the dog plz, it was a bit stiff in the first one".

## What was built
- **First Secret Puppy episode in one-scene mode.** Recap (Ep 1's rc1-rc3, legacy per-beat cuts) → hallway as ONE take (10 moves) → cut → kitchen as ONE take (8 moves). Camera check: 0 FAIL.
- **Engine additions:** `legacy: true` beats keep their old per-beat cuts inside a `scene` episode (retime + main.js), so the recap can be reused unchanged; `trackOnly` export gives non-rig actors (Waffles, Duchess) a track + head height for the camera; `snap: true` on a track key jumps to a mark with no walk (location changes); `c.tm` in act/base ctx.
- **web/src/engine/quadruped.js:** `animPup` (trot locked to distance with diagonal leg pairs, gallop, sit/lie/bow/sniff/shake/tug/hop/beg, head counter-bob + idle looks, jaw, floppy delayed ears, blink, tail whip) and `animCat` (walk cycle, drag, sit, glare). Fixes "the dog was stiff".
- Hall set = set_hallway.glb. Dottie's room door L2, Bean's L1, kitchen door R1.

## What went wrong / lessons
- A `follow` with a world offset looked at the dog's rear/floor; a fixed-position **pan with `{ on: 'waffles' }`** tracks better (to() is resolved every frame).
- A camera placed on a character's walking path gives huge foreground heads: keep cameras >1 m from every path in the take.
- 9:16 at 2 m only fits ~1.1 m of width: Mom (1.65) + Bean in one frame need ~2.6 m or fov 60+.
- The hood scoop arc went through Dottie's head: swing it round her side.

## Listen before posting
L05 (Dottie whisper-shout), L09 (Mom shout), L20 (Bean's groan; raw take starts with a 1.1 s groan), growl.mp3 (new EL sfx), barks in shoes/zoom.

Voices: ElevenLabs flow TdDmjv2riBWNKrMSMLNu (eleven_v4), L01-L03 reused from sp01. Credits ~550.
