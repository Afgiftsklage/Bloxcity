# 01. Sister Stories script audit (22 Dec 2026)

What in the writing separates our best sister Shorts from the weak ones, and where the best ones leave reactions on the table.

**How to read the evidence.** `[data: ours]` = performance.csv, script.json, or the timeline.json of each episode (exact beat times, read from the repo branches). `[recovered]` = read off the burned-in captions of the published video. `[judgement]` = mine. "Pattern in n of m" is a count, not a cause. The hit group is 11 videos and the same-period weak group is 6, so nothing here is proven.

**Three scripts were missing and are now recovered.** "cookies EVERY night", "blames EVERYTHING" and "eats your hidden cake" have no script in the corpus. I read them from the captions in `/mnt/project-files/compilations/compilation-01-master.mp4` at 4 frames a second. Words in [brackets] are ones I inferred because the caption fell between two sampled frames. Transcripts are in Appendix A. This matters: cookies has the best like rate of all our hits.

**Groups**
- **Hits (11):** cookies, ep06, blames, ep09, dec02b, dec02c, dec03b, dec06, dec08, dec09b, dec11. dec09b has 18,817 views, just under the 19K line; I count it as a hit.
- **Weak, same period (6):** ep04, ep07, hidden cake, dec03, dec07, dec10.
- **Middle (2):** ep01 (14.2K), ep05 (13.7K). Kept apart; they are useful as a control.
- **Later, unreliable views (3):** dec12, dec14, dec17. Judge these on % viewed only.
- **No results (7):** ep08 (not in performance.csv), dec18, dec18b, dec23, dec24, dec24b, dec25. Writing only.

---

## 1. The table

### 1a. Premise and opening

Size: H = household mishap, H+ = household mishap with impossible pictures inside it, B = "how is that possible". "Viewer ahead" = the viewer knows the truth before the character who is being fooled.

| Script | Premise in one sentence | Type | Size | First spoken line (who) | Truth/incident on screen | Viewer ahead? |
|---|---|---|---|---|---|---|
| **cookies** [recovered] | Bean booby-traps his cookies with hot sauce to catch his thieving sister, but Mom ate one too | steal + revenge | H | "My sister steals my cookies EVERY SINGLE NIGHT." (Bean) | ~7 s, the hot sauce | Yes, over Dottie |
| **ep06** | Bean ate his sister's secret cookie and fakes a new one from a coaster | secret food, Bean guilty | H | "I ate my sister's SECRET cookie... and she wakes up at 3 AM." (Bean) | 0 s said, 4.7 s shown | Yes, over Dottie |
| **blames** [recovered] | A banned pillow fight breaks Mom's vase and Dottie hands Bean the pieces | blame | H | "Mom said NO pillow fights after bedtime." (Bean) | ~16 s crash | Yes, over Mom |
| **ep09** | Dottie's pillow breaks Mom's ornament and she blames Bean for ducking | blame | H | "Dottie, NO! Not near Mom's ornament!" (Bean) | 4.5-6 s | Yes, over Mom |
| **dec02b** | One drop of cocoa becomes a flood, a fire and a shark in Dottie's telling | blame by exaggeration | H+ | "MOOOM! Bean FLOODED the living room!" (Dottie) | ~2-4 s, one drop | Yes, over Mom |
| **dec02c** | Mom's chocolate is gone and everybody has to breathe on her | secret food + blame | H | "WHO ate my SECRET chocolate?!" (Mom) | ~2.4 s, Dottie's face | Yes about Dottie, no about Bean |
| **dec03b** | Dottie is frozen solid and still blames Bean for the ice cream | secret food + blame | H | "WHO ate my SECRET ice cream?!" (Mom) | 2.4 s, icicle | Yes, over Mom |
| **dec06** | Dottie draws on the wall, throws Bean the marker and blames him | blame | H | "Dottie, NO! Not on the WALL!" (Bean) | 0 s | Yes, over Mom |
| **dec08** | Dottie shaves the cat and hands Bean the trimmer | blame | H | "Dottie, NO! Not the CAT!" (Bean) | 0 s | Yes, over Mom |
| **dec09b** | Dottie buys a million gems and hands Bean the phone | blame | H | "Dottie, NO! Not Mom's PHONE!" (Bean) | 0-7 s | Yes, over Mom |
| **dec11** | Dottie eats Bean's slice, blames the cat, then Bean | steal + blame | H | "Dottie! Don't touch my PIZZA!" (Bean) | 0-4 s | Yes, over Bean and Mom |
| *ep01* | Bean sneaks cake and a blanket monster stops him | impostor | H | "My sister says... NEVER touch the cake at 3 AM." (Bean) | 34.7 s reveal | No, a mystery |
| *ep05* | Bean games at 3 AM and a blanket ghost joins | impostor | H | "Mom said NO video games after bedtime... so I'm playing at 3 AM." (Bean) | 38.2 s reveal | No, a mystery |
| ep04 | Bean waits for the Tooth Fairy, who is Dottie | impostor | H | "My tooth fell out... so tonight, I'm catching the TOOTH FAIRY." (Bean) | 30.6 s reveal | No, a mystery |
| ep07 | The kids shake hidden presents and one shakes back | other (shared mischief) | H | "Bean! I found the hidden PRESENTS!" (Dottie) | 22.8 s | No |
| hidden cake [recovered] | Bean's cake is gone and the kitchen table is chewing | impostor | H | "I hid the LAST slice [of] cake in [the] fridge, and at 3 AM it's MINE." (Bean) | ~34 s reveal | No, a mystery |
| dec03 | Dottie emptied the advent calendar but door 24 has a lock | other (mystery object) | H | "Dottie! It's only December THIRD!" (Bean) | 0 s; Dottie confesses at 2.7 s | No |
| dec07 | A roast battle where the loser does the dishes | other (contest) | H | "Dottie and Bean had ONE rule. The LOSER..." (Narrator) | n/a | No |
| dec10 | Bean trains 30 days and loses to Grandma's finger | other, wordless | H | none | 0 s | No |
| dec12 | Jade breaks the mirror while filming and blames Bean | blame | H | "Jade! WATCH OUT! Mom's MIRROR!" (Bean) | 2.9 s | Yes, over Mom |
| dec14 | A sister exposes her fake-rich brother on stream | other (expose) | H | "What's up, MILLIONAIRES! TEN GRAND on crypto today!" (Tyler) | 9.8 s | Partly |
| dec17 | Dottie drinks Mom's cocoa and plants the mug on Bean | secret food + blame | H | "Dottie! That's Mom's SECRET hot cocoa!" (Bean) | 0 s | Yes, over Mom |
| ep08 | Dottie reads Santa a list of Bean's crimes | snitch | H | "Santa! I wrote down EVERYTHING Bean did!" (Dottie) | 0 s | No |
| dec18 | Dottie pins the candy on a sleeping dog | blame | H | "Dottie! Mom's SECRET candy?!" (Bean) | 0-8 s | Yes |
| dec18b | Dottie lists Bean for sale online | other (steal + blame) | **B** | "Dottie! Why does my picture say FOR SALE?!" (Bean) | 0 s | Yes |
| dec23 | Dottie swaps the present tags | steal + blame | H | "Dottie! That's MY present!" (Bean) | 0-7 s | Yes |
| dec24 | Dottie ate the candy canes and stuffs Bean's stocking | secret food + blame | H | "Dottie! You ate ALL the candy canes!" (Bean) | 0 s | Yes |
| dec24b | Dottie drank Santa's milk and gives Bean the glass | secret food + blame | H | "Dottie! That's SANTA'S milk!" (Bean) | 0 s | Yes |
| dec25 | Dottie breaks Bean's new robot and gives him the arm | blame | H | "Dottie! That's MY new robot!" (Bean) | 0 s | Yes |

### 1b. Structure and results

Lines and words are counted from the captions. "Loops" (closed problem->payoff) is my count and could be off by one. "After payoff" = seconds from the end of the confession/reveal (incl. "Oops") to the end. Mid re-hook = what plays at 45-55 %.

| Script | Lines / words | Longest line (words) | Mid re-hook | Loops | Trap | Line that pays off | After payoff | Ending | Who wins | Views | % viewed | Like % | Subs /1K | Com. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cookies | 13 / ~64 | ~10 | "Mmm... wait... why is it warm?" -> "HOT!" | 4 | Bean's prank | "GOTCHA! That's for stealing my cookies!" (~32 s); then red-faced Mom (~43 s) | ~23 s / ~10 s after Mom | Mom secretly likes them: "Make more." | Bean, then everyone | 30,280 | 98.9 | **1.58** | **3.70** | 5 |
| ep06 | 15 / 77 | 13 | "Then why are your hands covered in MARKER?" | 3 | Wrong victim: it was Mom's | "Mine." | 7.6 s | chase, then Mom: "Hmm... extra crunchy." | Mom | 29,379 | 95.2 | **1.30** | **3.57** | 0 |
| blames | 13 / ~60 | ~9 | "Well, YOU DUCKED!" / "Because you THREW it!" | 5 | Reward: "Whoever broke it gets the LAST slice of cake." | "ME! I did it!" (~45 s) | ~15 s | Bean breaks a plate and blames Dottie | Bean, then reversed | 22,521 | 96.9 | 0.79 | 1.73 | 3 |
| ep09 | 18 / 74 | 6 | fake tears, Bean sent to his room | 2 | Pride: "who can throw THAT far?" | "ME! I'm the best thrower EVER!" | 7.8 s | Mom makes the same mistake; loop | Bean, then nobody | 30,444 | 97.8 | 0.98 | 2.14 | 2 |
| dec02b | 16 / 78 | 10 | "A SHARK?!" | 4 | Pride: "who saved everyone from the SHARK?" | "ME! It was THIS big!" | 4.6 s | the lie comes true; loop | Bean's point, but he is blamed again | 33,733 | 98.0 | 1.01 | 2.96 | 7 |
| dec02c | 16 / **47** | 6 | "Mm-mm!" / "Dottie. BREATHE." | 3 | Physical test: breathe on me | "HAAAAAAH!" / "That was BEAN'S breath." | 13.2 s | Mom catches Bean too | Nobody | **34,497** | **109.0** | 1.06 | 2.32 | 7 |
| dec03b | 16 / 79 | 11 | the trap line, then the brag | 4 | Pride: "a real CHAMPION" | "In TEN seconds! I'm the FASTEST..." | 14.7 s | Mom caught too, Dottie has the last word | **Dottie** | 27,183 | 100.9 | **0.40** | **0.66** | 2 |
| dec06 | 16 / 70 | 9 | "Missed a spot." -> "Hm. Wait." | 2 | Pride: "the BEST drawing I've ever seen" | "Thank you! I worked SO hard on it!" | 6.2 s | fitting sentence, "...one more." | Bean / Mom | 31,459 | 100.1 | 1.02 | 1.78 | 1 |
| dec08 | 16 / 74 | 8 | punishment, "Bye bye, video games" | 2 | Know-it-all: "did you use my KITCHEN scissors?" | "Ugh. It was DAD'S beard trimmer, obviously." | 6.4 s | "Dottie. Room. NOW." (5.1 s beat) | Mom | 24,323 | **85.8** | 0.96 | 2.18 | 1 |
| dec09b | 18 / 84 | 9 | "A WEEK?!" "Bye-bye, screens!" | 2 | Pride: "NOBODY beats the dragon boss" | "I DID! FIRST try!" | 7.7 s | "NO screens for a MONTH." "A MONTH?!" | Mom | 18,817 | **87.9** | 0.81 | 1.70 | 3 |
| dec11 | 18 / 81 | 10 | "Mmm. So good." -> "I made that slice SPECIAL" | 3 | Pride + hidden knowledge | "Easy! A pepperoni SMILEY face!" | 9.3 s | send line, hand creeps back | Bean | 21,172 | 104.5 | **0.52** | 1.98 | 2 |
| *ep01* | 16 / 86 | 12 | "why does the monster sound like DOTTIE?" | 2 | Mom overhears | "Tell Mom... WHAT?" | 4.1 s | scream, RUN | Mom | 14,168 | 92.9 | 0.78 | 0.99 | 0 |
| *ep05* | 18 / 108 | 13 | "why does the ghost wear DOTTIE'S fuzzy socks?" | 3 | Mom joins | "Player three... has joined." | 5.8 s | Mom: "Finally... my turn." | Mom | 13,733 | 91.5 | 0.92 | 2.11 | 0 |
| ep04 | 15 / 84 | 11 | "why is the fairy wearing DOTTIE'S pajamas?" | 2 | Mom overhears | "Rich from... WHAT?" | 4.0 s | scream, RUN | Mom | 1,395 | 70.5 | 1.36* | 3.58* | 0 |
| ep07 | 16 / 66 | 7 | "presents don't shake BACK" | 3 | Mom's own plan | "Ho. Ho. Ho." | 6.5 s | "they NEVER find the real presents" | Mom | 2,391 | 82.5 | 1.09* | 1.67* | 0 |
| hidden cake | ~18 / ~90 | ~12 | "why does the monster wear DOTTIE'S bunny slippers?" | 3 | Mom walks in | "Baking at 3 AM?" (~57 s) | ~10 s | Mom: "the REAL fridge monster thanks you" | Mom | 1,420 | 60.6 | 1.13* | 2.11* | 0 |
| dec03 | 14 / 54 | 6 | "Wait... is that a LOCK?" | 3 | Mom's own plan | "Moms ALWAYS find it first." | 6.2 s | "who ate the other twenty-three?" | Mom | 2,442 | 87.4 | 0.70* | 0.41* | 0 |
| dec07 | 15 / 112 | 17 | "Not ANYMORE." / "Bean had NOTHING left." | 4 | Her own rule | "I changed BOTH your DIAPERS." | 10.6 s | "NEW rule!" loop | Mom | 1,796 | 74.0 | 0.89* | 2.23* | 0 |
| dec10 | 0 / 0 | 0 | Grandma tags in | 2 | none | one finger | 3 s | loop | Grandma | 1,567 | 112.2 | 0.45* | 0.64* | 0 |
| dec12 | 16 / 75 | 8 | "Why is your PHONE on the shelf?" | 2 | Pride + recorded evidence | replay: "YOU'RE getting blamed for this." | 8.3 s | "Follow for more!" | Mom | 1,319 | 77.5 | 1.52* | 2.27* | 0 |
| dec14 | 15 / 85 | 10 | "why is my chat LAUGHING?" | 4 | Pride + evidence | "Three dollars... and TWELVE CENTS." | 14.1 s | send line | Jade | 1,559 | 73.1 | 1.28* | 1.28* | 1 |
| dec17 | 17 / 73 | 7 | "...What mustache?" | 4 | Pride: "NOBODY could guess" | "EASY! Cinnamon, THREE marshmallows..." | 6.0 s | "you missed a SPOT", follow line | Mom | 4,598 | 90.3 | 0.30 | 0.87 | 0 |
| ep08 | 17 / 79 | 9 | "That was OUR secret!" | 4 | Santa snitches on Mom | "...It was Bean." | 5.2 s | "Santa... I have a list TOO." | Mom | - | - | - | - | - |
| dec18 | 16 / 69 | 7 | "Good boy." -> "a little STAR?" | 2 | Pride | "I'M the star-folding CHAMPION!" | 9.2 s | follow line | the dog | - | - | - | - | - |
| dec18b | 17 / 81 | 8 | "He wants a NEW family!" | 4 | Pride | "I used the SPARKLE filter!" | 7.7 s | question to viewer | Mom | - | - | - | - | - |
| dec23 | 16 / 84 | 9 | "Enjoy your SOCKS." -> "still WET" | 2 | Pride | "I ALWAYS dot my i's with a HEART!" | 8.0 s | gloat returned, send line | Mom/Bean | - | - | - | - | - |
| dec24 | 19 / 90 | 10 | "NO! Check EVERYWHERE!" -> his stocking | 4 | Greed: "gets a WISH" | "ME! I ate all TWELVE!" | 5.8 s | "Nice hair CLIP.", follow | Mom | - | - | - | - | - |
| dec24b | 19 / 94 | 9 | "Her face is CLEAN." | 4 | Pride | "I did it in FIVE seconds!" | 10.4 s | "You're ALLERGIC.", send line | Mom | - | - | - | - | - |
| dec25 | 19 / 86 | 8 | "You're HOLDING the arm." | 4 | Pride | "I did it with ONE hand!" | 7.1 s | "Then you can FIX it.", follow | Mom | - | - | - | - | - |

\* Under 2.5K views (or posted after 11 Dec): the rate rests on 7-26 likes. Do not compare it with the hits.

---

## 2. Findings, ranked by how much they should change the next script

### F1. In every hit the viewer is ahead of a character. In every same-period weak one, nobody is being fooled in front of us. (11 of 11 vs 0 of 6)
**The cleanest split in the whole set.** [data: ours, scripts]
- Hits: we saw the icicle ("I'm N-N-NOT shivering!"), the one drop ("It was ONE drop!"), the thrown marker ("She THREW it at me!"), the hot sauce ("I made them EXTRA spicy"), the coaster ("Why does my cookie taste like a TABLE?").
- Weak ones hide the answer (ep04, hidden cake: who is in the costume; dec03: what is behind the lock; ep07: what is in the box) or have no lie at all (dec07, dec10). dec03 throws its lie away in the second line: "I got hungry."
- The middle group fits. ep01 and ep05 are mysteries too and landed at half the hits' level (14.2K, 13.7K).
- **Contradicts:** dec12 has the viewer ahead, a frame-up and a pride trap, and was watched only 77.5 % (views unusable). So this looks necessary, not sufficient. dec12 also changed the sister and the world, which I can't separate.
- **Rule:** by 5 s the viewer must hold one fact a character on screen does not have, and that character must say something wrong about it out loud.

### F2. The two hits where BEAN has a plan have the two best like rates and the two best follow rates. (2 of 2, top 2 of 11)
[data: ours] Cookies 1.58 % likes, 3.70 follows per 1,000 views. ep06 1.30 % and 3.57. The other nine: 0.40-1.06 % likes, 0.66-2.96 follows.
- In cookies he sets a trap: "So tonight, I made them EXTRA spicy." In ep06 he forges evidence: "Brown coaster... marker chips... PERFECT."
- In the eight scripted blame hits (ep09, dec02b, dec02c, dec03b, dec06, dec08, dec09b, dec11) Bean has 36 lines and **zero plans**. Six are "BUSTED!", six are warnings ("Dottie, NO!", "Don't touch my PIZZA!"), most of the rest are protests. Mom does all the winning.
- We stopped writing the plan version after 1 Dec. Nobody chose to; the blame template took over.
- **Contradicts / caution:** two scripts only. Blames has Bean frame Dottie at the very end ("MOM! DOTTIE DID IT!") and sits at 0.79 % and 1.73. Bean also narrates in first person in both, so "Bean has a plan" and "Bean talks to us" can't be told apart. ep04, where he sets a trap for the fairy, has a high follow rate too (3.58 per 1K) but from 5 follows.
- **Rule to test:** in at least every other script Bean, not Mom, builds the trap. Mom may still spring it.

### F3. What the tail contains matters; how long it is does not. (7 of 7 reversal endings at 95 %+)
[data: ours] This contradicts "end within about 2 s of BUSTED" (30K study, change 3).
- The two longest tails among the scripted hits belong to dec03b (14.7 s after the payoff, 100.9 % viewed) and dec02c (13.2 s, **109.0 %**, our best). Cookies runs ~10 s after its last twist and ~23 s after the first (98.9 %), blames ~15 s (96.9 %).
- The two lowest hits have short tails: dec08 6.4 s (85.8 %), dec09b 7.7 s (87.9 %).
- **All seven hits whose tail brings a new reversal were watched 95-109 %:** Mom ate one too (cookies), it was Mom's cookie (ep06), Bean frames Dottie (blames), Mom hits the tree (ep09), the lie comes true (dec02b), Bean ate the backup (dec02c), Mom gets brain freeze (dec03b).
- The four without a reversal: dec11 104.5 %, dec06 100.1 %, dec09b 87.9 %, dec08 85.8 %. The two that dip end on a plain sentence: "Dottie. Room. NOW." is one 5.1 s beat, and "NO screens for a MONTH." / "A MONTH?!" repeats a joke from the middle.
- dec06 survives because its sentence is a joke with a point: "Great. Then the ARTIST can clean it." dec11 gives Bean a new slice.
- **Contradicts:** dec11 and dec06 did fine without a reversal, so it is 7 of 7 with, 2 of 4 without. dec08 and dec09b are also near-copies of dec06 (F5), a second possible reason.
- **Rule:** after the confession, either flip who is guilty or end. Never spend a beat on a bare punishment.

### F4. The first line of a hit names a wrong done to somebody. (10 of 11 hits, 0 of 6 weak)
- Hits: "WHO ate my SECRET chocolate?!", "Dottie, NO! Not the CAT!", "My sister steals my cookies EVERY SINGLE NIGHT.", "I ate my sister's SECRET cookie..." Verb, victim or owner, and object in one breath.
- Exception: blames opens on a broken rule, "Mom said NO pillow fights after bedtime."
- Weak: "My tooth fell out... so tonight, I'm catching the TOOTH FAIRY." (a plan, no wrong). "Bean! I found the hidden PRESENTS!" (good news). "Dottie! It's only December THIRD!" (you must know what an advent calendar is and work out the crime). "Dottie and Bean had ONE rule..." (a setup, 15 words, 5.2 s).
- What does **not** separate them: shouting (dec03 shouts), who speaks (hits open with Bean 8, Mom 2, Dottie 1), first person vs dialogue (three hits, two weak and both middle ones open in first person).
- Stayed-to-watch, where we have it [data: PUBLISHING.md, test log]: cat 83.8 %, blames 82.4 %, cookies 81.8 %, ep01 80.5 %, dec02b 78.4 %, dec09b 76.5 %; hidden cake 58.3 %, ep07 51.9 % (ep07 also had a title card). The cat Short has the best hook and the worst % viewed of the hits: its first line works, its script sags.
- **Rule:** line 1 = [who] did [wrong verb] to [someone's thing], 9 words or fewer, no knowledge needed.

### F5. We now have one script with the nouns changed. (15 of 26 scripts share the same ending words)
Details in section 3. The warning that matters: **dec06, dec08 and dec09b are the same script almost line for line**, posted 6, 8 and 9 Dec. Views went 31.5K, 24.3K, 18.8K and % viewed went 100.1, 85.8, 87.9. That is a pattern in 3 of 3, but length also grew (40, 46, 51 s), and 99.7 % of viewers don't follow us, so "viewers were bored of it" is a guess.
- The same thing happened earlier with the impostor template: ep01 14.2K, ep05 13.7K, hidden cake 1.4K, ep04 1.4K, in posting order, same skeleton each time ("Wait... why does the [monster] wear DOTTIE'S [slippers]?" / "Uh... hi! I was just..." / "Shh!... if you don't tell Mom" / "Deal!" / "RUN!").
- **dec24, dec24b and dec25 are again one script** (lie, silly lie, "MOM!", evidence slipped to Bean, sob, "NO! Look!", Bean holds it, whispered "Merry Christmas, Bean" / "Merry Christmas Eve, Bean" / "Best Christmas EVER", trap, brag, Oops, BUSTED). They go out within two days.

### F6. Somebody innocent being blamed is the usual engine, but not the only one. (9 of 11 hits, 0 of 6 weak)
- Blame drives ep09, dec02b, dec02c, dec03b, dec06, dec08, dec09b, dec11, blames. Not cookies (theft and revenge) or ep06 (Bean is guilty), which have the best like rates.
- ep07 has one blame line at 31 s ("It was BEAN! He MADE me!") and dec03 hints at one in its last line. Too late to count.
- Food alone explains nothing: five hits are about food, and so are two weak ones (hidden cake, dec03).
- **Rule:** pick the engine (blame, revenge, cover-up) before the object. A new object is not a new story.

### F7. Fewer words go with better numbers, weakly.
dec02c is our best Short on views and % viewed (dec10, wordless, aside) and has the fewest words (47) and the slowest talk (1.2 words a second). Among the 11 hits, words vs % viewed correlates at -0.47 and words vs views at -0.45. With 11 points that is a hint. dec11 (81 words, 104.5 %) and dec03b (79, 100.9 %) contradict it, and dec03 had only 54 words and failed.
- What dec02c does with the room: the trap is something people **do** ("Everybody BREATHE on me"). Four of its 16 lines are sounds.
- **Rule:** aim for 50-70 words. The trap should be an action at least one time in three.

### F8. The pride trap is not what makes a hit. (7 of 11 hits; also in every flop after 11 Dec)
- Hits with pride bait: ep09, dec02b, dec03b, dec06, dec09b, dec11, plus dec08's know-it-all version. Average 26.7K.
- Hits with another device: dec02c (breath test), cookies (chili), ep06 (wrong victim), blames (cake as reward). Average 29.2K.
- dec12, dec14 and dec17 all used pride bait.
- 14 of our 29 scripts use it, including 8 of the last 9 written.

### What does NOT separate hits from weak ones (don't write rules from these)
| Feature | Hits | Weak, same period |
|---|---|---|
| Household-sized premise | 11 of 11 | 6 of 6 |
| Number of words | 47-84 | 54-112 (and 0) |
| Closed loops | 2-5 | 2-4 |
| A strong question at 45-55 % | most | yes: "presents don't shake BACK" (51 %), "is that a LOCK?" (53 %) are two of our best |
| Mom is clever at the end | 9 of 11 | 5 of 6 |
| Loop or button ending | all | all |

**Bigger premise is untested.** dec18b (sells Bean online) is the only "how is that possible" script and it was never shown. The nearest evidence is dec02b: a tiny premise with impossible pictures inside it (toaster fire, shark) came second on views (33.7K), third on follows, and tied for most comments (7). That supports "small crime, impossible telling" more than "impossible crime". One video.

---

## 3. Template fatigue

### The recurring skeleton (dec06, dec08, dec09b, then dec11, dec12, dec17-dec25)
1. Bean shouts Dottie's name and the object. 2. Dottie smug. 3. The evidence goes into Bean's hands. 4. Mom: "WHO/WHAT...?!" 5. "Bean did it! He's HOLDING it!" 6. Bean protests. 7. Fake sob. 8. Mom punishes Bean. 9. Dottie whispers a gloat. 10. Mom: "Hmm." 11. "Whoever / Only / Nobody..." 12. Brag. 13. "...Oops." 14. "BUSTED!" 15. Sentence. 16. Follow or send line, Dottie's hand creeps back.

Side by side:

| Beat | dec06 wall | dec08 cat | dec09b gems |
|---|---|---|---|
| 1 | "Dottie, NO! Not on the WALL!" | "Dottie, NO! Not the CAT!" | "Dottie, NO! Not Mom's PHONE!" |
| 3 | "Here. CATCH!" | "Here. Hold this." | "Here. HOLD this." |
| 5 | "Bean did it! He's HOLDING the marker!" | "Bean did it! He's still HOLDING it!" | "BEAN did it! He's HOLDING it!" |
| 6 | "She THREW it at me!" | "She just GAVE it to me!" | "She just GAVE it to me!" |
| 7 | "I tried to STOP him, Mom!" | "I tried to STOP him, Mommy!" | "I don't even KNOW how to play..." |
| 9 | "Missed a spot." | "Bye bye, video games." | "Bye-bye, screens!" |

### Counts (26 corpus scripts)
| Element | Scripts |
|---|---|
| "...Oops." | 15: ep09, dec03b, dec06, dec08, dec09b, dec11, and all nine from dec12 to dec25 |
| "BUSTED!" | the same 15 |
| Fake crying | 13 |
| "Bean did it / broke it" to Mom, in any wording | 13 |
| "Whoever... / Only a... / Nobody..." trap sentence | 9, plus blames |
| Whispered gloat (tagged smug) | 10 |
| "Room. NOW." | 3 (dec02c, dec03b, dec08); ep09 has "Go to your room!" |
| "AAAAAH!" / "RUN!" endings | 5 (ep01, ep04, ep05, ep06, ep07), plus hidden cake |
| "Missed a spot" | 3 (dec02b, dec06, dec17) |

"Oops" + "BUSTED!" costs **2.6-3.7 s every time** and says what the face already said. **None of our top two Shorts by views (dec02c, dec02b) nor our top two by like rate (cookies, ep06) contains either word.** They are not a proven signature.

### Trap types used so far (29 scripts, incl. the 3 recovered)
| Type | n | Where |
|---|---|---|
| Pride bait | 14 | ep09, dec02b, dec03b, dec06, dec09b, dec11, dec12, dec14, dec17, dec18, dec18b, dec23, dec24b, dec25 |
| Mom walks in / overhears | 4 | ep01, ep04, ep05, hidden cake |
| Reward or greed bait | 2 | blames, dec24 |
| Mom had planned it | 2 | ep07, dec03 |
| Know-it-all correction | 1 | dec08 |
| Physical test | 1 | dec02c |
| Prank by Bean | 1 | cookies |
| Wrong victim | 1 | ep06 |
| Counter-snitch | 1 | ep08 |
| Her own rule | 1 | dec07 |
| None | 1 | dec10 |

### Keep or drop [judgement]
- **Keep (character):** Dottie blames instantly and shamelessly; her absurd excuse; Mom's calm, short verdict; a last picture that starts the crime again.
- **Keep, but not every time:** fake tears with a peek; the whispered gloat, when the same words come back at her (dec23 "Enjoy your SOCKS." does this well).
- **Drop or ration:** "...Oops." + "BUSTED!" as a pair (at most one, and at most every third script); "Hmm. Whoever..."; "Here. Hold this."; "I tried to STOP him"; a screen or room ban as the sentence.

---

## 4. Dialogue

### Ten best
| Line | From | Why it works |
|---|---|---|
| "And YOU ducked." | ep09 ("Well, YOU DUCKED!" in blames) | Four words of perfect unfair logic. Only Dottie could say it, and you want to argue. |
| "That was BEAN'S breath." | dec02c | A lie nobody could believe, told while the evidence is still in the air. |
| "It's a... d-d-decoration." | dec03b | The excuse is funny because we can see the icicle. |
| "...NOW it's a flood." | dec02b | Bean finally gets a joke, it closes the premise, and he stays calm. |
| "We don't even HAVE a toaster!" | dec02b | Bean argues the one detail that doesn't matter. |
| "Bean... that wasn't MY cookie." | ep06 | Plain words that turn the whole story over. |
| "Mine." | ep06 | One word does the work of a scene. |
| "Great. Then the ARTIST can clean it." | dec06 | Mom uses Dottie's own boast as the sentence. |
| "Ugh. It was DAD'S beard trimmer, obviously." | dec08 | She convicts herself out of character, not because she was praised. "Obviously" is the hook. |
| "Make more." | cookies [recovered] | Mom should be angry and isn't. Two words, everyone wins. |

Close: "...I'm growing it." (dec17), "Little brother. Barely used. SNORES." (dec18b), "Bean gets cake. YOU get [the] broom." (blames).

### Ten weakest, rewritten
| Line | From | Problem | Rewrite |
|---|---|---|---|
| "Mom is gonna FREAK out!" | dec08 | Explains the stakes; any child, any story | "She BRUSHES him every Sunday!" |
| "She just GAVE it to me!" | dec08, dec09b | Same line twice, only protests | "It's still WARM from HER hand!" |
| "I tried to STOP him, Mommy!" | dec08 (dec06, ep09 near-same) | Stock | "I said, Bean, Muffin is a PERSON!" |
| "I'm the BEST player EVER!" | dec09b (ep09, dec11, dec12 near-same) | Generic brag | "You just hit him in the KNEES!" (proves she played) |
| "Dottie. Room. NOW." | dec08 | Ends on nothing | "Good. Muffin gets to pick YOUR haircut." |
| "Dottie. NO screens for a MONTH." | dec09b | Only a bigger number | "You're a millionaire. Pay me back." |
| "BUSTED!" | 15 scripts | Says what we saw | Silence and a look. Or Bean hands her the sponge. |
| "NOBODY beats the dragon boss." | dec09b | Second trap line doing the first one's job | cut it |
| "Hmm. That ice cream was SUPER cold." | dec03b | Everybody knows; stalls 3.4 s before the trap | cut; go straight to "Whoever ate it ALL in one go..." |
| "Okay. What is going ON?" | dec25 | Empty entrance | "Why is there an ARM on my floor?" |

### Are the three voices distinct?
Cover the names and test a line.
- **Dottie: yes.** Smug understatement and mad logic ("Relax. It's ART.", "I even BIT it."). Her brags are the generic part.
- **Mom: half.** Good when dry ("Minty. ...Dottie?", "Ho. Ho. Ho."). Interchangeable when she punishes or baits: in 9 of the corpus scripts she uses the same "Whoever / Only / Nobody" sentence.
- **Bean: no.** In the blame scripts his lines could be any wronged child's. He is funny only when he is literal and deadpan (dec02b) or guilty (ep06, dec02c).
- **Does Bean ever do anything?** In cookies, ep06, the last beat of blames, and by sneaking or setting things up in ep01, ep04, ep05, hidden cake. In the eight scripted blame hits, never. In the finished December scripts, once: "NO! Check EVERYWHERE!" (dec24), and it backfires.
- Proposal: Bean's voice is the **literal accountant of injustice**. Short, exact, counts things. "ONE. DROP."

---

## 5. Reaction value

| Hit | Like moment (justice) | Comment moment (a side, a quote) | Send moment (a named habit) |
|---|---|---|---|
| cookies | Yes, Bean's own: "GOTCHA! That's for stealing my cookies!" | Was she stealing or fetching? | Yes, in line 1: steals my cookies EVERY night |
| ep06 | Weak (Bean is the culprit, we root for him) | "taste like a TABLE" quotable | Partly |
| blames | Yes: "Bean gets cake. YOU get [the] broom." | **Yes: did he break it by ducking?** Never used | Yes, but only in the title |
| ep09 | Cut short: Dottie never pays | **Yes: "And YOU ducked."** Never used | Same |
| dec02b | Weak: Bean is blamed again | Which part did you believe? | Yes: "tells it WAY worse", title only |
| dec02c | Reversed: Bean is guilty | **Yes: is Bean worse than Dottie?** | No |
| dec03b | **Missing** | No | No |
| dec06 | Yes: "the ARTIST can clean it" | No | Partly |
| dec08 | Weak: "Room. NOW." | No | No |
| dec09b | Weak: a longer ban | No | Partly |
| dec11 | Yes: new slice vs crusts | No | Yes, spoken; 6 shares, our most, still tiny |

Shares are 0-6 and comments 0-7 per video. **Those numbers are too small to rank scripts by.** Likes and follows are large enough.

### Why ice cream is at 0.40 % and cookies at 1.58 %
Read the last third of each. [data: scripts, dec03b shots.js, recovered video]
- **Cookies:** Bean planned it, it worked, he says why ("That's for stealing my cookies!"). Then a twist costs him nothing, both kids grin, Mom asks for more. The last frames are Bean laughing.
- **Ice cream:** Bean's last word is "BUSTED!" at 66 % of the length. In the final three beats (82-100 %) **he is hidden from the scene**. The last line goes to Dottie, smug, and it is **Bean's own line stolen**: "Then why are YOU shivering?" The thief is back in the room, unpunished, one up on Mom.
- So: in the best-liked one the wronged kid wins and is on screen. In the worst he is gone and the culprit has the last laugh.
- **Contradicts:** dec11 ends fairly (Bean gets a fresh slice) and still has only 0.52 %. Blames gives Bean cake and justice at 0.79 %. A fair verdict **handed out by Mom** does not lift likes in our data; a win **earned by Bean** sits on top in 2 of 2. dec02c lets everybody lose and gets 1.06 %.
- **Rule:** the last 5 s show Bean, and the last win or the last joke is his.

---

## 6. The dip at 77-81 %

**Correction first.** The 30K study calls it "the talk right after Mom's trap". By our timelines that fits only two hits. The study names no video for the dip and mentions it right after the chocolate Short, so it may be one video's curve. **Check the curve per Short in Studio before writing a rule on it.**

| Hit | What plays at 77-81 % | Between payoff and last line |
|---|---|---|
| dec02c | "Good thing I hid a backup", right after "Room. NOW." | "That was BEAN'S breath" / "Room. NOW." / backup / "Minty breath, huh? ...Bean?" / "Mm-mm!" |
| dec03b | "Room. NOW." | "BUSTED!" / "The ice cream MADE me do it!" / "Room. NOW." / one lick / brain freeze / Dottie |
| ep06 | "Then whose cookie was it?" and the lights | scream, "RUN!", "extra crunchy" |
| ep09 | end of the brag, "Oops" | "BUSTED!" / "MY turn" / "Not near the tree!" |
| dec02b | Mom's bait question | splash / "NOW it's a flood" / "MOOOM!" |
| dec06 | end of the brag, "Oops" | "BUSTED!" / the artist / "...one more." |
| dec08 | "...beard trimmer, obviously" | "BUSTED!" / 5.1 s of "Room. NOW." |
| dec09b | the brag | "BUSTED!" / "a MONTH" / "A MONTH?!" / hand |
| dec11 | "Oops" | "BUSTED!" / crusts / send line |
| blames | "Bean gets cake" (~47 s) | broom / "JUSTICE" / second crash / "DOTTIE DID IT!" / "I'M HOLDING [the] BROOM!" |
| cookies | "Who made the SPICY cookies?" (~45 s) | "SHE did!" / "HE did!" / "Make more." |

In the two that fit, the cause is visible: **"Room. NOW." sounds like the end** [judgement]. The story then starts again, but some viewers have been told it is over.

### Tighter shape
1. **Confession** (2-3 s). The brag itself is the payoff. Cut to Mom's face at once.
2. **No "Oops" + "BUSTED!"** as a pair. Saves ~3 s.
3. **Reversal, not sentence** (2-4 s). No closing words ("Room", "Now", "for a week") before it.
4. **Bean's button** (1.5-2 s), which is also frame 1 again.

Applied:
- **dec02c** (38.6 -> ~34 s): "HAAAAAAH!" / "That was BEAN'S breath." / Mom, no sentence, opens the empty backup: "Minty breath, huh? ...Bean?" / "Mm-mm!"
- **dec03b** (43.1 -> ~35 s): "In TEN seconds!" / Mom looks at her / "The ice cream MADE me do it!" / Mom licks the lid, "B-b-BRAIN FREEZE!" / **Bean**, to her: "Then why are YOU shivering?"
- **dec06** (39.4 -> ~36 s): "I worked SO hard on it!" / "Great. Then the ARTIST can clean it." / Bean, handing over the sponge: "Missed a spot." / "...one more."
- **dec08** (45.6 -> ~40 s): "It was DAD'S beard trimmer, obviously." / silence, everyone looks at her / Mom: "Good. Muffin gets to pick YOUR haircut." / the cat, trimmer on.
- **dec09b** (50.1 -> ~43 s): "You just hit him in the KNEES!" / Mom holds out her hand: "You're a millionaire. Pay me back." / Bean: "Bye-bye, screens."

---

## 7. Rules to write from
1. By 5 s the viewer knows one thing a character doesn't. (F1: 11/11 vs 0/6. Strongest.)
2. Line 1 names a wrong done to someone, in 9 words or fewer, no outside knowledge. (F4: 10/11 vs 0/6)
3. After the confession: a reversal or a pointed joke, never a bare punishment. (F3: 7/7 at 95 %+)
4. Every other script, Bean builds the trap. (F2: 2/2, small sample, test it)
5. Bean is on screen in the last 5 s and owns the last win or joke. (section 5, judgement on two extremes)
6. No trap type twice within five scripts; pride bait rests now. (F8, F5)
7. "Oops" or "BUSTED", never both, at most every third script. (section 3)
8. 50-70 words; one trap in three is an action, not a sentence. (F7, weak)
9. Pre-voice check: put the new script next to the last three. If more than 4 beats match in order, rewrite. (F5)

**First test I would run:** a cookies-type story (Bean sets the trap, viewer sees it, it works, someone unexpected is caught) against a normal blame story of the same week. Pass if likes are above 1.3 % and follows above 3 per 1,000 views.

---

## 8. Rules to bring to Mads
1. **"Every Short ends with 'Follow for more!'" (spoken).** 10 of our 11 hits have no spoken ask; only dec11 does. The spoken line takes 1.3-4.1 s and replaces the last joke. There is no fair comparison yet, because every Short since then came out as views fell. Suggestion: on-screen text only, over the loop, until views recover and it can be tested.
2. **"At least 3 loops" (17 Dec).** Loops don't separate hits (2-5) from weak ones (2-4). The only live quest-chain Short, dec17, has 90.3 % viewed and the lowest like rate of all (0.30 %), in a bad period. Suggestion: replace the count with "each loop must change who is winning".
3. **"40-50 s; everything over 65 s fell under 80 % viewed."** Not true any more: ep05 is 69 s at 91.5 % (it read 77 % in the early pull). Our two best like rates are the 54 s and 58 s Shorts, and a 61 s one held 96.9 %. Suggestion: 35-60 s, as long as the story keeps reversing.
4. **Mid re-hook at 45-55 %.** Harmless, but two weak Shorts have excellent ones (ep07, dec03). It can't rescue a story with no lie in it. Keep it, rank it below rules 1-3 above.
5. **"End within about 2 s of BUSTED"** (the 30K study's advice, not an owner rule) is contradicted by our own numbers (F3).
6. **23-25 Dec:** dec24, dec24b and dec25 are near-copies in structure and are due within two days. Worth asking whether all three should go out. I changed nothing.

---

## 9. What I could not check
- Per-second retention curves. The 77-81 % claim rests on one sentence in the 30K study.
- Stayed-to-watch for ep09, dec02c, dec03b, dec06, dec11 and all later ones. ep06 only has an early reading (66 % at 1.3K views), and it became a hit anyway.
- Whether people liked a video because of its ending. Nobody has asked viewers, and there are almost no comments.
- Exact wording of a few recovered words (in brackets).

---

## Appendix A. Recovered scripts (from burned-in captions, times approximate)

**cookies EVERY night (~57 s)**
0 Bean: My sister steals my cookies EVERY SINGLE NIGHT. / 5 Bean: So tonight, I made them EXTRA spicy. *(pours hot sauce, grins)* / 10 Bean: Shh, she's coming. *(clock 2:59 -> 3:00, door)* / 15.5 Dottie: Cookie, cookie, come to Dottie. / 21 Dottie: Mmm... wait... why is it warm? / 26.5 Dottie: HOT! HOT! HOOOT! *(breathes fire, Bean laughs in bed)* / 32 Bean: GOTCHA! That's for stealing my cookies! / 35 Dottie: I wasn't stealing! [Mom] asked [me] to bring her one! / 40 Bean: Wait... Mom ALREADY [ate] one? *(speaker inferred)* / 43 *(Mom in the door, bright red)* / 45 Mom: Who made the SPICY cookies? / 48 Bean: SHE did! / 50 Dottie: HE did! / 52 *(Mom takes another bite)* Mom: Make more. / 55 *(both kids grin)*

**blames EVERYTHING (~60 s)**
0 Bean: Mom said NO pillow fights after bedtime. / 4 Dottie: So it's a SILENT pillow fight. / 9 Dottie: Ultra mega THROW! / 16 *(Bean ducks, the vase wobbles, stops, then falls)* / 18 Mom's FAVORITE vase! *(Bean, or both)* / 23 Dottie: Quick! Hold this! / 25 *(Mom)* / 27 Dottie: MOM! Bean broke your vase! / 28.5 Bean: WHAT?! YOU threw the pillow! / 31.5 Dottie: Well, YOU DUCKED! / 33.5 Bean: Because you THREW it! / 36.5 Mom: Okay. Whoever broke it gets the LAST slice of cake. / 43 Dottie: ME! I did it! It [was] ME! / 47 Mom: Thank you, Dottie. Bean gets cake. YOU get [the] broom. / 54 Bean: Mmm... [tastes like] JUSTICE. / 56 *(Bean's raised plate hand; pieces on the rug)* / 56.5 Bean: MOM! DOTTIE DID IT! / 58 Dottie: I'M HOLDING [the] BROOM!

**eats your hidden cake (~68 s)**
Bean: I hid the LAST slice [of] cake in [the] fridge, and at 3 AM it's MINE. / Tiptoe, tiptoe... don't [wake] up Mom. *(clock)* / Hello, beautiful. / WHAT?! My cake is GONE! / *(the tablecloth has eyes)* Mmm... delicious cake. / Bean: Why is the table CHEWING? / Dottie: I am the FRIDGE MONSTER! Bring me MORE cake! / Bean: Wait... why does the monster wear DOTTIE'S bunny slippers? / Dottie: Uh... hi! [I] was just checking if it [was] poisoned? / Bean: DOTTIE! [That] was MY cake! / Dottie: Shh! I'll bake you a NEW one if you don't tell Mom. / Bean: Deal! / More sprinkles. MORE SPRINKLES! / It's PERFECT! / Mom: Baking at 3 AM? / AAAH! RUN! / Mom: Mmm... the REAL fridge monster thanks you.
