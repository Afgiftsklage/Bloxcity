# Overnight research — 30 Nov → 1 Dec 2026

Data: `research/overnight/` (runner `overnight.py`, searches `queries-dec.txt`).
- `channel_snapshots.csv`: @tales_of_bloxcity Shorts view counts at 21:18, 01:01 and 06:50 UTC (hourly was planned; the cloud container was restarted twice and killed the job).
- `niche_dec.jsonl`: 40 searches × 2 filters (Shorts, "uploaded this week") → 1,519 unique videos with view counts.
Same caveat as PUBLISHING.md: search results favour winners and channel size matters more than wording. Treat as direction.
Likes, upload dates and retention were not available (YouTube rate-limited watch pages; the API/Studio was not reachable from this session).

## 1. Our channel overnight (9.5 h)
| Video | 21:18 | 06:50 | Gain |
|---|---|---|---|
| When your sister steals your cookies EVERY night 😭🍪 | 28K | 29K | +1K |
| In This Town, a Monster Copies Your MOM'S Voice 😨🚪 | 11K | 13K | **+2K (fastest)** |
| POV: You sneak video games at 3 AM 🎮😭 (EP05) | 1.7K | 2.3K | +600 |
| When your sister eats your hidden cake 😭🍰 (newest) | 724 | 1.1K | +376 |
| When your sister blames EVERYTHING on you 😭 | 22K | 22K | flat |
| He touched the cake at 3 AM… 😳🍰 (EP01) | 14K | 14K | flat |
| older ghost / window / box videos | — | — | flat |

Read: the channel's top 4 are all either **"When your sister…"** or **"In this town + monster"**. The monster video is still being pushed; EP01 and the second sister video have stopped growing. Old vague titles get nothing.

## 2. Niche: which words go with views (median views, n)
| Title contains | n | Median | >1M |
|---|---|---|---|
| all results (baseline) | 1519 | 8.0K | 191 |
| **Grinch** | 32 | **54K** | 8 |
| **😭 emoji** | 124 | **18K** | 26 |
| **sister** | 96 | **15K** | 11 |
| "When your/you …" | 31 | 13K | 8 |
| Christmas/holiday words (any) | 412 | 12.7K | 54 |
| mom / brother / monster-ghost | 128 / 81 / 133 | 10K | 14 / 9 / 13 |
| Santa / Elf | 87 / 79 | 9.5K / 8.3K | 9 / 10 |
| POV | 53 | 5.2K | 4 |
| snow / winter | 59 | 5.0K | 3 |
| dad | 56 | 5.0K | 5 |
| "In this town/world" | 185 | 4.4K | 3 |
| 3 AM / midnight | 93 | **1.9K** | 11 |

Changes vs the November study in PUBLISHING.md:
- **"POV" and "In this town" are saturated in December results** (medians 5.2K / 4.4K, below baseline). The Nov "POV ~234K" number came from a handful of giants. Our EP05 POV title (2.3K) fits that.
- **"3 AM" is now the weakest hook in the set** (median 1.9K): lots of copycats. EP01 worked, the format is now crowded.
- **Sister + 😭 + "When your…" is the strongest repeatable combo**, in the niche and on our own channel.

## 3. December / trending topics (this-week uploads and all-time holiday hits)
- **Christmas family chaos** is huge: "Waking up 16 kids for Christmas like…" 728M, "Christmas Shopping With Mom Be Like" 14M, "Every kid gamer at Christmas" 20M, "I Found My Future Christmas Presents 🎁" 2.2M (this week).
- **Grinch** is the best-performing holiday character (Grinch vs Santa series 77M / 50M).
- **Elf on the Shelf gone wrong / creepy** works ("Something is wrong with my elf on the shelf 😳" 32M).
- **Fake Santa** in Roblox-animation style: "Fake Santa – 99 Nights in the Forest | ROBLOX ANIMATION" 25M.
- Still Thanksgiving spill-over this week (mom + food relatable), and sibling "caught" stories ("Big Bro Left Lil Bro to Get Caught… 💀😂" 2.5M this week).
- New Year and snow day content is small so far; post those after 20 Dec.

## 4. Episode ideas for December (best first)
1. **When your sister finds the hidden presents 😭🎁**: sister + 😭 + presents; one room at night, fake-out = the present is moving.
2. **When your sister tells Santa EVERYTHING you did 😭🎅**: blame format of our 22K video, Santa as the judge.
3. **In This Town, the Grinch steals ONE thing from every house 😨🎄**: our fastest-growing format plus the strongest holiday character. Use an original green grump, not the Grinch design itself, and keep "Grinch" out of the title if it would read as using the character.
4. **When your Elf on the Shelf moves while mom is watching 😳🧝**: creepy-elf trend.
5. **When your little brother catches FAKE Santa 😭🎅**: fake-Santa trend.

Post Christmas episodes from now until ~22 Dec; holiday search interest drops sharply after 25 Dec.

## 5. What makes a good Short (outside guidance, blog-grade sources)
Consistent across sources (not official YouTube): the first 1–2 s decide whether the Short is pushed beyond a test audience (swipe-away), after that percentage viewed and rewatches matter; cut dead air, change the picture every few seconds, burn in captions, loop the end into the start. The pipeline already does all of this (see README). Sources: vidiq.com/blog/post/youtube-shorts-algorithm, socialync.io/blog/youtube-shorts-algorithm-2026.

## 6. Next time
- Add YouTube Studio data (retention, swipe-away % per video). That is the one number that would say *why* EP05 lags. It needs a logged-in browser on the owner's machine or a YouTube connector.
- Re-run `research/overnight/overnight.py` weekly in December; the "this week" filter catches risers.
