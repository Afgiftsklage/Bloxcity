# 03 Premise and hook: what makes a story worth stopping for (22 Dec 2026)

Labels: **[data: ours]** = our files or scrapes · **[source: link]** = outside · **[judgement]** = my view, no proof.
Script: `03-title-attributes.py`. Tables: `03-title-attributes-output.md`. Hand codes per title: `03-title-codes.csv`.

## 0. The short version

1. **"Too tame" is only half right.** The 10M+ family titles are not wilder than ours. Most are *more* ordinary: 11 of 19 name a moment every family repeats ("sibling makes the story sound way worse", "brother and sister fighting"). Only 5 of our 25 do. Ours name one incident with one object ("eats Mom's SECRET chocolate"): 17 of our 25, against 2 of their 19. [data: ours]
2. **Adding something impossible to a sibling story does not help by itself.** In the hand-coded set, family + impossible appears in 3 of 91 top titles and 14 of 149 bottom titles. The exception is an impossible thing that is already a child's wish: "If your dad / older sister OWNED [the game]" has 6 of 15 uploads over 1M. [data: ours]
3. **So "bigger" = more people recognise the start, and it goes further than they expect.** Two scores, not one: Recognition and Level (section 3).
4. **The same premise can get 114M or 1.4K.** Our "tells Mom the story WAY worse" (33.7K) uses the premise of a 59M Short. Premise is a ticket, not the whole explanation for the 30K ceiling. [data: ours]
5. **Our hit openings already pass the swipe test** (76-84 % stayed). A new hook method mostly rescues flops (52 % and 58 % on the two sister flops we have numbers for). It is unlikely to break the ceiling alone. [data: ours]
6. **Eight of the eight sister hits whose scripts we have open on trouble happening or just found, in 7 words or fewer.** Weak ones open on a discovery, a plan or a rule. [data: ours]

---

## 1. Our own data

### What I did
- 883 Shorts (Nov scrape), 763 kept as story titles by a filter. 17 attributes coded by keyword.
- Hand-coded the top 150 (91 are stories in our niche; the rest are songs, short films, edits) and a random 150 from the bottom half (149 stories).
- Dec scrape (1,530 unique videos, 1,147 story Shorts of 3 min or less) as a second look.
- 19 family/sibling animation titles at 10M+ from both scrapes and the benchmark file, against 25 of our sister titles.

### Limits, read before using any number
- Correlation inside search results. Search shows winners, and the searches themselves contained words like "mom caught us" and "lemonade stand".
- The Nov file has no channel names, so channel size is uncontrolled. The Dec file has names for too few repeat channels (23 titles on 6 channels) to correct for it.
- I coded by hand, alone, and could see the views. That can bias the codes. The keyword table cannot be biased that way, but it reads titles crudely.
- 17 attributes tested, so p = 0.05 means little. I treat p under about 0.003 as worth attention.
- A title is not a story. These are attributes of the promise.

### Keyword rules, 763 story titles (baseline: median 18.8K, 14 % over 1M)

| Attribute | n | Median with | Median without | Over 1M with | Over 1M without | p |
|---|---|---|---|---|---|---|
| Absurdly big reaction (army, police, bodyguard) | 9 | 16.0K | 18.9K | 33 % | 14 % | 0.11 |
| **Sibling** | 81 | 29.0K | 17.0K | 23 % | 13 % | 0.011 |
| Injustice (stolen, blamed, bullied) | 35 | 31.0K | 18.4K | 23 % | 13 % | 0.13 |
| Limit or countdown | 20 | 22.4K | 18.8K | 20 % | 14 % | 0.51 |
| Threat or monster | 70 | 8.7K | 19.0K | 19 % | 13 % | 0.21 |
| Talks to the viewer / "when..." | 184 | 21.0K | 17.0K | 17 % | 13 % | 0.11 |
| Impossible element | 89 | 20.0K | 18.0K | 17 % | 13 % | 0.41 |
| Secret, sneaking | 30 | 5.0K | 19.0K | 17 % | 14 % | 0.59 |
| Caught or exposed | 26 | 2.5K | 19.0K | 15 % | 14 % | 0.77 |
| One concrete object | 174 | 5.3K | 23.0K | 11 % | 14 % | 0.38 |
| Promised turn ("so I...", "until") | 65 | 16.0K | 19.0K | 11 % | 14 % | 0.57 |
| Parent | 77 | 12.0K | 19.5K | 10 % | 14 % | 0.49 |
| Open question | 45 | 16.0K | 19.0K | 9 % | 14 % | 0.50 |
| **Extreme word or number (EVERY, NEVER, MILLION)** | 213 | 17.0K | 20.0K | **7 %** | 16 % | 0.001 |
| **In this town/world** | 248 | 19.0K | 18.0K | **7 %** | 17 % | <0.001 |
| **Forbidden / rule word** | 159 | 10.4K | 21.2K | **6 %** | 16 % | <0.001 |
| **3 AM / midnight** | 105 | 1.7K | 24.0K | **5 %** | 15 % | 0.002 |

**Reading it**
- **Sibling + second person** ("when your sibling...") is the outlier: 13 titles, median 19.0M, 8 over 1M. But several come from one channel (Mashles, 3.1M subscribers), so this is partly that channel.
- **Extreme words do not lift a title.** They are linked with *fewer* hits, mostly because small channels copy "Nobody / Never / Every" town rules. "MILLION" or "EVERY" in caps is decoration, not size.
- **Forbidden rules are crowded.** Inside our town file (42 titles over 100K, dance memes removed; only 10 titles in each group) the pattern flips: rule words median 822K against 383K, threats 932K against 350K. A rule or threat separates winners from each other; it does not get a small video off the ground.

### Hand codes: how often each attribute appears at the top and at the bottom

| Attribute | Top (91) | Bottom (149) | Ratio | p |
|---|---|---|---|---|
| Absurdly big reaction | 4 % | 1 % | 6.5x | 0.07 |
| **Talks to the viewer** | 15 % | 4 % | 3.8x | 0.003 |
| Friend / crush | 10 % | 3 % | 2.9x | 0.05 |
| **Sibling** | 20 % | 9 % | 2.3x | 0.02 |
| Habit every family has | 15 % | 9 % | 1.6x | 0.21 |
| Open question | 9 % | 6 % | 1.5x | 0.45 |
| Injustice | 15 % | 11 % | 1.3x | 0.43 |
| Secret, threat, caught, parent, countdown | equal | equal | 1.0-1.1x | 1.0 |
| Extreme word | 8 % | 9 % | 0.9x | 1.0 |
| Impossible element | 25 % | 36 % | 0.7x | 0.12 |
| Concrete object | 27 % | 44 % | 0.6x | 0.01 |
| Visible transformation | 4 % | 7 % | 0.6x | 0.42 |
| Town/world rule | 19 % | 34 % | 0.6x | 0.02 |
| Promised turn | 5 % | 12 % | 0.5x | 0.12 |
| Forbidden rule | 10 % | 22 % | 0.4x | 0.02 |

I give frequencies here, not medians: the two groups were picked by views, so a median would only repeat the picking.

**Family titles split by type**

| Family title with... | In top (91) | In bottom (149) |
|---|---|---|
| an impossible element | 3 | 14 |
| a shared habit, nothing impossible | 12 | 9 |
| neither | 13 | 7 |

Among family titles, impossible against not impossible gives p = 0.004. It is one of the stronger signals here, and it points **against** simply making sister stories magical. Bottom examples: "My Sister Wore 41 Of My Lies" 1.1K, "My little sister SHRINKS anyone who lies!" 2.6K, "My Brother Can SUMMON A WAVE" 1.7K. Each needs explaining and none starts from something a child already feels.

### What the 10M+ family titles share that ours lack

| Attribute | 10M+ (19) | Without Mashles (13) | Ours (25) |
|---|---|---|---|
| **Habit every family has** | **58 %** | **46 %** | **20 %** |
| Parent in the title | 37 % | 54 % | 20 % |
| Impossible element | 21 % | 31 % | 4 % |
| Kid or family member has absurd power | 16 % | 23 % | 4 % |
| Caught / exposed | 16 % | 15 % | 8 % |
| Injustice | 16 % | 0 % | 40 % |
| Secret | 16 % | 8 % | 32 % |
| Extreme word | 5 % | 0 % | 12 % |
| **Concrete object** | **11 %** | **0 %** | **68 %** |

- **They sell a category; we sell a case.** "When your sibling makes the story sound way worse" is about every fight you ever had. "When your sister drinks Mom's SECRET hot cocoa" is about one cup.
- **Absurd power inside the family is the one impossible type that repeats.** "If your DAD / older sister / little sister / mom OWNED [the game]" got 24M, 10M, 9.5M, 9.2M (same idea, "when your dad owns..."), 8.6M and 3.1M. "Every Mom Only Has 1000 YESES" got 6.8M. The brand must stay out of ours, and the brand may be part of the pull.
- **Injustice is ours, not theirs.** But it works on our channel: 7 injustice titles posted before 12 Dec have a median of 30.3K, the other 10 have 10.6K. Keep it. [data: ours, small n]

### The same premise, different uploads: how much can premise explain?

| Premise | Uploads found | Highest | Median | Lowest | Over 1M |
|---|---|---|---|---|---|
| Family member OWNED the game | 15 | 24.0M | 29.0K | 14 | 6 |
| Mom caught me/us/him | 18 | 15.0M | 3.5K | 6 | 3 |
| Big brother always steals your food | 3 | 114.0M | 2.4M | 1.4K | 2 |
| Sneaking to play games at 12 | 3 | 84.0M | 6.3M | 47.0K | 2 |
| Sibling blamed | 3 | 27.0M | 97.0K | 41.0K | 1 |
| Lemonade stand | 28 | 3.6M | 1.6K | 2 | 3 |

(Lemonade also catches a few game or prank clips.) A strong premise buys a much better chance. Execution, channel, audience and luck still spread the result over a factor of 1,000 or more. **Judge a premise type over several uploads, never one.**

### Two corrections to the 30K study
- **The "premise too tame" diagnosis is a hypothesis.** Nothing in our data tests it. We never posted a high-level sister premise in a healthy week. ("SELLS you online" is the closest, and the feed never showed it.)
- **Low likes may not be the reason.** That study compared us with 2.5-2.8 % Shorts. Our own benchmark file has family comedies with our like rate and huge reach: 162M at 0.7 %, 160M at 0.5 %, 85M at 1.2 %, 20M at 1.1 %. The 3-5 % rates come from scare/rescue stories at 1.6-5M. Our hits run 0.4-1.6 %. [data: `2026-12-01-benchmark-shorts.csv`]

### What our own openings show [data: ours]

| Short | First line | Result |
|---|---|---|
| Secret chocolate | "WHO ate my SECRET chocolate?!" | 34.5K, 109 % viewed |
| Story WAY worse | "MOOOM! Bean FLOODED the living room!" | 33.7K, 78.4 % stayed |
| Wall drawing | "Dottie, NO! Not on the WALL!" | 31.5K |
| Broken ornament | "Dottie NO! Not near Mom's ornament!" | 30.4K |
| Secret ice cream | "WHO ate my SECRET ice cream?!" | 27.2K |
| Cat haircut | "Dottie, NO! Not the CAT!" | 24.3K, 83.8 % stayed |
| Last slice | "Dottie! Don't touch my PIZZA!" | 21.2K |
| Million gems | "Dottie, NO! Not Mom's PHONE!" | 18.8K, 76.5 % stayed |
| Hidden presents | "Bean! I found the hidden PRESENTS!" (with title card) | 2.4K, 52 % stayed |
| Advent calendar | "Dottie! It's only December THIRD!" | 2.4K |
| Tooth Fairy | "My tooth fell out so tonight I'm catching the TOOTH FAIRY" | 1.4K |
| Roast battle | narrator explains the rule, 15 words | 1.8K, 74 % viewed |

- All eight hits: trouble happening or just found, a named owner or victim, 7 words or fewer, two people already in conflict.
- The advent line has the same shape and still failed: you must work out that 24 doors on 3 December is a crime. **The wrong has to be visible, not calculated.** [judgement on one case; the holiday theme is a confounder]
- Not every hit fits: "He touched the cake at 3 AM" and the cookie POV open on a rule or a plan and got 14.2K and 29.4K. I could not check the cookies and "blames EVERYTHING" openings because their scripts are not in the corpus.
- **Weakness:** five of the eight open with "Dottie, NO!" or "Dottie! Don't". Safe, and starting to look the same.

---

## 2. Outside evidence

**Access problem.** Every page I tried to open directly was blocked by this session's network settings (TechCrunch, Thread Reader, vidIQ, simonwillison.net, alexanderjarvis.com). I read these sources only through search-result extracts. Treat quotes as second-hand and open the page before repeating one publicly.

Evidence grades: **A** YouTube's own statement (here via press) · **B** data with a described sample · **C** first-hand practitioner · **D** opinion or vendor blog.

### (a) How the feed tests a Short

| Claim | Grade | Source |
|---|---|---|
| The system finds a "seed audience" that may enjoy the video; depending on the response it gets more traffic or tapers off. "The audience is the algorithm." (Todd Sherman, Shorts product lead, Aug 2023) | A, second-hand | [Search Engine Journal](https://www.searchenginejournal.com/youtube-explains-how-shorts-algorithm-works/494953/), [MediaPost](https://www.mediapost.com/publications/article/388588/youtube-shorts-product-lead-offers-insights-for-cr.html) |
| Batch sizes and thresholds are not published | D, but several agree | [Fliki](https://fliki.ai/blog/youtube-shorts-algorithm) |
| Feed viewers swipe without choosing a title first, so it differs from long-form | A, second-hand | [TechCrunch](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/) |
| YouTube looks at viewer retention ("valued watch time") more than likes and shares | A, second-hand | [PPC Land](https://ppc.land/youtube-shorts-product-lead-discusses-strategy-and-metrics/) |
| Best Shorts had 70-90 % viewed (not swiped); under 60 % rarely did well. 5,400 Shorts, 33 channels, 3.3B views (Paddy Galloway, 2023) | B, not animation; correlation | [Digital Information World](https://www.digitalinformationworld.com/2023/04/paddy-galloway-decoded-youtube-shorts.html), [thread](https://threadreaderapp.com/thread/1646898356419981315.html) |
| YouTube announced that Shorts recommendations will favour original work over reuploads | A, second-hand | [UTubeKit](https://utubekit.com/articles/youtube-shorts-original-content-update) |

**Meaning for us:** our hits sit inside the 70-90 % band and retain 86-109 %. By the two signals YouTube names, they are good. So the ceiling is unexplained. Three live explanations: the seed audience is the wrong one (adults 25-44), the premise appeals to too few people once shown more widely, or something at channel level. Only the second is a writing problem. No Todd Beaupré or Rene Ritchie statement about Shorts testing turned up in my searches.

### (b) The first 1-3 seconds

| Claim | Grade | Source | Fits animated fiction? |
|---|---|---|---|
| One second to hook; shock, intrigue, satisfy. It should be clear on mute (Jenny Hoyos) | C, second-hand; from YouTube's blog | [YouTube blog](https://blog.youtube/creator-and-artist-stories/youtube-shorts-deep-dive/) | Partly: her Shorts are live action, not animated fiction. The mute test transfers. |
| "The first frame" is the hook | C | [Creator Science](https://podcast.creatorscience.com/jenny-hoyos/) | Yes |
| Swipes cluster soon after the start or at the very end | B, a streaming-engineering paper, not about content | [Dashlet, arXiv](https://arxiv.org/pdf/2204.12954) | Yes as behaviour |
| Visual, spoken and written hook must say the same thing; one subject, one question (Kallaway) | D, summaries only | [Recapio summary](https://recapio.com/digest/how-to-create-a-killer-hook-impossible-to-skip-by-kallaway) | Made for talking-head and explainer Shorts. Only the "no mismatch" point transfers. |
| "50-60 % of those who leave do so in 3 seconds" | Not traceable to a study | several blogs | **Do not quote it** |

I found no Retention Rabbit Shorts report, so nothing here rests on them.

### (c) How story creators choose ideas

| Claim | Grade | Source | Fits? |
|---|---|---|---|
| MrBeast memo: a more extreme version of the same idea earns far more ("I Spent 50 Hours in Ketchup" example; exact wording differs between sources) | C, leaked | [Atharva Shah](https://blog.atharvashah.com/p/mrbeast-blueprint-youtube-domination), [Sherwood](https://sherwood.news/culture/mrbeast-youtube-leaked-internal-success-document/) | Long live-action, where the title is clicked. Transfers as "normal setting, abnormal amount". |
| Memo: "crazy progression": early minutes cover several days, not day one; the opening must match the title | C, second-hand | [Scrivner summary](https://www.danielscrivner.com/how-to-succeed-in-mrbeast-production-summary/), [hosted PDF](https://cdn.prod.website-files.com/6623b7720b009050313e701c/66ede69453b7bbadcd2f05a8_How-To-Succeed-At-MrBeast-Production%20(2).pdf) | Yes: skip the set-up, start at the third thing that went wrong |
| Hoyos keeps about 1,000 ideas; best ones come from real life; filters by hook and what keeps people watching; "but/so" not "and then" | C, second-hand | [Creator Science](https://podcast.creatorscience.com/jenny-hoyos/), [vidIQ](https://vidiq.com/blog/post/how-jenny-hoyos-gets-10m-views-per-youtube-short/) | Yes |
| Zach King's team dumps 100+ ideas, votes, then mocks up the pitch before producing; bases ideas on wishes and fears; cut dialogue to cross languages | C, second-hand | [Nouns News](https://nouns-news.beehiiv.com/p/zach), [Khaleej Times](https://www.khaleejtimes.com/uae/dubai-why-zach-king-turned-down-a-100000-job-offer-to-be-a-full-time-content-creator) | Closest match: visual fiction for families. We could copy the mock-up as one still. |
| Phineas and Ferb writers ask for the "funniest, stupidest way" the premise could go | C, second-hand | [Cartoon Brew](https://www.cartoonbrew.com/interviews/phineas-and-ferb-creators-talk-about-launching-new-season-in-a-tiktok-fueled-era-247440.html) | TV, but siblings, kids and a mom who must not find out |
| "In this town" guide: strange rule, newcomer breaks it, we learn why; "live or die on the premise" | D | [BloxDevGuides](https://bloxdevguides.com/guides/in-this-town-roblox-video/) | Same genre; agrees with our 10 transcripts |

I found **no first-hand interview with a Roblox-style story creator** (Mashles, Gneef, Kip, Gelo) on choosing ideas. That is a real gap.

### (d) Research on children and stories

| Finding | Grade | Source | Use |
|---|---|---|---|
| Children recalled concepts with a single impossible feature more often and in more detail, at once and a week later; concepts with two gave similar results | B, peer-reviewed | [Banerjee et al. 2013](https://onlinelibrary.wiley.com/doi/full/10.1111/cogs.12037) | Impossible things are retellable. "One only" is my production rule, not their result. |
| 2-3-year-olds learned better after impossible events, not after merely unlikely ones (335 children) | B | [EurekAlert, PNAS 2024](https://www.eurekalert.org/news-releases/1063078) | A clear impossibility beats a mild oddity for attention. Lab learning, not video choice. |
| 6-year-olds, not 5-year-olds, punished unfair splits between strangers, sometimes at a cost; also seen in six societies | B | [Cognition 2015](https://www.sciencedirect.com/science/article/abs/pii/S001002771400170X), [2025 study](https://www.nature.com/articles/s44271-025-00220-x) | Injustice plus a fair payback is understood from about age 6 |
| Awe, anger and anxiety raise sharing; sadness lowers it | B, newspaper articles, adults | [Berger & Milkman](https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf) | Our mild amusement may be too weak to share |
| YouTube lists content that encourages negative behaviour, or is sensational or misleading, as low quality for kids; this can affect a channel | A | [YouTube Help](https://support.google.com/youtube/answer/10774223?hl=en) | The liar must lose, and scares must resolve |

---

## 3. Premise size: two scores

**Recognition (R), scored first.** How many viewers already feel the start?
- **R0** needs explaining. **R1** I know someone like that. **R2** that is my house: a repeated moment, or a wish or fear nearly every child holds.
- **R0 is a rejection at any level.** This is the lesson of the family + impossible table.

**Level (L).** How far does it go past an ordinary day?

| Level | Definition | Sister examples | Town examples |
|---|---|---|---|
| **1** | Small, private, fixed in a minute | Sister hides the good spoon · Sister takes the window seat | Everyone wears a hat on Tuesdays · Nobody likes squeaky shoes |
| **2** | It costs a child something they care about, or it happens *every time* | Sister always says "five more minutes" in the bathroom · Sister tells you the end of your bedtime story | Everyone gets one complaint a week · You can't borrow without giving back something better |
| **3** | Possible, but absurdly out of proportion, with an audience or a clock | Sister charges Grandma an entry fee at the front door · Sister holds a press conference about the broken lamp | The last kid picked up must run the school till morning · Families swap dinners at six, and one house never opens |
| **4** | One impossible thing enters an ordinary place, and it hits the hero | Sister's old sweater makes whoever wears it talk like her · The lost socks behind the dryer have built a village | Your hand sticks to anything you won't share · The bridge only lets you cross if it likes your joke |
| **5** | The impossible thing changes everybody, or flips who has power, and can't be hidden | Sister's bossy voice works on grown-ups and the whole town tidies its room · The town wakes up with Bean as the only grown-up | Something under the town hums every child to sleep, and tonight it stops · The tallest house on the street is breathing |

**The level is not a quality score.** A 140M title ("Mom forgets something at the mall") is R2-L2. Our hits are R1-R2 at L2. Level is the lever we have not tested.

### What moves a premise up a level

| Lever | From → to | What the evidence says |
|---|---|---|
| **Repetition** ("every time") | L1 → L2: "takes a cookie" → "takes one bite of everything I own" | Strongest link with 10M+ family titles (58 % vs our 20 %) |
| **Injustice** | L1 → L2: a mess → I'm punished for her mess | Our own hits; age-6 fairness research. Not common in the 10M+ titles |
| **Out-of-proportion reaction** | L2 → L3: sister complains → sister calls a trial | 6.5x more common at the top, but only 5 titles |
| **Public audience inside the story** | L2 → L3: Mom sees → the whole street sees | Weak title evidence; helps the picture [judgement] |
| **Clock** | L2 → L3: Mom will be home → Mom is home in 60 seconds | No title effect found; good for the middle [judgement] |
| **Reversal of power** | L3 → L5: sister bosses me → sister commands the adults | "OWNED" family: 6 of 15 over 1M; "Moms' 1000 yeses" 6.8M |
| **Impossibility** | L3 → L4 | No lift alone; **needs R2** |
| **Visible transformation** | L3 → L4: she acts big → she *is* big | Few titles ("moms Grow When You Love Them" 14M); gives a readable frame 1 |
| **Taboo** (kid version: the thing Mom forbade, the door nobody opens) | adds tension, not a level | Crowded in titles; useful in town stories |

**Bigger without leaving the family or the safe zone**
- Raise the *amount*, the *audience* or the *power*, not the danger. Nobody is hurt, lost for good or abandoned by a parent.
- The impossible part is what makes it safe: a child can't copy a sister who ties down the sun. Avoid the *possible* dangerous version (roofs, locked boxes, sprays, strings around necks).
- One impossible thing per story, explained by the picture, not a sentence.
- The person who misuses the power loses by that same power.

---

## 4. The premise test

All ten are yes/no. **Questions 1-4 are knock-outs.** At least 8 of 10 to go on. Someone other than the writer should answer 1, 2 and 4.

| # | Question | Why |
|---|---|---|
| 1 | **Is it R2, or R1 with injustice (sister) or R1 with a loved one at risk from the first seconds (town)?** Finish: "You know when your sister always..." or "Every kid has wished/feared that..." | 10M+ family titles; family + impossible fails without it |
| 2 | **Can a 7-year-old retell it in one sentence without "because"?** | Single-violation recall study; explained premises ("wore 41 of my lies") sit at the bottom |
| 3 | **Does frame 1 show what is wrong with the sound off?** No reading, no arithmetic | Advent calendar against chocolate; Hoyos's mute test |
| 4 | **Kid-safe:** nothing a child could copy and be hurt by, no parent abandoning a child, scare resolved, liar loses, no brands | Owner rule; YouTube quality principles |
| 5 | **Is there a picture nobody has seen?** Describe it in 12 words, no plot | Zach King's mock-up step; "tug of war" 72M is one picture |
| 6 | **Is it a category, not a case?** Does the title survive if you swap the object? | 68 % of our titles need the object, 11 % of theirs |
| 7 | **Does one named person lose something, and do we see it in 5 seconds?** | Our 30.3K against 10.6K on injustice; town hits put a loved one at risk |
| 8 | **Is there a third step?** Write: "it starts as __, then __, then __". Each must be a new picture | Memo's progression; quest-chain rule |
| 9 | **Does the ending turn the premise on whoever used it?** With a mechanism we have not used in the last 10 Shorts | "Villain loses to his own rule" in the reference notes; most of our recent endings are the same pride trap |
| 10 | **Is there a named person to send it to?** "Send this to the sister who __": the blank is a habit, not an event | Shares near 0; arousal research. The weakest-proven question |

**Back-check on our own Shorts** (I knew the results, so this shows the test is usable, not that it predicts):
- **Story WAY worse (33.7K):** fails only 5. **Secret chocolate (34.5K):** fails 5 and 6.
- **Hidden presents (2.4K):** fails 3 (a held present looks normal), 5 and 7 (nobody loses anything).
- **Advent calendar (2.4K):** fails 3 and 6. **Gravity at noon (1.5K):** fails 1 and 7 (R1 at best, and Poppy is in danger only about halfway in).

**Gate:** write 10 premises, test them, make one rough still of the top three, show it for one second to someone who hasn't read them and ask "what's wrong here?" Script only what they can answer.

---

## 5. The hook method

**Replaces** "write 3 hooks, score 0-2 on five items". That scored the *sentence*. In the feed the picture arrives first, and most of our lines already pass.

### Step 1: choose the opening type

| Type | Frame 1 | Best for |
|---|---|---|
| **A. Mid-crime** | The culprit doing it, victim too late | Sister L2-L3. Proven for us, overused |
| **B. Blame lands** | Innocent person holding the evidence, accuser arriving, real culprit visible behind | Sister with injustice |
| **C. Aftermath** | The absurd end state; "how?" is the question | L3, anything with scale |
| **D. Wrong normal** | Something impossible, everyone calm, one person horrified | Sister L4-L5 |
| **E. Rule on a victim** | The rule already happening to one named person | Town |
| **F. The exception** | A whole crowd doing X, one small person not | Town |

No more than two of the same type in a row. Never open on: a plan, a character entering, a discovery that must be named, a clean room, or the narrator explaining a rule over an empty street.

### Step 2: build frame 1 before the first line
Frame 1 must hold **one face with a readable emotion + one thing that is clearly wrong + a visible link between them** (holding, pointing, stuck in, standing under). Two bodies at most in a 9:16 close shot; crowds only for type F. Already moving on frame 0. Nothing that has to be read. Keep the wrong thing off the caption band.

### Step 3: give the first line one job
The line says **what the picture can't**: who it belongs to, who gets blamed, or what it costs. If it describes the picture, cut it.
- Sister: 7 words or fewer, over by 2.5 s. Town: rule plus price in 10-12 words, over by 4 s.

### Step 4: first 5 seconds

| Time | Acted sister story | Narrated town story |
|---|---|---|
| 0.0-0.5 | Frame 1, movement and one sound; voice starts by 0.2 s | Frame 1: the rule happening to someone |
| 0.5-2.5 | Line 1: what is at stake or who is accused | The rule |
| 2.5-4.0 | **It gets worse:** the reply makes it unfair, or a second wrong thing is seen | The price, on a face we'll follow |
| 4.0-5.0 | A new picture opens the question the middle answers | First comic consequence, or the named kid breaks the rule |

Measured speech in our files: Dottie 2.1 words/s, Mom 1.95, Bean 2.7, kid narrator 3.3 (some episodes are sped up). Plan on **9-11 words** in a sister opening and **12-15** in a town opening.

### Step 5: check it, don't score it
1. **One-second still:** a fresh person says what is wrong and who is in trouble.
2. **Line alone:** read line 1 to them. They can say what might happen next. "Nothing" is a fail.
3. **Promise check:** the thing in frame 1 is still in the story at 50 %, and the ending answers it.
4. **Two openings, two types,** for every script. Pick by check 1, not taste.
5. Log the type in `publish.md` and compare *stayed to watch* by type after 6-8 Shorts per type.

### Rewrites: five openings, two ways each
Word counts exclude sound effects. Each stays true to the existing story.

**1. Secret chocolate (hit, 34.5K).** Now: Mom shouts, Dottie blames, Bean denies.
- **B, Blame lands.** *Frame 1:* Bean asleep, a chocolate wrapper on his forehead; Dottie behind, mouth ringed brown, tiptoeing away; Mom's shadow across both. Mom: "WHO ate my SECRET chocolate?!" · Dottie spins round, points: "HE did!" · wrapper drops onto Bean's nose: "I was ASLEEP!" (10 words). *Change:* the viewer knows the truth before the first word.
- **C, Aftermath.** *Frame 1:* Bean sitting up in a torch beam, two brown handprints on his pyjamas, far bigger than his hands. Bean: "That's not MY hand!" · Mom: "My SECRET chocolate. GONE." · Dottie puts both hands behind her back: "Wow, Bean." (10 words). *Change:* opens on a clue children can solve.

**2. Wall drawing (hit, 31.5K).** Now Mom arrives after three lines.
- **A, Mid-crime, faster.** *Frame 1:* a wall-sized portrait of Dottie wearing a crown, Dottie adding the last stroke, Bean tiny below. Bean: "Dottie, NO! Not the WALL!" · Dottie throws the marker: "CATCH!" · he catches it as the door opens. Mom: "What is THAT?!" (9 words). *Change:* the blame lands inside 5 s.
- **B, Blame lands.** *Frame 1:* Bean with the marker, frozen in Mom's shadow, the giant drawing behind him signed BEAN in huge letters, Dottie clean-handed at the edge. Bean: "I didn't even DRAW it!" · Mom: "It says BEAN." · Dottie waves with inky fingers (8 words). *Change:* the frame-up is worse, and the inky fingers are a clue. The signature is a bonus, since the picture must work unread.

**3. Hidden presents (flop, 2.4K, 52 % stayed).** Now: "I found the hidden PRESENTS!" Nothing is wrong yet.
- **D, Wrong normal.** *Frame 1:* a present as big as a fridge, bulging outward, Dottie hugging it and Bean backing away. Bean, whispering: "Dottie... presents don't shake BACK." · Dottie: "It's MINE." · it hops one step towards them (7 words). *Change:* the best line, now line 9 of 16, becomes the hook. The sock gags run with that box behind them.
- **B, Blame lands.** *Frame 1:* twenty ripped boxes, Bean buried to the neck with a sock on each ear, Dottie spotless beside him. Dottie: "MOM! Bean opened them ALL!" · Bean: "They're all SOCKS!" · slippers in the doorway. Bean: "YOU woke me UP!" (12 words, tight; drop "ALL" if long). *Change:* adds the victim the original lacked.

**4. Advent calendar (flop, 2.4K).** Now it needs date arithmetic.
- **C, Aftermath.** *Frame 1:* a calendar as tall as Bean, every door torn open, Dottie's cheeks stuffed like a hamster's. Bean: "You ate all of CHRISTMAS?!" · Dottie, mouth full: "I saved you ONE." · he pulls the last door; it doesn't move (9 words). *Change:* no date needed.
- **A, Mid-crime, unseen angle.** *Frame 1:* from *inside* the last little door: two squashed faces in the opening, both pulling. Bean: "Let GO! It's the LAST one!" · Dottie: "I already BIT it." · the door slams shut on them, and from inside we see a keyhole (10 words). *Change:* a picture nobody has seen, and the keyhole plants the lock without showing who has the key.

**5. Gravity off at noon (flop, 1.5K, 49 % viewed).** Now: rule, repeat, explanation, 30 seconds of jokes before anyone we know is in trouble.
- **E, Rule on a victim.** *Frame 1:* Poppy's shoes leaving the ground, Max's hand gripping her sleeve, hats and a dog already in the air. Narrator: "In this town, gravity turns off at NOON." · her sleeve slips: "And Poppy just let GO." (13 words). *Change:* the danger from the second half is now at second 4. The jokes happen around the rescue.
- **F, The exception.** *Frame 1:* a square full of people hugging lampposts, one small girl in the middle, arms wide. Narrator: "At noon, everybody in this town holds on. Except Poppy." · the bell rings and she rises, delighted, past Max's face (10 words). *Change:* the picture explains the rule.

---

## 6. Thirty premises

Checked against the 44 corpus scripts, the Dec calendar, the Secret Puppy outline and the ideas in our research files. None reuses a trap or a central object. Close neighbours are flagged. All passed questions 1-4 in my own judgement; **nobody else has tested them**, and question 5 still needs the one-second still. For the R1 town ideas (16, 21-25), question 1 only holds if the script puts a named little sister, brother or friend at risk in the opening.

### Sister format (15; eight at L4-L5)

| # | Title idea | Premise | Frame 1 | Twist type | Score |
|---|---|---|---|---|---|
| 1 | When your sister calls DIBS on EVERYTHING | One word and it's hers: the couch, the bathroom, Mom | Everything in the room wears a yellow sticky note, including Bean's forehead and Mom's back | **Own rule turned:** the dishes and the bins have notes too | R2 L3 |
| 2 | When your sister takes you to COURT | A missing sock becomes a trial with the whole street as jury | Bean in pyjamas in a laundry-basket dock, thirty neighbours glaring | **Evidence reveal:** the sock is on the judge's foot, and Dottie is the judge | R1+injustice L3 |
| 3 | When your sister makes her OWN country | A pillow wall crosses the living room, and the bathroom is on her side | Bean hopping, knees together, at a pillow border; Dottie stamping a paper | **Power flips:** the kitchen is in Mom's country, and it's dinner time | R2 L3 |
| 4 | When your sister holds an ELECTION for the couch | Every teddy bear gets a vote, and she owns forty-three | A queue of teddy bears at a ballot box, Bean alone on the other side | **Hidden witness:** one bear is Mom under a blanket | R2 L3 |
| 5 | When your sister replaces you with a MOP | The mop wears his hat, sits in his chair, and nobody notices | Family photo on the wall: Mom, Dottie and a mop in Bean's hat | **Wish backfires:** the mop gets praised for being quiet, and Dottie is told to be more like it | R2 L3 |
| 6 | When Grandma is here in 60 SECONDS | Popcorn up to their waists, the doorbell rings, and they must work together | Two kids waist-deep in popcorn, both staring at the front door | **Ally reveal:** they hide it all, Grandma sits down, the couch crunches, and she takes a handful | R2 L3 |
| 7 | When the WHOLE TOWN thinks your sister is an angel | A parade for the World's Nicest Sister, and only Bean knows | A house-sized balloon of Dottie with a halo, Bean in his pyjamas in its shadow | **Reversal of power:** he's handed the microphone, and she must be nice for as long as he holds it | R2 L3 |
| 8 | When your sister makes your room SMALLER every night | Her wall moves one step each night | Bean in bed, his feet sticking out of a room the size of a cupboard; her room echoes | **Own rule turned:** hers is now so big that Mom moves the washing machine in | R2 L4 |
| 9 | When your sister makes you INVISIBLE | A wizard hat works, and now she gets two turns at everything | Pyjamas standing with nobody inside, Dottie waving at them | **Advantage flips:** nobody can see who keeps moving her things | R2 L4 |
| 10 | When your sister's IMAGINARY friend takes your chair | Everyone says be polite, and then the chair moves by itself | An empty chair wearing a bib, a spoon in mid-air, Bean on the floor | **Ally switch:** the friend is tired of Dottie's rules and likes Bean better | R1+injustice L4 |
| 11 | When your sister turns you back into a BABY | Bean's own mind, a baby's body | Bean in a bonnet and high chair, glaring; Dottie doing aeroplane with a spoon | **Status reversal:** the baby gets carried, cuddled and never blamed, so now she wants to be one | R2 L4 |
| 12 | When your sister's diary writes BACK | He opens it and it already knows he is there | Bean under a torch; ink on the page is drawing his own shocked face | **Owner reveal:** it was Mom's diary as a girl, and it has been telling on both of them | R2 L4 |
| 13 | When your sister wakes up GIANT | She fills the house and Bean must serve her | One enormous eye filling Bean's bedroom window | **Power has a price:** she can't fit through the door to her own party, and only the smallest one can bring it out | R2 L5 |
| 14 | When your sister won't let the SUN go down | Bedtime can't come if the sun is tied to the fence | A rope from the garden fence to a straining orange sun, the street asleep on its feet | **Own rule turned:** tomorrow is her birthday, and tomorrow can't come | R2 L5 |
| 15 | When EVERYONE turns into your sister | Mom, the postie, the baker: same hair, same smirk | A breakfast table with five Dotties pointing at Bean | **Culprit surrounded:** they all say "Dottie did it", and the real one gets the blame for once | R2 L5 |

Neighbours: 5 is not the "robot brother" idea in the 30K study (it's a mop, and the joke is that nobody notices). 11 shares a baby prop with Secret Puppy 3. 13 shares growing with "Kindness Grows". 15 is close to a 206K town title by another channel ("Everybody In This Town Turned Into Me"), so keep it to the blame joke.

### Town format (10)

| # | Title idea | Premise | Frame 1 | Twist type | Score |
|---|---|---|---|---|---|
| 16 | In This Town, Never Leave a Chair EMPTY | Something sits in it, and then it stays for ever | A dinner table with every spare chair upside down, one upright with its cushion slowly sinking | **Threat reframed:** it was only ever waiting to be offered a seat | R1 L4 |
| 17 | In This Town, Grown-Ups Shrink When They Say "LATER" | One "later" is one size smaller; the mayor lives in a matchbox | A shoe-sized dad with a briefcase, his daughter holding out a ball | **Undo by keeping it:** he grows only by doing the thing he put off, one second before he vanishes | R2 L5 |
| 18 | In This Town, Lost Toys Come LOOKING for You | Every toy you lost walks home, one night a year | A line of dusty teddy bears with lanterns, all facing one house | **Threat reframed:** they only came to say goodbye, and one is looking for Grandma | R2 L5 |
| 19 | In This Town, One Kid Holds Up the SKY | It's a different kid every day, and today nobody comes to swap | A small boy, arms up, the sky sagging like a wet blanket, people walking past eating lunch | **Injustice solved by the crowd:** if everybody lifts one finger, nobody has to hold it | R1+injustice L5 |
| 20 | In This Town, NEVER Win a Race | The winner has to race It at midnight | Children running in slow motion, all trying to be last | **Villain beaten by its own rule:** the sister lets It win, so It has to race itself | R2 L5 |
| 21 | In This Town, the Lake Gives One Thing Back Every Night | And takes one thing in exchange | A dripping bicycle on the doorstep, and the front door missing | **Misread villain:** it has been trying to swap until it finds what it lost | R1 L4 |
| 22 | In This Town, Your Front Door Moves at SUNSET | Whichever door you open is somebody else's | A girl opens her bedroom door onto the open sea | **Planted loophole:** doors remember a knock, and her brother has a silly one | R1 L4 |
| 23 | In This Town, the MOON Picks a Best Friend | It comes down to the window and never lets that kid see daytime again | A moon as big as the house, pressed against one small window | **The weakness wins:** the sister who can't sit still teaches it tag, and it has to go and hide | R1 L5 |
| 24 | In This Town, Every Kid Has a RIBBON That Goes Into the Woods | You never pull it. Tonight one is pulling back | A hundred red ribbons from schoolbags into dark trees, one pulled tight | **Reveal of scale:** another town is on the other end, with children just as scared | R1 L5 |
| 25 | In This Town, the School Bus Has One EXTRA Stop | Everyone ducks, and one boy always gets off there | Children hiding below the windows, the door open on an empty field, one boy calmly standing | **Hero reframed:** he goes because someone has to teach it to read | R1 L4 |

Notes: none is a lie rule, a dance or snow. 16, 18, 21 and 25 share the "it isn't really bad" ending, so never run two close together. 17 is the one I would make first: it speaks to the 25-44 adults who are 67 % of our signed-in viewers, and a parent has a reason to send it. 24: ribbon on the bag, never on a wrist or neck. 25: don't show a child leaving with a stranger; he goes alone, in daylight, and we see it's friendly.

### One-joke sibling gags, 15-20 s, one voice line (5)

| # | Title idea | Premise | Frame 1 | Twist type | Score |
|---|---|---|---|---|---|
| 26 | "I'm not TOUCHING you" | Her finger stays one centimetre from his nose all day | Extreme close-up: a fingertip, Bean's crossed eyes | **Role swap:** Mom's finger, one centimetre from hers | R2 L2 |
| 27 | When Mom counts to THREE | "One... two... two and a HALF..." and even the furniture starts tidying itself | Mom's finger up, two kids frozen mid-mess, the lamp leaning away | **Bluff:** at three, Mom has no idea what happens either | R2 L4 |
| 28 | When you hear Mom's CAR | "MOM'S HOME!" and three hours of tidying happen in three seconds | Headlights sweep across a wrecked room and two horrified faces | **False alarm:** it was the neighbour, and they relax just as the real door opens | R2 L3 |
| 29 | When Mom says "who wants to HELP me?" | The children vanish; only their outlines are left in the dust | Two kid-shaped holes in the air, cushions still spinning | **Reversal:** it was help eating pancakes | R2 L3 |
| 30 | When your sister needs ONE more minute in the bathroom | Bean waits so long that cobwebs join him to the door | Bean covered in cobwebs, holding a toothbrush, a plant grown round his leg | **Queue jump:** she comes out, Mom slips in: "One minute" | R2 L3 |

---

## 7. How to find out if this is right
Views are unreliable right now, so wait until a normal sister Short gets its usual first-day reach.
- **Six sister Shorts, same length, ending and opening type.** Three at R2-L4/L5 (suggest 8, 11, 14) and three at R2-L2/L3 *habit* premises (suggest 1, 3, 5).
- **Read:** views on day 3, stayed to watch, % viewed. **Pass for a group:** one of three passes 60K or is still getting over 1K a day on day 3, and stayed to watch is 70 % or more.
- **If the habit group wins,** the fix was recognition, not scale. If neither passes, stop changing premises: the ceiling is audience or channel.
- Mid-size channels break out roughly 1 in 7 or 8 (30K study), so three against three can only show a large difference.

## 8. Rules to bring to Mads
1. **Town narrator.** The rule is an outside third-person narrator. The two big town/world Shorts in our reference notes are told by a kid in the story (23.3M, 22.2M), and our town study says the hits are usually a first-person kid. Suggest one test. [data: ours]
2. **Secret Puppy recap.** Every episode opens with about 8 s that a returning viewer has seen and a new viewer has no reason to want. That breaks the method above. Episodes 1-4 held 43-62 %. Reach also fell then, so not proven. Suggest one episode that opens on today's trouble, with the recap in one line at second 4.
3. **"3 hooks, score 0-2"** (QUALITY.md, Preflight) should be replaced by section 5 if approved. `preflight.mjs` can keep its timing flags.
4. **"Never repeat an object"** should become "never repeat a *mechanism*". Swapping the object while keeping the pride trap is what makes the Shorts feel the same.
5. No conflict found with: no title card, kid-safe, 40-50 s, or the mid-video re-hook. I did not test those.

## 9. What I could not establish
- Whether premise causes the 30K ceiling. Only the test in section 7 can say.
- Stayed-to-watch for most of our Shorts (only a handful are recorded), so opening types can't yet be compared on the right number.
- How the biggest animated story creators choose ideas, in their own words.
- Exact wording of any outside quote (pages blocked).
