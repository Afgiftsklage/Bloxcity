// Script -> finished, checked Short in one command (Mads 22 Dec 2026: "Yes do that": a one-command line from script to video in under an hour).
//   npm run quick -- <ep>                 everything: preflight, voices (see below), timings, staging + camera (if there is no hand-made shots.js), draft, full render, qa
//   npm run quick -- <ep> --draft         stop after the draft (out/<ep>_draft.mp4 + draft_sheet.jpg, ~3 min for 30 s) to judge it before the ~40 min render
//   --estimate    no takes yet: stage and make a silent draft on ESTIMATED line lengths (tools/estimate-voices.mjs; voice-jobs.json is still written), then stop
//   --workers 4   --restage (throw the automatic staging away and make it again)   --keep-going (render although the pre-render checks fail; the final qa still gates)
//   --deliver <dir>   copy the MP4, draft, sheets and qa pictures there when done (e.g. /mnt/project-files/dec28-dibs)
//   --lock <file>     the draft and the full render wait for this flock file (default: $RENDER_LOCK, else /tmp/render.lock when it exists; --lock none = no wait)
// Squint scripts (story.format "squint" or Squint in the cast; room kitchen | bedroom) are staged by the same autostage with the Squint cast, rooms and clay look (web/src/squint-auto.js).
//
// The one step it cannot do alone is ElevenLabs: this cloud has no API access, only Claude's ElevenLabs connector. When takes are missing it writes
// episodes/<ep>/voice-jobs.json (one entry per line: voice, model, text, where the file goes, the credit estimate) and stops with exit code 10.
// Claude runs each job with creative_generate_speech (eleven_v4, generations_count 1, never retried), saves the take to voices_raw/<id>.mp3, and runs quick again.
// Everything else is automatic and resumes where it stopped: each step is skipped when its inputs did not change (tools/make.mjs does the bookkeeping).
//
// Order: preflight (story gate; FAIL stops before any credits) -> voices -> words (offline aligner) -> music (library cue if none is set) -> autostage + framing
// repair loop -> make --draft -> make (frames, video, qa). A hand-made shots.js (no AUTOSTAGED tag in line 1) is never touched.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
const args = process.argv.slice(2), ep = args.find((a, i) => !a.startsWith('--') && !/^--(workers|deliver|lock)$/.test(args[i - 1] ?? '')), has = k => args.includes('--' + k), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
if (!ep || !fs.existsSync(`episodes/${ep}/script.json`)) { console.error('usage: npm run quick -- <ep> [--draft] [--workers 4] [--restage] [--keep-going] [--deliver <dir>]'); process.exit(2); }
const dir = `episodes/${ep}`, E = f => `${dir}/${f}`, workers = String(opt('workers', 4)), t0 = Date.now(), log = [];
// a shared render box: the draft and the full render wait for the render lock (flock), so two agents never render at once. --lock none = no lock
const lockFile = opt('lock', process.env.RENDER_LOCK ?? (fs.existsSync('/tmp/render.lock') ? '/tmp/render.lock' : 'none')), locked = cmd => lockFile && lockFile !== 'none' ? ['flock', lockFile, ...cmd] : cmd;
const readJ = f => JSON.parse(fs.readFileSync(f, 'utf8')), script = readJ(E('script.json')), lines = script.lines ?? [];
const fmt = s => s < 90 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`, clock = d => new Date(d).toLocaleTimeString('en-GB', { timeZone: 'Europe/Copenhagen', hour: '2-digit', minute: '2-digit' });
function step(name, cmd, { soft = false, quiet = false } = {}) {
  const a = Date.now(); console.log(`\n■ ${name}  (${clock(a)} Copenhagen)`);
  const r = spawnSync(cmd[0], cmd.slice(1), { stdio: quiet ? ['inherit', 'pipe', 'pipe'] : 'inherit', encoding: 'utf8' }), secs = (Date.now() - a) / 1000;
  log.push([name, r.status ? (soft ? 'flags' : 'FAILED') : 'ok', secs]);
  if (r.status && !soft) { if (quiet) process.stdout.write((r.stdout ?? '') + (r.stderr ?? '')); report(); console.error(`\nSTOP at ${name}: fix what is listed above and run the same command again.`); process.exit(1); }
  return r;
}
function report() { console.log('\n' + log.map(([n, s, t]) => `${n.padEnd(16)} ${s.padEnd(7)} ${fmt(t)}`).join('\n') + `\ntotal ${fmt((Date.now() - t0) / 1000)}`); }

// 1. story gate before anything costs credits
const voicesMissing = () => lines.filter(l => !fs.existsSync(E(`voices_raw/${l.id}.mp3`)) && !fs.existsSync(E(`voices/${l.id}.wav`)));
if (voicesMissing().length) step('preflight', ['node', 'tools/preflight.mjs', ep], { soft: has('keep-going') });

// 2. voices: Claude's job through the connector
const miss = voicesMissing();
if (miss.length) {
  const jobs = miss.map(l => { const c = script.characters?.[l.speaker] ?? {}; return { line: l.id, speaker: l.speaker, voice_id: c.voice_id ?? null, voice_name: c.voice_name ?? null, model_id: script.tts_model ?? 'eleven_v4', prompt: l.tts, generations_count: 1, save_to: E(`voices_raw/${l.id}.mp3`), credits_estimate: Math.ceil((l.tts ?? '').length * 0.5) }; });
  const noVoice = jobs.filter(j => !j.voice_id).map(j => j.speaker);
  fs.writeFileSync(E('voice-jobs.json'), JSON.stringify({ about: 'Run each with the ElevenLabs connector: creative_generate_speech(prompt, model_id, voice_id, generations_count 1). One call per line, never a retry. Save the take as save_to, then run npm run quick again.', credits_estimate: jobs.reduce((s, j) => s + j.credits_estimate, 0), jobs }, null, 1));
  console.log(`\nVOICES NEEDED: ${miss.length} of ${lines.length} lines have no take. Jobs: ${E('voice-jobs.json')} (about ${jobs.reduce((s, j) => s + j.credits_estimate, 0)} credits at the connector's half price; check the balance first).`);
  if (noVoice.length) console.log(`  no voice_id in script.json characters for: ${[...new Set(noVoice)].join(', ')}`);
  if (!has('estimate')) process.exit(10);
  step('estimate voices', ['node', 'tools/estimate-voices.mjs', ep], { quiet: true });          // --estimate: stage and draft on ESTIMATED line lengths (no sound, no credits); real takes later replace them
}
const estimated = miss.length > 0;

// 3. processed voices + word timings (the offline aligner; Scribe timings are used when scribe.json is there)
const wasEstimated = fs.existsSync(E('voices.json')) && Object.values(readJ(E('voices.json'))).some(v => v.estimated);     // an earlier --estimate run left estimated words.json: align the real takes again
if (!estimated) step('voices', ['node', 'tools/make.mjs', ep, '--to', 'voices']);
if (!estimated && (wasEstimated || !fs.existsSync(E('words.json')))) step('words', fs.existsSync(E('scribe.json')) ? ['python3', 'tools/words-from-scribe.py', ep] : ['python3', 'tools/align-words.py', ep]);

// 4. music: a cleared library cue when the script names none (never a new paid cue here)
if (!script.music) { script.music = { cues: { main: { track: 'mischief', from: 'sneak' } }, source: 'music/library.json "mischief" (the EP05 cue), set by tools/quick.mjs' }; fs.writeFileSync(E('script.json'), JSON.stringify(script, null, 2) + '\n'); console.log('music: none in script.json, using the library cue "mischief"'); }

// 5. staging + camera: written from the script, then re-framed until the framing lint has no shot that fails on most of its frames
const auto = !fs.existsSync(E('shots.js')) || /AUTOSTAGED/.test(fs.readFileSync(E('shots.js'), 'utf8').split('\n')[0]);
if (auto) {
  if (has('restage')) fs.rmSync(E('autostage.json'), { force: true });
  step('autostage', ['node', 'tools/autostage.mjs', ep, '--force']); fs.rmSync(E('shots.prev.js'), { force: true });
  for (let round = 1; round <= 4; round++) {
    step(`retime ${round}`, ['node', 'tools/retime.mjs', ep], { quiet: true });
    step(`framing ${round}`, ['node', 'tools/render-frames.mjs', ep, '--lint'], { quiet: true, soft: true });
    step(`scene ${round}`, ['node', 'tools/check-scene.mjs', ep], { quiet: true, soft: true });
    const r = step(`re-frame ${round}`, ['node', 'tools/autostage.mjs', ep, '--fix', '--force'], { quiet: true }); fs.rmSync(E('shots.prev.js'), { force: true });
    console.log((r.stdout ?? '').trim()); if (/nothing fails/.test(r.stdout ?? '')) break;
  }
} else console.log(`\nshots.js is hand-made: staging left as it is`);

// 6. draft, then the full render with the qa gate
if (estimated) { step('retime', ['node', 'tools/retime.mjs', ep], { quiet: true }); step('draft (silent)', locked(['node', 'tools/draft.mjs', ep, '--workers', workers])); step('snaps', ['node', 'tools/dev/snaps.mjs', ep], { soft: true }); }
else step('draft', locked(['node', 'tools/make.mjs', ep, '--draft', '--keep-going', '--workers', workers]));          // make --draft also runs the one-frame snaps check (tools/dev/snaps.mjs)
if (!has('draft') && !estimated) step('render + qa', locked(['node', 'tools/make.mjs', ep, '--workers', workers, ...(has('keep-going') ? ['--keep-going'] : [])]));

// 7. hand over
const out = [E(`out/${ep}.mp4`), E(`out/${ep}_draft.mp4`), E('out/draft_sheet.jpg'), E('qa/review.jpg'), E('qa/first.jpg'), E('qa/flags.jpg')].filter(f => fs.existsSync(f));
if (opt('deliver')) { fs.mkdirSync(opt('deliver'), { recursive: true }); for (const f of out) fs.copyFileSync(f, `${opt('deliver')}/${f.split('/').pop()}`); console.log(`copied ${out.length} files to ${opt('deliver')}`); }
report(); console.log(out.map(f => '  ' + f).join('\n'));
