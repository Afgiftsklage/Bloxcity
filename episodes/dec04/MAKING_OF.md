# DEC04: In This Town, Never Open a Present With No Name (making of)

**What it is.** The council's pick for 4 Dec 2026 (verdict: `/mnt/project-files/council/2026-12-02-in-this-town-top-two-verdict.md`) and the channel's first **long-format test**: 104 s instead of 40 to 50 s (owner OK, 2 Dec). Town set at dusk, 20 townspeople, three voices: Max (kid narrator, one line on camera), his sister Poppy (same girl and name as in the bell Short), Grandma.

**Story in one breath.** A present with no name on its tag eats whoever opens it. Grandma knows the loophole ("It's only hungry while it's nobody's": write a name on the tag and it is just a present). The biggest one shows up under the town tree, the siblings fight over it, it takes Poppy, three bites and you are gone, Max steals the postie's pen and writes HER name on it between bites. It spits her out with her present (socks). Then knocking from the mayor's pile: the locked-up boxes are the missing neighbours. They name every one. Button: one box is left, with Max's name on it, in his own handwriting.

## What was built
- **The monster is a Blender library asset** (owner's rule): `blender/library/giftbox.py` builds `lib/char_giftbox.glb` (teeth on both jaws, slit eyes under the lid, ribbon tongue, name tag) and `giftbox_plain.py` builds the same box as an ordinary present. Nothing shows until the lid lifts, so it reads as a threat, not a cute face.
- `web/src/giftbox.js` drives it: `open()`, `eyes()`, `squash()`, `tongueTo()` (the ribbon goes up out of the mouth, over the rim and to a world point, twisted so it never turns edge-on), `tag(text, written, flip)` (a canvas "TO:" card with handwriting that is written letter by letter) and `penPoint()` for the pen in tag close-ups.
- `tools/retime.mjs` got `cutAt: [seconds | 'w:word+0.1']` for beats where the cut must land on an action.
- Code-built glue props only: pens, tongs, a stick, socks, party hats, the DO NOT OPEN sign.

## Voices (ElevenLabs v4, about 2,300 credits for 31 takes)
Kid = Liam (+3.5 st), girl = Jessica (+3 st), grandma = "Grandma Muffins Oxley" `vFLqXa8bgbofGarf6fZh` (+1 st). The first 17 takes were made for a 50 s cut; 14 lines were added when the long version was approved.

**Nobody has listened to these by ear. Please listen to:**
- L18 "Max! HELP!": starts with a 1.1 s gasp before the words.
- L09 Grandma "Give it a name, and it's just a present.": the raw take had extra sound before and after the words (probably a chuckle); the clip was trimmed to 0.62 to 3.72 s.
- L02 and L20: the word "postie".
- L24 "SOCKS?!" and L13/L14 "It's MINE!" (shouts).

## Timing fixes by hand (`words.json`)
L02, L18 and L20 word starts were corrected against the loudness envelopes, and L09 was shifted for the trim. Do not regenerate `words.json` without redoing them.

## Music
The EP05 cue again (no synthesized music): sneak, comedy for Grandma, spooky for the tree, a chase section while the box bites, silence on the last bite and for the button.

## Things that went wrong
- The tongue first stood straight up through a closed lid and went through the box wall: now hidden unless aimed, and routed over the rim.
- `townDusk(..., { broken: false })` is undone by `stage.reset()`: the shop window showed its crack until `base()` set it every frame.
- The town tree cannot stand in the front half of the square (fountain, benches): it stands in front of the town hall, which also gives the best vertical picture (box, tree, TOWN HALL).
- A vertical frame is narrow: crowds must stand behind the action, not beside it.
