# Making of dec14 — "When your sister EXPOSES the crypto bro" (Sister Stories #18)

## Why this episode
Mads (10 Dec, right after dec12): "the big brother getting exposed as a crypto bro by his sister on SoMe ... none of it is real or leased". Second older-audience test after the teen phone Short, same blame/expose + pride-trap skeleton.

## Story
Frame 1 is Tyler's own stream (LIVE · 3 viewers): shades at night, gold chain, "What's up, MILLIONAIRES!", Jade peeking behind him with her phone up.
She goes live too and takes him apart: the chain's price tag ($4.99 PARTY SHOP), the "penthouse" roller banner snaps down onto Mom's laundry rack,
[REHOOK] his viewer count explodes 3 -> 4,812 with laughing faces (her stream found him), pride trap "Show them your crypto WALLET, big shot" -> "Look at these GAINS!" -> $3.12 (▼99.7 %),
"...Oops." (shades slide down his nose), Mom from the door: "The RENTAL shop called. They want the SUNGLASSES back!", Jade on her own stream: "BUSTED." + send line.
Loop: Tyler puts on a SECOND pair of shades and goes live again -> frame 1.

## Cast and voices
- Tyler (new): lib/char_town_teen at 1.16, Hat + Headphones hidden, dark hair, black dome cap with a gold plate, black hoodie, sunglasses (code prims), chain + medallion + tag on the torso.
  Voice Michael Dalton QZ1okeFI43NQd6lXAzQ5 (pro library, young American male lead), pitch +1. 3-6 kHz share -6 to -11 dB (dec12's approved takes: -12 to -20), so clear, not muffled.
- Jade: as dec12 (Laura FGY2WhTYpPnrIDTdsKH5 +1.5). Mom: Sarah +1.5, only the last word.
- Both kids use the same GLB: setup() clones every material so Tyler's colours never bleed into Jade's.
- 15 takes, ~433 credits. L12 raw trimmed (1.4 s of a sound before "oops"; untrimmed copy in voices_untrimmed/).
- words.json built from ElevenLabs' own word timings (shifted by the trimmed lead silence) instead of pocketsphinx.

## New in the engine
- Remotion card style `live`: red LIVE pill, viewer count (can count up with a pop), @handle, chat lines, emoji flood.
- Stream POV beats hide the tripod/ring rig (the rig is the camera).

## Motion (Mads' dec12 notes)
One shot per beat (17 shots, avg ~2.9 s), eased moves, no per-frame jitter, bendy rig everywhere.

## Lessons
- Camera specs resolve at the shot's start: pre-turn characters (Jade's selfie turn, Tyler's turn back from the laundry) or the camera lands behind them.
- Mom (1.65) at 1.75 m with an explicit camera still fills the frame; use `on: 'mom'` with dist ~1.25.
- The floor lamp by the door sits right in front of Mom at some yaws.

## Listen before posting
L01 (Tyler's hype hook, new voice), L07 (nervous "heh"), L12 "...oops", L14 giggle + "busted", L15 send line (starts with a quiet giggle).
