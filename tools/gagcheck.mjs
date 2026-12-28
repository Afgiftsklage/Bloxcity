// The gag kit's check (27 Dec 2026): did the scripted gags make it into the video, with no hand staging?
//   node tools/gagcheck.mjs <ep> [--video x.mp4]      default video: out/<ep>.mp4, else out/<ep>_draft.mp4
// Writes episodes/<ep>/qa/gags.jpg (one lettered strip of 3 stills per gag, shuffled, no captions or line ids on it), gags-key.json (letter -> gag, line;
// for whoever scores the blind reader, not for the reader) and gags-brief.md (the script lines a blind reader matches the letters to). Prints:
//   STAGING   shots.js is exactly what tools/autostage.mjs writes from script.json (zero per-episode staging code), or where it differs
//   CHANGE    the longest stretch with no visual change (a cut, or the picture drifting far enough from the stretch's first frame); target <= 4 s
//   GAGS      how many gag beats are on the sheet
// Score a reader's answer with: node tools/gagcheck.mjs <ep> --score "A=L07,B=L10,..."
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import sharp from 'sharp';
import { makeWhen } from '../web/src/engine/when.js'; import { label } from './lib/media.mjs'; import { launchChromium, startVite } from './lib/browser.mjs';
const args = process.argv.slice(2), ep = args.find((a, i) => !a.startsWith('--') && !/^--(video|score)$/.test(args[i - 1] ?? '')), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
if (!ep || !fs.existsSync(`episodes/${ep}/script.json`)) { console.error('usage: node tools/gagcheck.mjs <ep> [--video x.mp4] [--score "A=L07,..."]'); process.exit(2); }
const dir = `episodes/${ep}`, out = `${dir}/qa`; fs.mkdirSync(out, { recursive: true });
const script = JSON.parse(fs.readFileSync(`${dir}/script.json`)), gags = script.stage?.gags ?? [];
if (opt('score')) {
  const key = JSON.parse(fs.readFileSync(`${out}/gags-key.json`)), ans = Object.fromEntries(opt('score').split(',').map(x => x.trim().split('=').map(s => s.trim().toUpperCase())));
  // "repeat": "<name>" on gags the script repeats on purpose (the same theft twice): a reader can't tell those apart from stills, so the same-name lines count as one.
  // Mark repeats in script.json BEFORE a reader sees the sheet; the strict score is always printed beside it.
  const reps = {}; for (const g of gags) if (g.repeat && g.line) (reps[g.repeat] ??= new Set()).add(g.line.toUpperCase());
  let ok = 0, strict = 0; for (const k of key) { const want = k.line.toUpperCase(), said = ans[k.letter], exact = said === want, same = !exact && k.repeat && reps[k.repeat]?.has(said); strict += exact; ok += exact || !!same;
    console.log(`${exact ? 'MATCH' : same ? 'MATCH (repeat)' : 'MISS '} ${k.letter} = ${k.line} (${k.what})${exact ? '' : `  reader said ${said ?? 'nothing'}`}`); }
  console.log(`\nBLIND READER ${ok}/${key.length} gag beats matched to their line (repeats marked in the script count as one)\nSTRICT ${strict}/${key.length} (exact line only)`); process.exit(ok === key.length ? 0 : 1);
}
const video = opt('video') ?? [`${dir}/out/${ep}.mp4`, `${dir}/out/${ep}_draft.mp4`].find(f => fs.existsSync(f));
if (!video) { console.error(`${ep}: no video yet`); process.exit(2); }
let bad = 0;

// 1. zero per-episode staging code
const shots = fs.readFileSync(`${dir}/shots.js`, 'utf8'), gen = spawnSync('node', ['tools/autostage.mjs', ep, '--print'], { encoding: 'utf8' }).stdout;
const strip = s => s.split('\n').filter(l => !/AUTOSTAGED by tools\/autostage\.mjs on/.test(l)).join('\n').trim();
if (!/AUTOSTAGED/.test(shots.split('\n')[0])) { console.log('FAIL STAGING  shots.js was edited by hand (no AUTOSTAGED tag)'); bad++; }
else if (strip(shots) !== strip(gen)) { const a = strip(shots).split('\n'), b = strip(gen).split('\n'), i = a.findIndex((l, k) => l !== b[k]); console.log(`FAIL STAGING  shots.js differs from autostage --print at line ${i + 2}: ${a[i]?.slice(0, 90)}`); bad++; }
else console.log('PASS STAGING  shots.js = autostage output (no per-episode staging code)');

// 2. visual change at least every 4 s (10 frames a second, 72x128 grey)
const W = 72, H = 128, raw = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `fps=10,scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 }).stdout, N = raw.length / (W * H);
const fr = i => raw.subarray(i * W * H, (i + 1) * W * H), diff = (a, b) => { let s = 0; for (let k = 0; k < a.length; k++) s += Math.abs(a[k] - b[k]); return s / a.length; };
let start = 0, longest = 0, at = 0; const CUT = 20, DRIFT = 6;   // frozen 27 Dec 2026 (grey 0-255 mean abs: frame noise ~1.5, a cut 40+)
for (let i = 1; i < N; i++) { if (diff(fr(i), fr(i - 1)) > CUT || diff(fr(i), fr(start)) > DRIFT) { if ((i - start) / 10 > longest) { longest = (i - start) / 10; at = start / 10; } start = i; } }
if ((N - start) / 10 > longest) { longest = (N - start) / 10; at = start / 10; }
const chOk = longest <= 4; if (!chOk) bad++; console.log(`${chOk ? 'PASS' : 'FAIL'} CHANGE   longest stretch with no visual change ${longest.toFixed(1)} s (from ${at.toFixed(1)} s); target <= 4 s`);

// 3. the gag sheet for a blind reader
const tl = JSON.parse(fs.readFileSync(`${dir}/timeline.json`)), when = makeWhen(tl);
const SEEN = new Set(['bite', 'hold', 'throw', 'slide', 'drop', 'push', 'pop', 'squirt', 'reel', 'follow', 'pratfall', 'reveal', 'paw', 'shake', 'spin', 'grow', 'move', 'level']);
const DUR = { bite: 0.9, reveal: 0.3, hold: 1.0, throw: 0.6, slide: 1.0, drop: 0.5, push: 1.1, pop: 3.0, squirt: 1.6, reel: 2.0, follow: 1.0, pratfall: 1.0, paw: 1.0, shake: 1.0, spin: 0.6, grow: 1.0, move: 0.6 };
const tOf = g => { const b = when(`b:${g.line.toLowerCase()}`); if (g.at == null) return b; if (typeof g.at === 'number') return b + g.at; if (/^[+-]/.test(g.at)) return b + +g.at; return when(g.at); };
const lineAt = t => { const bt = tl.beats.filter(x => x.start <= t + 0.01).at(-1); return bt ? bt.id.toUpperCase() : null; };   // a pop belongs to the line it bursts on (the payoff the reader sees)
const beats = gags.filter(g => g.line && SEEN.has(g.do) && g.beat !== false).map(g => { const t = tOf(g); return { g, t, d: g.dur || (g.until ? when(g.until) - t : 0) || DUR[g.do] || 1 }; });
// one beat per prop and line (a prop that is revealed and then thrown on the same line is one gag), the first of them
const RANK = ['pop', 'squirt', 'drop', 'push', 'move', 'pratfall', 'bite', 'throw', 'slide', 'reel', 'follow', 'paw', 'shake', 'spin', 'grow', 'reveal', 'hold', 'level'];
beats.sort((a, b) => RANK.indexOf(a.g.do) - RANK.indexOf(b.g.do) || a.t - b.t);                          // per prop and line, its biggest action stands for it
const seen = new Set(), list = beats.filter(b => { const k = `${b.g.line}|${b.g.prop ?? b.g.who}`; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.t - b.t)
  .filter((b, i, a) => { const x = a.slice(0, i).find(x => x.g.line === b.g.line && Math.abs(x.t - b.t) < 0.5); if (x) x.d = Math.max(x.d, b.t + b.d - x.t); return !x; });   // the stills of a merged moment run to the end of its last part (a ball that knocks a jar off)          // two props moving at the same moment = one gag moment
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; const order = list.map((b, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const tw = 216, th = 384, tiles = [], key = [];
// the stills come from the scene renderer (the frames the video is made of, before captions and cards are laid on): the reader must match the ACTION, not the words
const { server, port } = await startVite(5188), browser = await launchChromium(), page = await browser.newPage(); page.on('pageerror', e => console.log('PAGE ERROR', e.message));
await page.goto(`http://localhost:${port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 300000 });
for (const [n, i] of order.entries()) {
  const b = list[i], letter = String.fromCharCode(65 + n), ts = b.g.do === 'pop' ? [b.t + b.d * 0.5, b.t + b.d - 0.1, b.t + b.d + 0.12] : b.d > 2 ? [b.t + 0.3, b.t + 0.9, b.t + 1.5] : [b.t + b.d * 0.2, b.t + b.d * 0.6, b.t + b.d + 0.15];
  const imgs = []; for (const t of ts) { const f = Math.max(0, Math.min(tl.frames - 1, Math.round(t * tl.fps))); imgs.push(await sharp(Buffer.from((await page.evaluate(n => BT.png(n), f)).split(',')[1], 'base64')).resize(tw, th).toBuffer()); }
  const strip = await sharp({ create: { width: tw * 3 + 8, height: th + 34, channels: 3, background: '#2a2a33' } }).composite([{ input: label(`  ${letter}`, tw * 3 + 8, 34, { size: 22 }), left: 0, top: 0 }, ...imgs.map((im, k) => ({ input: im, left: k * (tw + 4), top: 34 }))]).png().toBuffer();
  tiles.push(strip); key.push({ letter, ...(b.g.repeat ? { repeat: b.g.repeat } : {}), line: b.g.do === 'pop' ? lineAt(b.t + b.d) : b.g.line, what: `${b.g.do} ${b.g.prop ?? b.g.who}`, t: +b.t.toFixed(2) });
}
const cols = 2, sw = tw * 3 + 8, sh = th + 34, gap = 10;
if (tiles.length) await sharp({ create: { width: cols * (sw + gap) + gap, height: Math.ceil(tiles.length / cols) * (sh + gap) + gap, channels: 3, background: '#15151a' } })
  .composite(tiles.map((t, i) => ({ input: t, left: gap + (i % cols) * (sw + gap), top: gap + Math.floor(i / cols) * (sh + gap) }))).jpeg({ quality: 86 }).toFile(`${out}/gags.jpg`);
await browser.close(); await server.close();
fs.writeFileSync(`${out}/gags-key.json`, JSON.stringify(key, null, 1));
const brief = `# ${script.title ?? ep}\nEach lettered strip on gags.jpg is three stills (no captions) (left to right, a fraction of a second apart) from one moment of a short cartoon. Below are the script's lines with the action notes. For every letter, name the line whose described action the strip shows. Several letters can belong to one line; a line can have none. If a strip shows no recognisable action, answer "none". Answer as A=L03, B=L07, ...\n\n` +
  script.lines.map(l => `- ${l.id} (${l.speaker}): "${l.caption}"${l.note ? ` — ${l.note}` : ''}`).join('\n') + '\n';
fs.writeFileSync(`${out}/gags-brief.md`, brief);
console.log(`GAGS     ${list.length} gag beats on ${out}/gags.jpg (key in gags-key.json, reader brief in gags-brief.md)`);
process.exit(bad ? 1 : 0);
