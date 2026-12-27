# Drop atlas: where viewers leave our Shorts, and why (27 Dec 2026)

Lane 2 of the 27 Dec leftover-usage plan. Same text as `/mnt/project-files/council/2026-12-27-leftover-usage/lane2-drop-atlas.md`.

## What was measured
- **Curves:** Windsor connector `youtube`, fields `video, elapsed_video_time_ratio, audience_watch_ratio, relative_retention_performance`,
  date range 27 Nov - 27 Dec 2026, pulled 27 Dec. **39 of our Shorts have a 100-point curve** (raw rows: `curves-2026-12-27.json`).
  No curve yet for **seat** (posted 26 Dec 19:31 CPH; Windsor lags ~3 days, expect it ~29-30 Dec), **dec25 toy** (both copies),
  **Kindness Grows** and **Upside-Down Noon** (too few views). dec18 (18 views) and dec18b (23 views) have curves but are noise; they
  are left out of every count below.
- **Views and likes:** Cadence `GET /api/performance` (live cells, 27 Dec). Seat on YouTube: **32,085 views and 312 likes in 21 h**,
  the channel's first 30K+ Short since 11 Dec. Seat on Instagram: 4,494 views, 73 % watched, skip rate 19.6 % against a 25.4 % channel
  baseline (best of the recent sister Reels).
- **Mapping:** every curve point was turned into seconds with the episode's `timeline.json` and matched to the voice line on screen
  (`script.json` from main or the episode branch). 35 of 39 curves map to a script; four early hits ("cookies EVERY night", "blames
  EVERYTHING", "monster copies Mom's voice", "hidden cake") predate the repo folders and are used for shape only.
- Scripts: `atlas.py` (curve features, top drops with the line on screen), `seg.py` (losses by segment), `lines.py` (loss per line,
  `lines.json`). They read copies in `/tmp/lane2`; change the `L` path to rerun.

**Two biases to keep in mind.** (1) After ~12-15 Dec most Shorts got little or no Shorts-feed test (YouTube confirmed a Shorts fault,
fixed 21 Dec; see the 22 Dec views-collapse notes). A curve built from 1,500 mostly non-feed viewers is not the same audience as one
built from 30,000 feed viewers: their first 3 seconds look *better* (warmer viewers) and their loop bump looks smaller. So compare
**shapes after 3 s**, not view counts. (2) Nine hits and the flops differ in many ways at once; these are patterns, not experiments.

## Headline numbers (share of the viewers present at the start of each stretch who leave in it)

| Group | n | 0-3 s | 3-10 s | 10-25 s | 10 s to 85 % | 85 % to end | end / start | YouTube vs similar (end) |
|---|---|---|---|---|---|---|---|---|
| Hits, 20K+ (dec02c, dec02b, dec06, ep09, cookies, ep06, dec03b, dec08, blames, dec11) | 10 | 11-23 % | **18-29 % (median 22)** | **10-22 % (median 15)** | 21-31 % | **3-8 %** (3 outliers) | 0.39-0.45 | 0.84-0.95 |
| Sister flops 16-24 Dec (dec17, dec23, dec24, dec24b) | 4 | 8-18 % | 18-26 % | 23-34 % | 28-49 % | 6-58 % | 0.21-0.44 | 0.61-0.95 |
| Secret Puppy (sp01-sp04) | 4 | 6-15 % | **34-38 %** | 28-46 % | 45-64 % | 12-36 % | 0.15-0.26 | 0.51-0.92 |
| Town / narrated (dec02, dec04, dec04b, dec05b, dec06b, hour) | 6 | 2-17 % | 19-31 % | 13-31 % | 38-72 % | 17-47 % | 0.12-0.29 | 0.52-0.76 |

**The surprise:** dec17 (secret hot cocoa, 4,668 views) held like a hit: 0.947 against similar videos at the end, 0.44 end/start,
6 % lost in the tail. Its script is a reskin (gate G8), yet its retention was hit-level. Its views were decided by distribution, not
by the curve. So the 16-24 Dec view collapse is **not** mainly a script problem; three of the four sister flops lost most of their
*extra* viewers in exactly two places: the spoken ask at the end, and a 10-25 s evidence roll-call.

## The atlas: drop causes ranked by how often and how much they cost

Cost = share of the viewers still watching at that beat who leave during it. "Hit baseline" = what hits lose at the same point.

| # | Cause (what is on screen) | Times seen | Cost per time | Hit baseline | Examples (line on screen, viewers lost) | Status in the rules |
|---|---|---|---|---|---|---|
| 1 | **A spoken line after the story is over** (send line or "Follow for more!") | 6 | **19-57 %, median ~30 %** of those left (5 of 6; a 1.9 s "Follow for more!" in dec24 cost 5 %) | 3-8 % in the last 15 % | dec23 "Send this to your sister who STEALS presents!" 57 %; dec14 "Send this to your brother..." 56 %; dec12 "Follow for more!" 40 %; dec24b send line 22 %; dec11 send line 19 % | Banned 22 Dec (on-screen text only). Confirmed again: biggest single cost in the data |
| 2 | **One beat too many after the verdict** (a repeated line, a shouted reaction to the punishment, a narrator wrap-up, a tease) | 11 | **8-43 %, median ~22 %** | 3-8 % | dec03b repeat "Then why are YOU shivering?" 43 %; dec09b "A MONTH?!" 37 %; dec07 "Okay. NEW rule!" 33 % after a 25 % narrator wrap; hour last narration 32 %; sp02 "tomorrow... it needs a WALK" 33 %; dec06b "So if you ever visit just WAVE" 22 %; ep06 "Hmm, extra crunchy" 12 % | G4 says "one flip, then out" but lets a reaction line or a repeat through. Tighten (below) |
| 3 | **Lines 2-3 are backstory, a recap or a rule explanation** instead of a new wrong | 10 | 3-10 s loss **34-38 %** (serial), 21-31 % (town), 28 % (ep04) | 22 % | sp02-sp04 "So she hid it... in her CLOSET." 22-25 % in 3 s; dec06b "So nobody hugs. People wave..." 21 %; dec05b "So at eleven fifty-nine everybody GRABS something" 17 %; dec04 "The postie delivers them with TONGS" 14 % (7x the video's median rate); ep04 "Tooth under the pillow, flashlight ready" 18 % | Partly in STORY 3.4 / 7. Not a gate. Make it one (below) |
| 4 | **Evidence roll-call at 10-25 s**: the accuser names a second and third piece of evidence of the same kind; the culprit renames each; nothing new happens | 4 clear (dec24, dec24b, dec25 by script, dec03) | 10-25 s loss **28-34 %** | 10-22 % (median 15) | dec24 "And what are you SITTING on?" / "Wow Bean, you're SO messy" / "MOM!" 26 % over 10 s; dec24b "And what's behind your BACK?" / "MOM!" 15 % over 6 s. After 23 s both curves flatten to the best rates in the data (the Oops/BUSTED tail itself holds) | Not caught: P3 "escalation" scores the plot, not this stall |
| 5 | **A label line in the first 10 s** (says a feeling or describes what we see) | 5 | 10-20 % at 2.7-12x the video's median rate | n/a (in hits too) | dec12 "You BROKE it!" 20 % (12x); dec08 "Mom is gonna FREAK out!" 12 % (4x); dec02c "Mom! LOOK at her face!" 10 % (2.7x); dec06 "What is THAT?!" 7 % | STORY 5.3 and 5.5 say it; P5 does not score it |
| 6 | **The setup belongs to a new cast or world** (who is this, what is live, what is the rule) | 4 | 16-21 % at 4-9 s | ~12 % | dec14 "Chat, my brother's LIVE. Watch THIS." 16 %; dec07 roast setup line 21 %; hour "The whole town FREEZES..." 12 % | Rule 3 (by 10 s a named person in a mess) |
| 7 | **Length past ~55 s carried by a list** (world gags, family types, habits) | 6 | mid-video loss 45-72 % vs 21-31 % | | hour (153 s), dec05b (119 s), dec04b (107 s), dec04 (104 s), dec06b (101 s), sp01 (79 s) | STORY 6.8 caps town at 45-60 s |

**What did *not* cost us:**
- The culprit's **denial as line 2** ("Me? I'm ALLERGIC to milk." 8 %, "What cocoa? I'm drinking WATER." 8 %) costs the same as
  the hits' line 2 ("It was ONE drop!" 10 %, "Relax. It's ART." 12 %). A denial is fine; it is lines 4-8 repeating it that hurt.
- The **"...Oops." / "BUSTED!" tail** holds better than any other stretch in dec23, dec24 and dec24b (0.3-0.4x the median loss
  rate). The template ending is a sameness and YPP problem (G7/G8), not a retention problem.
- Line 1 itself: every Short, hit or flop, loses 15-23 % of feed viewers in the first 3 s. No line-1 wording separates them in this data.

## What the hits did differently
1. **Line 2 is the culprit making it worse, not an explanation.** dec02b "It was ONE drop!", dec06 "Relax. It's ART.", ep09
   "Take THIS!" (she throws it), dec08 "Look! He's a POODLE now!". Seat: "So I hid these. SIX." (the hero acts; the viewer is ahead by 5 s).
2. **10-25 s is a new event, not a new piece of evidence.** Hits lose a median 15 % here; the roll-call flops 28-34 %. In story-worse
   each Dottie retelling is a bigger picture (drop, flood, toaster); in seat each loop is a bigger toot.
3. **The last spoken words are the punchline.** ep09, dec02b, dec06, dec08, cookies, blames: 3-8 % lost after 85 %. Every hit
   with a tail paid for it (dec03b 47 %, dec11 22 %, ep06 18 %).
4. **They are short.** Hits run 39-61 s with 47-84 words (dec02c, the best, has 47 words in 39 s). Nothing over 61 s reached 15K.
5. **They loop.** The curve's first point (rewatchers as a share of views) is 1.65-1.82 on every 20K+ hit and 1.18-1.41 on every flop except dec17 (1.58).
   Part of that is feed versus non-feed audiences (bias 1), so it is a lean, not proof, that a last beat which leads back into frame 1 matters.

**Seat (no curve yet) does all five on paper:** line 2 is the hero's plan (2.7 s), loops 1-3 are three new physical events with no
roll-call, 56 words, 37 s, no spoken ask, the last line ("That was the COUCH.") is a planted callback and the ask runs over the next
steal (= frame 1). Its IG skip rate (19.6 %) is the lowest of any sister Reel since dec06. **Check its curve on ~30 Dec** with
`npm run retention` (id `znNfPddcBBc`, `--ep seat`): the prediction from this atlas is 3-10 s loss <= 22 %, 10-25 s <= 15 %,
and <= 8 % after 85 %.

## Test: would the STORY.md scorecard (v2) have ranked seat above the 16-24 Dec flops?

Scored by me (one reader, not blind: I had seen the results, so treat it as a sanity check, not evidence).

| Script | Gates failed | P1 | P2 | P3 | P4 | P5 | P6 | P7 | Points | Card says |
|---|---|---|---|---|---|---|---|---|---|---|
| **seat** (32K in 21 h) | none | 2 | 2 | 2 | 2 | 2 (56 w) | 2 | 1 | **13** | go |
| dec17 cocoa (4.7K, hit-level curve) | G7, G8 (food reskin of dec02c/dec03b) | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 10 | stop (gates) |
| dec23 present (2.0K) | G7 (bait-pride trap again) | 2 | 1 | 1 | 1 | 2 | 1 | 2 | 10 | stop (gate) |
| dec24 candy canes (1.4K) | G7, G8 | 1 | 1 | 0 | 1 | 1 | 2 | 2 | 8 | stop |
| dec24b Santa's milk (1.7K) | G7, G8 | 1 | 1 | 0 | 1 | 1 | 2 | 2 | 8 | stop |
| dec25 toy (no curve) | G7 | 2 | 1 | 0 | 1 | 0 (86 w) | 1 | 2 | 7 | stop |
| dec18 dog / dec18b sells you (no feed test) | G7 (bait pride) | 1 | 1-2 | 1 | 1 | 1-2 | 1 | 1-2 | 8-9 | stop |

**Answer: yes, seat ranks first by a clear margin (13 against 7-10), but for a partly wrong reason.** The gates that reject the flops
are G7/G8, the policy gates. G1-G4 (the ones that separated old hits) pass every flop, and G8 would also have rejected dec03b
(27K) and dec17 (hit-level retention). On points, dec17 and dec23 reach the go line (10) although their curves carry causes 1 and 4.
The card has no item for the two biggest costs in the atlas: what is *said* after the verdict, and a stall at 10-25 s.

## Proposed scorecard changes (v3), each backed by the atlas
1. **G4 tightened: "The last spoken words are the laugh."** After the verdict: at most one reversal, at most two lines, and none of
   them may be (a) a repeat of an earlier line, (b) a reaction to the punishment ("A MONTH?!"), (c) narration or a wrap-up, (d) a tease
   or a question to the viewer. Atlas: causes 1+2, 17 times, median cost 22-30 % of the viewers left, against 3-8 % for clean endings.
2. **New gate G9 "Lines 2-3 make it worse."** Line 2 or 3 is the culprit acting or the hero acting on the wrong; no backstory, recap,
   rule explanation or list. A denial is allowed once. Atlas: cause 3, 10 times, 3-10 s loss up to 38 % against 22 % for hits.
3. **P3 reworded: "Each loop is a new event."** 0 = a loop adds a new piece of the same evidence or the same accusation (roll-call);
   1 = new event, same size; 2 = each loop a new, bigger physical event caused by the last. Atlas: cause 4, 10-25 s loss 28-34 % vs 15 %.
4. **P5 adds: "No label line in the first 10 s."** A line that names a feeling or describes the picture before 10 s caps P5 at 1.
   Atlas: cause 5, 2.7-12x the video's median loss rate.
5. **Kept, but marked as policy, not prediction:** G7/G8 (they would have rejected hit-level dec17 and 27K dec03b). Do not read a pass
   on G8 as "will hold viewers".
6. **Logged test [T]: "The last beat leads into frame 1."** Hits' rewatch ratio 1.65-1.82 against 1.18-1.41, confounded with feed
   reach. Log `loops_to_frame1: true/false` in the plan block and check after 10 Shorts.
7. **Re-score v3 on the next 10 curves** (seat first, ~30 Dec), as STORY 8 already asks.

Seven drop causes in the atlas are a checklist for any new script (used for the lane 3 script bank): **no spoken ask; nothing after
the laugh; lines 2-3 make it worse; no evidence roll-call at 10-25 s; no label line before 10 s; no new-world setup; under 50 s.**

## Per-Short detail
Top drops with the line on screen for every curve: `atlas.json` (field `top_drops`), segment losses `seg.json`, loss per line
`lines.json` (`x` = the line's loss rate divided by that video's median rate).
