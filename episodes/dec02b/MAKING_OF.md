# dec02b — how this episode was made

Made 2 December 2026 in the evening, when the owner asked for one more Short that day. Built on main (EP09 recipe), cozy room at night with the tree.
Ready-to-paste titles and captions: [publish.md](publish.md). MP4 + raw takes: project files `dec02-story-worse/`.

**The episode:** 42.6 s, 33 shots, 16 lines (L16 is a cut of the L01 take, reused for the loop), no title card.

## Premise
Calendar idea "When your sister tells Mom the story WAY worse" (was 9 Dec; same idea as a 59M Short). Chosen because 2 Dec already had a format test
(the bell town Short), so the extra had to be a non-test format; the sister format is the channel's strongest.

- **Frame 1** is Dottie screaming "MOOOM! Bean FLOODED the living room!" and the cut on "flooded" goes to a floor close-up of one single drop.
- **Dottie's version is on screen.** Three "imagination" cutaways (warmer, more saturated grade, heavy vignette): evil Bean pouring an endless stream
  while the room fills with hot chocolate, a toaster on fire floating in it, a shark circling and leaping. Bean's deadpan replies cut back to the real room.
- **Mom's trap baits pride:** "Wow, Dottie. And who saved everyone from the shark?" "ME! It was THIS big!" Her arms swing wide and knock Mom's mug out
  of her hand: a real flood. Bean: "…NOW it's a flood." Dottie points at Bean: "MOOOM!" and the video cuts back to frame 1.

## How it was made
| Step | Notes |
|---|---|
| Voices | ElevenLabs eleven_v4, Bean = Liam, Dottie = Jessica, Mom = Sarah (usual cast, pitched as EP09). 15 takes, about 790 credits. Downloads worked from the default cloud environment. |
| Timings | `tools/align-words.py`; L01 fell back to the envelope and was hand-set from ElevenLabs' own word times (minus 0.07 s trim). |
| Props | All code-built in `setup()`: mugs, the drop (with a tiny point light so it reads on the patterned rug), paper towel roll, the flood surface, stream, toaster with flames, the shark (body/belly/fin/tail/teeth), splash drops, Mom's puddle. |
| Engine change | `tools/retime.mjs` cutAt now also accepts `'w:word+0.1'` strings (it only took numbers on main). |
| Mix | MIX CHECK PASSED, worst margin 7.6 dB. Music: the playful Christmas cue from project files (no new credits). |

## Lessons
- `stage.prim()` captures the rest scale at creation and `reset()` restores it every frame: scaling a prim once in `setup()` is undone. Re-capture with
  `s.rest.get(o).s.copy(o.scale)` (the `keep()` helper here). The first render showed a 1 m sphere instead of the shark and a dome instead of the drop.
- The room rug top is at y = 0.024; anything lying "on the floor" in the middle of the room must sit above that or it disappears.
- A brown liquid surface goes bright orange under the dream grade; `#3a2012`, rough 0.14 reads as chocolate.
- Mom next to Dottie: a Mom close-up from the kids' side puts Dottie's hair buns in front of the lens. Shoot Mom from the room side (`yaw -38, pitch 4`).

## Listen before posting (nobody has heard these)
L01 (scream "Mooom!"), L08 (starts with a gasp), L12 (whisper), L15 (deadpan), L13 (Mom, longest line).
