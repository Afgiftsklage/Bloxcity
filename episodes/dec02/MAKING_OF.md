# DEC02 — making of
"In This Town, When the Bell Rings, Don't Move": 50.4 s, 30 shots, 14 lines, the town square at dusk. Made on 2 Dec 2026 from the council verdict.

## What went wrong, and the fix
- **Benches are baked into the set.** The first blocking put the bell, the rope and It's path on top of the square's benches at (±3.6, -7.3) and (2.6, -7.0). Everything now plays in front of them (bell at 5.1, -5.6).
- **Vertical frame is narrow.** Three people in one shot only fit when they stand within about 1.7 m and the camera is 4 m back.
- **Glowing eyes blow out.** Emissive 6 is fine on the dark cloak, but on the grey statue anything over about 1.5 turns the whole head white.
- **The flinch turned It's face away from every camera.** The statue pose now keeps the head in profile and raises the far arm.
- Length landed at 50.4 s against a 48 s target after trimming the pauses.

## Listen before posting (nobody has heard these by ear)
- L01 and L02: the narrator's hushed whisper (new delivery for Liam).
- L04: Grandma (new voice, Grandma Muffins Oxley) speaking through her teeth.
- L09 "I jumped!": a shout.
- L14 "Sorry": Poppy's whisper, very short.
- The new sound effects: bell (three times), hiccup (six times), sneeze, stone.

## Not done
- The bell model has a dark band between its waist and lip (cosmetic).
- The full list of 678 studied town Shorts was not re-read for a bell or freeze premise; the top 60 have none.

## Second pass (owner: "the monster isn't that scary nor that greatly animated")
- It was rebuilt in Blender: horns, brow, slanted eyes with slit pupils, a glowing mouth with teeth and a jaw (ItJaw), bone spikes, a torn cape (ItCape0..4), hanging strips (ItTatter0..9), five jointed fingers per hand.
- Motion added in shots.js: bent "mantis" arms, bird-like head twitches, jaw chatter and snaps, wiggling claws, cloth that trails with its speed, a stretch on every lunge, growing taller over Poppy, a growl sound.
- Lesson: a monster needs a mouth, hands and cloth that move before it reads as alive; a smooth cone with two eyes reads as cute.
