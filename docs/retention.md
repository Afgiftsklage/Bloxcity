# Shorts retention check

`npm run retention -- <file> [--ep <episode>]` reads where viewers of a published Short left and names the spoken line at each drop. Full help: `python3 -I tools/shorts-retention.py --help`.

## When
At 72 h after a Short goes live (after the second wave), and before writing the next Short in the same format.

## Getting the curve (no Studio needed)
Windsor connector `youtube`, `get_data`:
- fields `video, elapsed_video_time_ratio, audience_watch_ratio, relative_retention_performance`
- filter `[["video","in","[\"<videoId>\"]"]]`, date range covering the Short's life
Save the rows to a JSON file and pass it with `--ep <episode folder>` (or `--map id=ep,id=ep` for several). A Studio "Audience retention" CSV works too (`--id <videoId>`).

## What the first test showed (23 Dec 2026, 2 hits vs 3 flops; samples in research/retention/)
- Hits keep 67-78 % of views to the last frame and lose 3 % in the last 10 %. Flops keep 24-37 %.
- dec14 crypto and dec12 phone lost 39-46 % of the remaining viewers during the spoken end line ("Send this to your brother...", "Follow for more!"). This supports the 22 Dec rule: follow CTA as on-screen text only, no spoken end line.
- Both also had a one-step cliff at ~5 s (line 2). sp03 lost 25 % at line 2, the recap ("But Mom says we can NEVER have pets.").
- Thresholds are first guesses; update the table in the tool's help as more Shorts are checked.
