# Acting layer (web/src/engine/acting.js)

Runs after tracks / `base()` / `act()` have posed everybody. It is on by default for every episode and needs nothing in shots.js.
It stays a pure function of the frame number: "history" comes from re-posing the characters at neighbouring frames (cached), never from stored state.

| What the viewer sees | How it works |
|---|---|
| Pose changes wind up, overshoot, settle | The old 0.35 s smoothing kernel plus a small negative lobe before it (3 frames ahead) and after it. Same timing; the extra is capped at 6° (head, body) and 11° (arms). It never crosses a cut. Floor positions use the old smoothing unchanged |
| Nobody freezes | Breathing chest, weight shifts from foot to foot, small head re-aims with rests in between |
| Eyes look at things | Pupils aim at the track's `look` target, about 3 frames before the head gets there; small darts; a blink on big gaze shifts. With `look: null` the eyes go where the head is about to go. `expr.look` still wins |
| The speaker's body talks | Head, chest, brows and free hands hit stressed words. **CAPS in the caption = full stress**, `!`/`?` = medium |
| Listeners react | 0.13-0.28 s after a stressed word: brow flash, small recoil (a bigger one and a blink for `CAPS!`, which also opens the speaker's whole mouth), nods and head tilts at sentence ends. Only within 3.2 m of the speaker |
| Lip-sync | Opening = voice level; shape = the letters of the word being spoken (lips close on m/b/p, round on o/u/w, wide on e/i). The emotion stays on the talking mouth: a smile talks with corners up, a shout with angry brows has corners down and teeth |
| Expressions blend | Every eye, brow and mouth is a set of numbers, so a switch takes about 4 frames |
| Feet stay put | Leg IK on bendy rigs whose legs the pose left alone. Track walks land on fixed marks, hips dip per step, turns on the spot are stepped, a lean bends at the hip |
| Follow-through | Pigtails, buns, tufts trail the head; jumps stretch, landings squash; heads "take" when eyes go wide |
| Pointing finger | Appears by itself on a straight arm at 68-125° with the other arm down and an empty hand. `pose.finger: 'L' / 'R' / false` decides by hand |

## Writing with it
- **Caption caps are acting direction now.** Use them for the word the line leans on, at most one or two per line.
- **Give every key a `look`.** It drives the eyes; a wrong or missing `look` is now visible.
- **Named reactions** on a track key: `{ t: 'w:mom:candy', do: 'gasp' }`, or `do: { name: 'nod', at: 'w:who:this+0.2', amp: 0.7 }`, or a list.
  In an `act()`: `s.mom.do('gasp', c.T, c.tm('w:mom:candy'))`.
  Names: `nod no gasp flinch doubletake shrug laugh sigh facepalm stomp jump peek scoff beckon`. They run 0.75-1.7 s on top of the pose and put their own face on.
- **Moods**: `expr: { mood: 'smug' }` sets eyes, brows and mouth together; any field beside it wins.
  `happy joy smug love shock scared guilty furious cross suspicious bored sad pleading crying disgust sleepy`.
- **New parts**: eyes `smug glare teary sparkle sleepy`; brows `furious pleading surprised smug`; mouths `gasp laugh grimace pout sneer`; `tears: 0..1`.
- **Hold perfectly still** (freeze gag, statue): `pose.auto = { idle: 0 }`, as before.
- **Turn it down or off per episode**: `export const acting = { spring, life, gaze, speech, listen, feet }` (0..1.5, default 1), or `acting = false` for the old look. `false` turns off the movement; the redrawn face stays.
- A speaking character with no `expr` smiles, even in an angry line (dec18 "Who opened my CANDY?!"). Always set one.
- Dog and cat (`animPup`, `animCat`): deeper breathing when lying, quick look-hold-look head moves with the eyes first and ears late, soft blinks, tail life when `wag` is 0. No new fields.

## Checks
- `episodes/acttest` is a 15 s voice-free demo of every gesture plus a walk, a turn and a run (not for upload).
- `npm run overlaps -- <ep>` as before. The layer backs an arm off if a wind-up or a nod would push a hand into the character's own head; it does not know about other characters or loose props.
- After a change to `feet()` or the springs, compare every frame's acceleration with the old build, not only strips: a one-frame hip drop on long strides was invisible in 4-frame strips (found 2026-12-22, fixed).
- `facepalm` puts the hand at the temple, not over the eyes: the blocky arm is too short.
