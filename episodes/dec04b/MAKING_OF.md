# DEC04B: In This Town, Your Words Run Out (making of)

**What it is.** Genre test 1 of 5 (owner, 3 Dec 2026: one Short per new idea, to see which genres work for this channel). Slot Thu 4 Dec, 19:30. 107 s, town set by day, 20 townspeople.
First town Short with an **outside narrator** (owner's wish): a third-person voice tells it, the characters only say short lines in the scene.

**Story in one breath.** Everybody gets 100 words a day, and a counter floats over every head. At zero your mouth zips shut. You can give words away by whispering them into an ear.
The mayor has 40,000: every morning the town pays a word tax into his ear horn, and his own rule says most words is mayor. Poppy has not said a word in a year: she is saving (39,000).
The mayor raises the tax. Poppy takes his ear horn and points it at the town. Grandma gives her last 7, the baker 55, then everybody: exactly 1,000. A tie at 40,000, and the town is empty.
Except Max, who has one word left (he gave Grandma ten that morning). 40,001. The mayor shouts "But I MADE that rule!" and Poppy says her first words in a year: "GIVE. THEM. BACK."
Button: now everybody talks as much as they like, which is lovely, mostly (Grandma never stops). The last shot is the first shot, and the narrator's last sentence runs into the first one.

## What was built
- **New Blender library props** (`blender/library/words_props.py` -> `lib/prop_words_pack.glb`): WordTag (the counter), Megaphone, EarHorn, Scoreboard, TaxDesk. Thumbnail view `words_props`.
- **Counters** (`episodes/dec04b/shots.js`): one WordTag clone per character with a canvas number. `tag(s, name, value)` in a beat, or the story default from `defVal()`. `post(stage)` runs after the camera is set
  (new hook in `web/src/main.js`), turns every counter to the camera and scales it with distance. Colours: white, amber at 10 or less, red at 0, gold from 1,000, green for the endless ones at the end.
- **Zip mouth** (`web/src/engine/face.js`, mouth `'zip'`): set for everybody whose counter is at 0.
- The scoreboard rows are canvases too (`board(s, row1, row2)`), so the board counts along behind Poppy.
- Tools: `retime.mjs` takes `also: [{ line, at, bg: true }]` (a background voice that does not lengthen the beat), `process-voices.mjs` and `check-mix.mjs` take a line's `gain_db`, the beat context has `words`.

## Voices (ElevenLabs v4, about 2,250 credits for 26 takes) and music (about 900 credits)
Narrator = George `JBFqnCBsd6RMkjVDRZzb`, mayor = Adam `pNInz6obpgDQGcFmaJgB` (-1 st), grandma = Grandma Muffins Oxley (+1 st), Poppy = Jessica (+3 st).
Music: one new ElevenLabs cue (`audio/music_src.mp3`, 90 s, "quirky storybook"); the cue points are in `script.json`.

**Nobody has listened to these by ear. Please listen to:**
- L14 mayor "New tax! FIFTY words! EACH!": the take sounds like it has an echo on each word (it may pass as the megaphone). 1.1 s of sound before the words was cut.
- L06 narrator "But you can GIVE words away...": the take read its direction tag aloud first; the clip starts at 1.95 s.
- L03 Grandma's Doris story, cut off at "that is a": check that the cut does not click.
- L09 mayor "Good morning...", L21 "But I MADE that rule", L23 Poppy "GIVE. THEM. BACK."
- The music: the generator reported "instrumental: off", so listen for any singing.
- The ending: Grandma's babble (L26, 11 dB down) runs under the narrator's last line.

## Timing fixes by hand (`words.json`)
L14 word starts were set by hand (New 0.12, tax 0.38, FIFTY 1.3, words 2.27, EACH 3.2) and L26 is empty (no captions for the background voice). Redo both if `align-words.py` is run again.

## Things that went wrong
- The megaphone covered the mayor's whole face: it is smaller now, sits further to his right, and his close-ups are shot from his left.
- The baker's counter was inside his chef's hat (counters sit on the head, not on the hat): he and the mayor get extra height.
- A camera "from Poppy's eyes" was inside her head; the tax desk sign hid the mayor's counter, so he stands next to the desk.
- The contact sheet reports "camera inside TownHousesMesh" on every town shot: noise.
