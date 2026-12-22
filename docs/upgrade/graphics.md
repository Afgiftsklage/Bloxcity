# Graphics: captions, overlays, end line, 3D effects

New episodes get everything below without asking ("graphics v2"). Finished episodes (list `FINISHED` in `remotion/src/plan.mjs`) keep their old
look; add `"graphics": 2` to their `script.json` to opt in (no retime needed: the renderer reads script.json itself). `"graphics": 1` turns a new episode back.
One pure fix applies to all episodes: caption timing and the pop curve (words that were up for 2-3 frames never reached full size).

**Check before rendering:** `node tools/check-graphics.mjs <ep>` (1 second, exit code 1 on a fault; `--words` prints the caption timing).
The overlay part of the same check runs inside every video render, which stops with a message if an overlay is under the platform buttons or on another one.

## Captions (`remotion/src/captions.mjs`, `plan.mjs`)
- One word at a time, Fredoka Bold, white, black outline, 68 % height: unchanged.
- **Timing:** each word starts on its sound. Words closer together than 5 frames share the squeeze (at most 3 frames from the sound; more only when words.json
  gives several words the same start time). Pop: 84 % on frame 0, over by frame 3, then still.
- **Key words:** write the word that carries the sentence in CAPS in the caption, as our scripts already do (at most two per sentence count), or set it on the line:
  `"key": "star"`, `"key": ["star", "gold"]`, `"key": { "gone": "blue" }`, `"key": false`. Numbers in digits count too. Kinds: gold (default), shout, blue, green, pink, white.
- **Voice of the line** comes from the TTS tags: `[whispers]` = 80 % size and a soft pop; `[shouting]`, `[angry]`, `[furious]` or a CAPS word with `!` = red with a white rim, rattles for 10 frames.
- A word wider than the safe area shrinks to fit.

## Safe zones (`remotion/src/safezones.mjs`)
Top 10 %, bottom 20 % and the right 15 % belong to YouTube and Instagram. Every overlay is measured against them. The middle of what is left is x = 44.5 %.

## Cards (a beat's `cards: [...]` in shots.js)
| style | fields | look |
|---|---|---|
| `counter` | `icon, text, from, to, changeAt, count` (s) | ink panel under the badge; the number jumps, turns red or green, a "-9" floats off |
| `timer` | `text, from, to` (s) | same panel with a draining ring; red and shaking in the last 3 s |
| `ticket` | `text, sub` | gold paper ticket, slightly tilted |
| `label`, `bubble`, `pop` | as before | label is in the same family now |
| `end` | `text` | the end line (below) |

`text` is optional on counter and timer. Default places are safe; `x`, `y` are per cent of the frame, `size` in px, `rot` in degrees.

## End line
A last spoken "Follow for more!" turns by itself into a gold Follow button that builds up on the voice, gets one press, and stays to the last frame.
A `pop` card with "Follow for more!" or "Ep N tomorrow!" becomes the same end line (the old place, 81 %, was under the platforms' text). Leave at least 0.7 s after the voice.
Turn it off with `"graphics": { "version": 2, "end": false }`. The 16:9 version has none.

## 3D effects (`web/src/engine/fx-list.mjs` = kinds, `fx.js` = drawing)
```js
export const fx = [ { at: 'w:busted:busted', do: 'impact', on: 'dottie' } ];                  // in shots.js, times as in when.js
B('busted', { line: 'L13', fx: [{ at: 'w:busted', do: 'impact', on: 'dottie' }], sfx: [...] })   // or on the beat, next to its sound
```
| do | for |
|---|---|
| `impact` | a hit, a crash, "BUSTED!" (starburst behind the character, flying stars) |
| `speed` | a shout, a dash, a shock (speed lines from the edges) |
| `flash` | one white flash, 6 frames; at most one per second (checked) |
| `dust` | a landing, a stomp, something dropped |
| `splash` | water |
| `sparkle`, `glow` | something shiny or magic; the reveal (halo and rays behind the subject) |
| `pop` (`text: '!' '?' '!?' '...'`) | shock, a question, a thought |
| `steam`, `sweat`, `stars`, `hearts`, `zzz` | angry, caught, dizzy, love, asleep |
| `confetti` | a win; the only one that runs across a cut |

- `on`: a character, a track-only actor (the dog), `[x, y, z]`, `[x, z]` on the floor, or `s => Object3D / [x, y, z]`. Extra: `size`, `dur`, `part`, `dx/dy/dz`, `color`, `through`.
- Built in: never over the face of a rig character that looks at the camera; small ones go faint behind a caption (`impact`, `glow`, `dust` stay full, the caption is drawn over them); hidden by things in front; readable size in a wide shot; ends at the cut.
- Not built in: a track-only actor's face (the dog) is not protected, so give those a `dy`.
- A new episode needs about one effect per 12 s (at least 3) or the check fails and lists the beats that already have a matching sound. For a story that has none: `"graphics": { "version": 2, "fx": false }`.
- Use one or two at a time, on the beat's main action. Two big ones (`impact`, `speed`, `flash`, `confetti`) together only on the twist.
- Try effects live in the preview console: `await BT.setFx([{ at: 3.2, do: 'dust', on: 'bean' }]); BT.renderFrame(97)`.
- `makeFx` (the small glowing particles in dec18 and hour) still works.
