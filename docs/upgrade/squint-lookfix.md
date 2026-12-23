# Squint look fix (22 Dec 2026, keep-going run 1)

Cold AI viewers named five faults in the Squint look (prints read as blood or blobs, Squint points at nothing, Wren's skin grey, Mom stiff, jagged foot shadows).
The run fixed them on a frozen set of 8 pilot-1 stills, with 3 fresh cold viewers each round. Stills, scores and log: `/mnt/project-files/squint/lookfix/`,
`/mnt/project-files/goals/2026-12-22-squint-lookfix.md`.

Everything is opt-in, so delivered and booked episodes look exactly as before.

| switch | where | what |
|---|---|---|
| `dressKitchen(s, { squint: { point: true } })` | squint-kitchen.js -> Squint2 | When an arm is raised or held out, the mitten closes and one clay index finger sticks out. The hand rolls so the thumb is on top. One finger at a time. It is off while he is lifted, and for a side in `s.sq.noPoint`. |
| `new Prints(s, { tone: 'berry' })` | squint-kitchen.js -> jamPrint | Lighter strawberry red with more seeds. |
| look `mom4` | squint-family.js | Head 1.24, neck 2.2 cm shorter, each trouser leg slimmed round its own middle, slippers 0.82, `elbows: 22`. |
| `soften(s.mom)` | squint-family.js | Call in afterActing before hands are placed. It bends elbows the acting left dead straight. |

Staging rules learned:
- A point needs its target in the same picture. Pointing at someone off-frame read as "points at nothing" with all 3 viewers in every round.
- Mom arriving with a hand on her hip read as natural. Arms swinging while she walks read as a mannequin.

Pilot 1 with the fix: `squint-lookfix-pilot1.patch` (apply to episodes/squint_p1/shots.js, then redraw). Not applied: pilot 1 is booked as rendered.
