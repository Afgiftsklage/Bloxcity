# Making of dec12 — "When your sister's PHONE snitches on her" (Sister Stories #17)

## Why this episode
Mads (10 Dec) asked whether to aim older than ~9 with teen characters. Council (6 advisors, blind review): no pivot, run ONE genre test inside the format that already works.
Channel data (Windsor, 30 days): 25-44 = 68 % of viewers, 13-24 = 14 %, 59 % female, 100 % Shorts feed. So the audience is already older than the kid
characters; the test is whether a teen sister and a teen-world object (her phone) lift stayed-to-watch and the 13-24 share. Verdict: /mnt/project-files/council/2026-12-10-older-audience-verdict.md.

## Story
Jade dances for her phone on the shelf, backs into Mom's tall mirror, CRASH. "Relax. YOU'RE getting blamed for this." Mom punishes Bean.
[REHOOK] Mom notices the phone on the shelf. Trap = Jade's pride: "Filming a DANCE? I'd LOVE to see it." She plays it... the phone recorded the crash
AND her own line (the replay re-uses take L03). "...Oops." "BUSTED!" Mom takes the phone. Loop: a SECOND phone from her hoodie, frame 1 again.

## New in the engine
- Bendy rig (Mads: "animate them more, arms can now bend"): `characters.x.bend = true` splits arms and legs at mid-height (elbow/knee joint groups +
  a joint ball). `pose()` takes `elbowL/elbowR/elbows` and `kneeL/kneeR` in degrees of forward flex; held props ride the forearm; unposed elbows relax at 14°.
- `episode.beforeRender(stage, info)` hook (main.js) — used here to render the phone camera into a render target so the phone screen shows Jade live.
- `stage.THREE` is set before `setup()`, so shots.js stays import-free for retime.
- Remotion card style `rec`: phone-recording overlay (corner brackets, blinking REC dot, mm:ss timer) for the replay.

## Cast
Bean (Liam +3.5), Jade = lib/char_town_teen at 1.06, hat hidden, long box hair, lilac hoodie, voice Penelope tJx7PsKA0xKckfV0qHhK +0.5 (library "Teen, Joyous and Expressive"),
Mom (Sarah +1.5). ~370 credits for 16 takes.

## What went wrong / lessons
- Camera specs are resolved at the shot's start: a character who turns during the shot ends up showing her back. Pre-turn in the previous beat.
- The red book the phone leaned on blocked the phone-camera shot; the camera now sits on the lens line behind the phone.
- First staging put Jade 0.4 m from Mom (scale 1.65): bodies intersected in every late shot. Keep 0.6 m+ from Mom.
- In 9:16 a camera "in front of" a character facing another character lands inside the other one: use the yaw away from the partner.

## Listen before posting
L13 (gasp + "Oops"), L03 (also used in the replay), L09 "Hmm", L14 "BUSTED!", and Jade's new teen voice overall.
