# Making of kg — "Kindness Grows 🐹" (Dec 12 2026)

Video 3 of 3 in Mads' narrated-run test ("Lets try 3 videos with the narrated run, fastened speech and longer").
Brief from the coordinator: 110-150 s, about 4 words/s with no time-stretching, a first-person kid narrator (a deliberate exception to the
external-narrator rule), the rule and its consequence in line 1, a re-hook at 45-55 %, a twist won by the rule's exact wording, three clues
re-read at the twist, and a last line that echoes line 1.

## Result
- 112.0 s, 28 lines, 429 spoken words over 104.7 s of speech: about **4.1 words/s (245 wpm)**.
- Re-hook (L15, "the mayor's dog has never grown… that's IMPOSSIBLE") at 56.8 s = 51 %.
- 23 camera takes in 12 town places (22 cuts, each one a change of place or time). Inside a place the camera hands over with moves.
- Camera check OK, mix check passed (worst word margin 7.5 dB), overlap check clean after fixes.

## How the fast voice was made (the main lesson)
- eleven_v4 has no speed control. Its tags ([fast-paced]) gave only about 2.9 words/s, and closing the pauses brought it to about 3.2.
- So Bean's lines were re-read on **eleven_multilingual_v2 with voice_settings.speed 1.2** (its maximum). The twist lines L18, L19 and L28 use 1.0-1.05.
- Then `tools/tighten-voices.py` (new) closes silences inside each take. It shortens gaps over 0.13 s to 0.11 s at sentence breaks and to
  0.07 s elsewhere, with 5 ms crossfades. Lines with `keep_pauses` keep up to 0.35 s. There is no time-stretch. It also remaps the
  ElevenLabs word timings into words.json, so no pocketsphinx alignment was needed.
- Credits: about 2,600 (the v4 set about 1,550, the v2 re-read about 1,000, tests about 150).

## Cast
- Bean (narrator): Liam TX3LPaxmHKxFdv7VOQHJ, +3.5 semitones, v2 at speed 1.2.
- Dottie: Jessica cgSgspJ2msm6clMCkdW9, +3, v4.
- The mayor: **Callum N2lVS1w4EtoT3dr4eOWO**, 0 semitones, v4 (a new voice for the town mayor).

## New assets
- `blender/library/pets.py`: Nugget the hamster (blinks, puffs his cheeks, opens his jaw, cries), a goldfish and a turtle. All are built at
  "size one" and scaled up in three.js.
- Code-built in shots.js: an above-ground pool, the vet's ladder, a sock, the treat jar, a size chart, a garden table with a teacup, a
  bouncy castle, a party hat, tears and the convertible (the library car with its cabin hidden).

## Things to listen to before posting
1. The narrator's consistency: v2 at speed 1.2 sounds a little different from the v4 character lines. Check that the joins sound like one boy.
2. The mayor's new voice (Callum) on L13, L22, L24 and L26.
3. L26 "NEW RULE! Giant pets are WELCOME!": check that it is loud and happy, with no odd laugh.
4. The overall pace. This is the fastest read we've made. Check that no word gets swallowed, especially in L05 and L10 (the lists of sizes).

## What went wrong / lessons
- A seg aimed at a character by name (`{ on: 'bean' }`) right at a snap gets a 4,000°/s "whip". Snap characters 0.3 s before the seg starts.
- In the town, street lamps sit at x = 0, ±10 and ±26 on the south sidewalk (z 3), and trees at ±5 (z 3.7). Pick houses away from them (x 13 here).
- A 9:16 frame can't show something 20 m wide. "Hiding behind the town hall" reads better as a hamster wider than the hall, peeking its
  eyes and ears over the roof.
- `prim('cone')` doesn't exist. Use `cyl` with a top radius of ~0.
- Preflight estimates line lengths from text, so at 4 words/s it wrongly flags long lines. Trust the real voice lengths.
