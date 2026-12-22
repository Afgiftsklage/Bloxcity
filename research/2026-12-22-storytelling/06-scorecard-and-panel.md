# 06. Did the scorecard and the new rules hold up? Two blind checks (22 Dec 2026)

Two checks were run the same night the rules were written. Both use Opus agents as readers, so they measure consistency and
taste on the page, not what the feed will do. Raw files: `/mnt/project-files/storytelling/` and the session's `blind/` and `panel/` packs
(scores copied below).

## Check 1: does the scorecard (version 1) tell our old hits from our old flops?

**Method.** 28 sister scripts were anonymised (random ids, titles kept, results removed) and scored by three independent readers
who saw only the scorecard and the scripts. 11 are hits (18.8-34.5K views, posted before 12 Dec), 5 are weak Shorts from the same
weeks (1.4-2.4K) with a script available, the rest have no usable result. AUC = the chance that a randomly picked hit outscores a
randomly picked weak one (0.5 = coin flip, 1.0 = perfect).

| Measure | AUC, hits vs weak | Note |
|---|---|---|
| Points total (P1-P8, 0-16) | 0.64 | modest |
| Number of gates passed | 0.78 | better than the points |
| The readers' own gut score (1-10), no card | 0.75 | as good as the card |
| G2 line 1 names a wrong | 0.91 | passes 61 % of hit readings, 0 % of weak ones |
| G3 one question | 0.87 | 97 % vs 47 % |
| G4 liar pays, nothing calm after | 0.83 | 82 % vs 20 % (readers disagreed on 11 of 28 scripts) |
| G1 viewer ahead by 5 s | 0.68 | passes only 36 % of hit readings and 0 % of weak ones |
| P1 recognition | 0.73 | |
| P4-P7 escalation, voices, economy, ending | 0.65-0.67 | |
| P2 picture, P8 reaction | 0.47-0.54 | no separation |
| P3 Bean acts | 0.35 | goes the other way: our hits are the ones where he only protests |
| G6 not the template | 0.18 | the template scripts *were* the hits |

- **The readers agree with each other:** rank correlation of the points totals 0.70-0.83 between pairs. All three agreed on G1 and
  G6 for 27 of 28 scripts, on G4 for only 17.
- **Top of the list is right:** the five highest-scoring scripts (cookies every night, secret chocolate, secret cookie, story WAY
  worse, blames everything) are all hits. **The rest is not:** three hits (last slice, gems, cat haircut) sit in the bottom six, and
  one weak Short (hidden presents) scores sixth.
- Points against average % viewed over the 21 scripts with data: rank correlation 0.42.

**What this means.**
1. The card is consistent between readers and good at picking the best few. It does not predict a hit, and a reader's gut did
   about as well. Use it to stop weak scripts and to make two readers talk about the same things, not to forecast views.
2. **"The viewer is ahead by 5 s" was over-claimed.** The audit that proposed it counted 11 of 11 hits; three blind readers
   applying it literally passed about 4 of 11, mostly because in many hits Bean sees the crime too and only Mom is fooled later.
   No weak script passed, so the direction holds, the timing does not. Reworded in STORY.md: the viewer is shown the truth before
   the character who will be fooled acts on the lie.
3. **"Bean acts" and "not the template" are bets about the future, not lessons from past views.** Past views reward the template.
   The case for changing it is the like and follow rates of the two Bean-plan Shorts, the decay of near-copies (31K, 24K, 19K),
   and platform rules on repetitive content. They stay in the rules as tests and policy, marked as such.
4. The gates were written from these same scripts, so even the good numbers are in-sample. Re-score after every 10 new Shorts.

**Card items the readers could not apply the same way** (fixed in version 2, STORY.md section 8): whether a warning ("Not the
CAT!") names a wrong; whether a follow line or a twist counts as "calm" after the verdict; where "copyable" starts; what a 1 means
on several points; word counts between the bands; three conditions bundled in one ending score.

## Check 2: are scripts written under the new rules better than our best old ones?

**Method.** Six writers (Opus) wrote 14 scripts under STORY.md and CHARACTERS.md: 8 sister, 2 town, 2 versions of Secret Puppy
Ep 5, 2 short gags. All 28 scripts (new plus 8 old sister hits, 3 old town, 2 old serial, 1 old gag) were rewritten by a separate
agent into one plain "what you see / what is said" format at the same level of detail, shuffled, and ranked by three blind readers
with no rulebook: a kid and teen lens, a parent and casual-scroller lens, and a hard-marking comedy editor.

**Sister scripts, combined order (rank by kids reader, parent reader, editor):**

| # | Script | Old/new | Ranks | Ending guessed at halfway (of 3 readers) |
|---|---|---|---|---|
| 1 | Tells Mom the story WAY worse | old (33.7K) | 2, 3, 2 | 0 |
| 2 | Steals your SEAT every single time (Bean's plan) | **new** | 1, 1, 7 | 0 |
| 3 | Mom's SECRET chocolate | old (34.5K) | 4, 4, 1 | 0 |
| 4 | Mom throws away your drawings (Mom on trial) | **new** | 10, 2, 4 | 0 |
| 5 | Mom's SECRET ice cream | old (27.2K) | 8, 7, 3 | 2 |
| 6 | Secret cookie (POV) | old (29.4K) | 7, 8, 5 | 0 |
| 7 | Makes your room SMALLER every night | **new** | 5, 10, 6 | 1 |
| 8 | Calls DIBS on everything | **new** | 3, 12, 8 | 0 |
| 9 | Mom is home in 30 SECONDS | **new** | 6, 5, 15 | 0 |
| 10 | Gives the CAT a haircut | old (24.3K) | 9, 9, 9 | 3 |
| 11 | Won't put her laundry away (the lie Mom agrees with) | **new** | 14, 6, 13 | 0 |
| 12 | Eats your LAST SLICE | old (21.2K) | 12, 15, 10 | 3 |
| 12 | Blames the broken ornament on you | old (30.4K) | 11, 14, 12 | 3 |
| 14 | Lies FOR you (the rescue) | **new** | 13, 13, 14 | 0 |
| 15 | Draws on the WALL | old (31.5K) | 15, 16, 11 | 3 |
| 16 | Won't let the SUN go down | **new** | 16, 11, 16 | 1 |

- **As a group the new scripts are not better than our eight best: mean rank 8.8 against 8.2.** They are fresher (editor's
  freshness 7.3 against 4.1) and far less predictable (the ending was guessed at halfway in 2 of 24 readings against 14 of 24),
  but harder to produce (5.0 against 7.4) and half of them failed in new ways.
- **The split inside our old hits is the clearest result.** The five that use the blame-and-brag template rank 10.7 on average;
  the three that don't (story WAY worse, chocolate, secret cookie) rank 4.0 and are also our top two by views. All three readers,
  unprompted, described the template scripts as one video.
- **Four new scripts land in the top half and beat every template script:** Bean's plan (seat), Mom on trial (drawings), room
  smaller, dibs. Three of the four have Bean or the kids causing the win.
- **How the new ones failed** (the readers' words, condensed): two or three endings stacked after the biggest laugh; a rule or a
  count the viewer has to track; a turn that rests on a quiet look the rig and the voices can't deliver; crowds and changing props
  that cost more than they return; and "Relax." and "Interesting." in nearly every script, a new tic after one night.
- **What the winners share, old and new:** one piece of visible evidence a viewer follows at a glance (the icicle, the breath
  cloud, one drop, the note on his back, the toots), and an adult who is caught or plays along instead of being fooled.

**Town.** The new town scripts did not beat the old ones on the page: "When the Bell Rings" was ranked first by two of three
readers. The bell is also the Short that got 67 % viewed in real life, so this panel cannot stand in for the feed on town stories.
Both new scripts were marked down for a rule that takes several beats to explain.

**Serial.** The trouble-first version of Secret Puppy Ep 5 beat the recap-first version of the same episode for all three readers,
and beat both old episodes for two of three. Each reader named the three recap beats as the place they would swipe.

**Gags.** "When Mom counts to THREE" ("I've never gotten this FAR") was first for two of three readers.

## What changed in the rules because of these checks
1. Rule 1 reworded (truth shown before the fooled character acts on it; "by 5 s" is the aim, not the test).
2. "Flip it or get out" became "**one** flip, then out": stop at the biggest laugh.
3. New rule: **followable at a glance.** One visible piece of evidence carries the story; nothing to count, track or remember.
4. New rule: every turn is **an action with an object**, never a look or a tone.
5. Signature words are rationed: one per character per script, and not in back-to-back Shorts.
6. The scorecard dropped "Bean acts" and "reaction" as points (kept as tests), added "readable at a glance" and "producible",
   and its definitions were tightened where readers disagreed.

## Limits
- The readers are language models reading beat lists. They cannot hear a voice or see a frame, and they ranked two real 30K hits
  (wall, ornament) near the bottom. Treat the panel as a filter for confusion, predictability and sameness, which it found
  consistently, and not as a forecast.
- One night, one batch, no repeat run. The writers and the readers are the same model family.
- Nothing here has been posted. The only real test is the next uploads, read on the measures in STORY.md section 10.
