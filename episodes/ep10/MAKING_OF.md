# EP10 — how this episode was made (town version)

Written by Claude in the session that made the episode (1 December 2026). The brief came from the December calendar (`research/dec-calendar/`, 4 Dec):
*"In this town every lie lights your nose red."* Ready-to-paste titles and tags are in [publish.md](publish.md).

**The episode:** "In This Town, Your NOSE Glows When You Lie 🔴😳", **43.1 s, 31 shots, 13 lines**, Main Street of the library town at dusk, 20 townspeople, four of them speak.

---

## 1. Why there are two versions

The first version (kept in `episodes/ep10_room/`, not published) told the story in the family room with Bean, Dottie and Mom. The owner's verdict:
*"In this town" means a whole actual town, with several houses and a lot of characters, almost none of them speaking (about four). Think of it as a new universe.*
Two more notes from the same review: the shouted "WHO" was read letter by letter (W-H-O), and movement should look as natural as possible.

What changed because of that:
- **The rule belongs to the town.** Two people gossiping behind the kid already have lit noses in the first frame, before anyone explains anything.
- **The crime is public.** A ball through Pickle's shop window on Main Street, with a ring of townspeople watching.
- **The twist is town-sized.** The shopkeeper and the mum both lie politely and light up, the girl asks "Does ANYBODY here tell the truth?", everybody nods, and every nose on the street switches on.
- **New cast.** No Bean, Dottie or Mom: a kid in a cap, a girl with pigtails, a mum and Mr Pickle from the town cast. The kid and the girl keep the Liam and Jessica voices, the mum keeps Sarah, Pickle is a new voice (Bill).

## 2. How the story was built to be watched to the end and again

1. **Frame 1:** the hole in the shop window is above the kid's head, he says "I didn't do it!", and at 1.2 s his nose lights up.
2. **The rule in one line** (1.8 s), then the first view of the street (4.4 s): shop, bunting, lamps, a ring of people.
3. **Pickle storms out of his shop** (5.6 s): "Then who broke my WINDOW?"
4. **Three lies, three levels:** the wind, a really big bird, and "…Yours?" when the girl holds up his ball. By the third the street lamps have turned red.
5. **The town puts on sunglasses** (12 s), nine pairs one after another, click click click.
6. **He hides the nose in both hands** (18 s) and his mum steps out of the crowd.
7. **"SHE did it!"** (22 s): a white flash and a siren, everybody ducks.
8. **The confession** (24 s) switches it off. The music stops. It looks like the end.
9. **Two polite lies** (28 s, 32 s): "I'm not mad at all." "We are HAPPY to pay for it." Two more noses.
10. **"Does ANYBODY here tell the truth?"** (36 s). The whole street nods, and lights up nose by nose with a rising scale.
11. **The crane shot** (41 s) lifts over the shop roof: a street full of red dots, then a burn-out to white that cuts back to "I didn't do it!".

## 3. Script

| # | Speaker | Line (caption) | Picture |
|---|---|---|---|
| L01 | Kid | I didn't do it! | the hole in the window, his nose buzzes on |
| L02 | Girl | In this town your nose GLOWS when you lie | her, his nose, the street |
| L03 | Pickle | Then who broke my WINDOW? | out of the shop door |
| L04 | Kid | It was the WIND! | level 2 |
| L05 | Kid | A bird! A really BIG bird! | level 3, the crowd is not buying it |
| — | | *(1.3 s)* | sunglasses go on down the line |
| L06 | Girl | Then whose BALL is this? | |
| L07 | Kid | Yours? | level 4, the street turns red |
| — | | *(1.35 s)* | hands over the nose; Mum walks up |
| L08 | Mum | Did you break that window? | |
| L09 | Kid | SHE did it! | flash |
| L10 | Kid | Okay! It was ME! I'm sorry! | the nose goes out |
| L11 | Pickle | It's okay I'm not mad at all | his nose |
| L12 | Mum | And we are HAPPY to pay for it | hers |
| L13 | Girl | Does ANYBODY here tell the truth? | she turns to the street |
| — | | *(4.75 s)* | everybody nods, every nose lights up, crane up, white |

## 4. How it was made (in order)

| Step | What happened |
|---|---|
| Set and cast | The town from the Blender library (`LIBRARY.md`, "The town"; branch `claude/project-thread-3q30n2`, merged into this branch): `set_town.glb`, `townDusk()` and 20 `char_town_*` rigs. Nothing was modelled for this episode; props (ball, sunglasses, glass on the sidewalk, noses) are built in `setup()`. |
| Voices | Six takes reused from the room version (L01, L02, L04, L06, L07, L10), seven new ones, `eleven_v4`, one take each: **322 credits** (898 for both versions; about 9,180 of the month's 121,905 used). TTS text for new lines is lower case with direction tags; capitals are only in the captions. |
| The "who" check | Nobody can listen in the session, so the check is by timing: in L03 "who" lasts 0.27 s inside a 1.9 s line. Spelled out it would take about a second. |
| Timings | `tools/align-words.py`, with the hand corrections of the room version carried over for L02, L06 and L10. |
| Noses | As in the room version (hidden sphere, face-decal glow, point light), on all 20 characters, but only the three liars with lines carry a light; the crowd's glow is two shared lights, and the street lamps turn red with the brightest nose. In the crane shot the noses are scaled up 2.6–4× so they read from above. |
| Natural movement | Uses the town's shared movement kit, `web/src/town-life.js` (from the set library thread): `walk()` with planted feet for Pickle marching out and Mum stepping up, `idle()` for weight shifts and uneven arms on everybody, `chat()` for the two gossips, `react()` for sunglasses, nods and gasps. On top of that, every head turns to whoever speaks with its own delay and a little overshoot, the flash reaction ripples outward from the kid, and three people are not there at the start: the postie walks up the sidewalk, the artist crosses the street, the jogger runs in and stops. |
| Lighting | `townDusk()` plus one soft fill light from the street side: the girl's face was almost black without it. Exposure, lamps and fill are set every frame in `base()` because the day rig is not reset per frame. |
| Engine change | `web/src/main.js` now awaits `setup(stage, THREE)`, so an episode can call the library's lighting helpers. |
| Music | The EP05 cue again, re-cut (sneak → comedy → stop → spooky → panic). |
| Mix | MIX CHECK PASSED, 69 words, worst margin 7.5 dB, 77 effect cues. |
| Frames / assembly | 1,293 frames at 1080×1920, software GL, 4 workers, about 1.4 s per frame (the town costs about a third more than the room). |

## 5. What went wrong on the way

- **Where the hole is.** The broken pane spans x −14.5 to −10.5 and the door is at x −9.3; the first blocking put the kid in front of the door, with no hole in frame. Read node positions from the GLB before blocking.
- **`on:` cameras resolve at the start of the shot.** Pickle was still in his doorway then, so the camera looked at the door. `anchor: 0.8` on the shot fixes it.
- **Adults need distance** (again): 1.5 m for a close-up, 1.1 m for an extreme one.
- **A character who looks at someone standing beside the camera shows the back of their head.** The girl now stands next to the kid, body toward the street, head turned to him.
- **The view from above the shop is the one that shows faces**, because the ring looks at the shop. The first crane shot started behind the roof and showed only roof.
- Lint noise: every town shot reports "camera inside TownFarMesh / TownHousesMesh" because those are merged meshes whose bounding boxes cover the whole town. Ignore those; real hits name a character part.

## 6. What I am unsure about, and what to check before posting

- **I could not listen to the voices.** Listen once, L03 first (the "who" line, and Pickle is a new voice), then L11–L13.
- **Natural movement is judged from stills and the maths, not from watching it play.** If the crowd looks busy or floaty, the amounts are in `townsfolk()` (turn delay, reactions) and in `web/src/town-life.js` (`idle`, `walk`).
- **No named characters.** The kid and the girl have no names in this version. If the town becomes a series they will need them.
- The burn-out to white at the end is strong; lower the last `flash` in `noseState()` if it reads as a glitch.
- The December research says "In this town" titles are weaker this month than last. This episode is the test of that.
