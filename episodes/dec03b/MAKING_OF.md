# dec03b — making of

Made 3 December 2026 (afternoon) for the 19:30 evening slot, the first Short posted through Cadence. Built on `claude/project-thread-s4kco1` (dec02c), same toy family, cozy room at night, ~43 s, 28 shots, 16 lines, no title card.

**Premise.** Mom's secret ice cream tub is empty. Dottie is visibly frozen (shivering, icy blue cheeks, an icicle on her nose) and blames Bean anyway, so viewers know the truth from frame 1. Bean: "Then why are YOU shivering?" Dottie hangs a red bauble on her icicle: "It's a... d-d-decoration."
**Trap (pride bait).** Mom: "Whoever ate it ALL in one go... is a real CHAMPION." Dottie: "In TEN seconds! I'm the FASTEST in the whole world!" "...Oops." "BUSTED!" Fake sob: "The ice cream MADE me do it!"
**Button / loop.** Mom licks the lid, gets brain freeze and grows her own icicle; Dottie leans back in: "Then why are YOU shivering?" Cut back to Mom screaming in frame 1.

## How it was made
| Step | Notes |
|---|---|
| Voices | eleven_v4, Liam / Jessica / Sarah (usual cast and pitches), 16 takes, ~650 credits. Downloads worked from the default cloud environment. |
| Timings | ElevenLabs' own word times minus the -45 dB start trim (pocketsphinx missed the stuttered words). L02, L04 and L15 had 0.35-0.85 s of shiver noise before the first word: cut from the raw take with ffmpeg; the full takes are in project files. |
| Engine | New face state `frost` (0..1) in face.js: icy blue cheeks and nose, frost specks on the brow. |
| Props | Code-built: pink tub with spoon + lid, the drip and puddle, icicles parented to the characters' heads (head-local [0, 0.122, 0.158] = the nose on the cylinder head), the bauble, cold-breath puffs, frost sparkles. |
| Mix | MIX CHECK PASSED (worst margin 7.8 dB). Music: the playful cue from project files (no new credits). |

## Lessons
- `c.w()` / `w:` keys are the caption word with all non-alphanumerics stripped: `d-d-decoration.` is `dddecoration`, `I'm` is `im`.
- Breath puffs right in front of a close-up face fill the frame: keep them small (scale < 1) and push them out to the side.
- A beat with one setup longer than ~2.5 s gets an automatic punch-in that often cuts the head: give it two setups and a `cutAt` instead.

## Listen before posting (nobody has heard these)
L02 and L04 (stuttering through shivers), L12 (fake sob), L15 (Mom, "b-b-brain freeze"), L10 ("...Oops").
