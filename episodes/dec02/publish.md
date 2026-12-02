# DEC02 — In This Town, When the Bell Rings, Don't Move
Picked by the council on 2 Dec 2026 (project files: `council/2026-12-02-in-this-town-top-two-verdict.md`). Rules and data: [PUBLISHING.md](../../PUBLISHING.md).

Scheduled on YouTube (owner's OK 2 Dec): https://www.youtube.com/watch?v=vxY1l9QfJsA, private until it goes public at 16:00.

Planned slot: **2 Dec 2026, 16:00 Copenhagen** (a second post that day: the Tooth Fairy Short went out earlier). First "In This Town" Short on the channel.
Read it at 48 h and at least 1,000 views. Because it is the second post of the day, compare it with the other town Shorts, not with the Tooth Fairy one.

Length: about 50 s (council: 48 s, the channel's 40-50 s rule; the trend's 100 s+ hits belong to channels with an audience, and a longer first try would not have been finished today).

**Do not spoil the ending** in the title, description, cover or pinned comment: nothing about It turning to stone, the statues waking up, or the eyes at the end.

## Titles (best first)
1. In This Town, When the Bell Rings, Don't Move 🔔
2. In This Town, When the BELL Rings… Don't Move 🔔😳
3. In This Town, It Takes Whoever Moves 🔔

## YouTube
Title: In This Town, When the Bell Rings, Don't Move 🔔

Description:
In this town, when the bell rings, don't move. It takes whoever moves… and my little sister just got the hiccups 😳🔔
#shorts #animation #inthistown #story #scary

## Instagram
Caption:
In this town, when the bell rings, don't move. It takes whoever moves… and my little sister just got the hiccups 😳🔔
#animation #storytime #inthistown #cartoon #scarystory

Cover text: When the bell rings, DON'T move 🔔

## First comment (optional, pinned)
Could YOU stay frozen with the hiccups? 😳🔔

## After posting
Add the posted title, date and views to the results table in PUBLISHING.md. Write down "stayed to watch" and "average percentage viewed" from Studio at 48 h (targets: 70 % and 90 %).

## How it was made
- Story: one ring and everybody freezes, two rings and It has to freeze. It can only watch one person, so every hiccup of the little sister buys the narrator one step towards the rope.
- Voices (ElevenLabs v4): narrator Liam +3.5 st, Grandma Muffins Oxley, Bill (the man who sneezed), Jessica +3.5 st (Poppy). 14 lines.
- New Blender assets: `lib/char_it.glb` (the monster) and `lib/prop_bell.glb` (the town bell), built by `blender/library/bell_it.py`.
- New sound effects in `tools/synth-audio.mjs`: `bell`, `hic`, `stone`, `achoo`. Music: the EP05 cue, reused (an ElevenLabs track, not synthesised).
- The square has benches at (±3.6, -7.3) and (2.6, -7.0) that are part of the set mesh: keep paths and props clear of them.
