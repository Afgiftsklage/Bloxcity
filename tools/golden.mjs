// Golden frames: a few fixed frames of delivered episodes, rendered exactly like a full render and compared with references in test/golden/.
// Catches an engine, look or camera change that would silently alter a delivered episode (PRs merge by themselves).
//   node tools/golden.mjs                 render + compare (exit 1 on a difference; diff pictures in test/golden/out/)
//   node tools/golden.mjs --update        render and overwrite the references (only for a deliberate look change: say why in the PR)
//   node tools/golden.mjs --only seat     one episode           --out dir   write the renders somewhere else (CI artifact)
// References are 540x960 PNGs (half size), one set per Chromium build in test/golden/<chromium version>/, because two builds of the
// software renderer differ by a hair (57-68 dB) while one build renders bit for bit the same. With a set for this build the strict limits
// apply (a 1 % colour-grade change fails); without one, the nearest set is used with the loose "cross" limits and a note.
// A frame fails when the whole picture or any one of its 6 x 8 tiles drifts past the limits in test/golden/frames.json (PSNR in dB, SSIM 0-1).
// On the Mac / cloud this waits for /tmp/render.lock (flock) so it never runs beside a real render.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import sharp from 'sharp';
const ROOT = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
if (!process.env.CI && !process.env.GOLDEN_LOCKED && spawnSync('sh', ['-c', 'command -v flock']).status === 0) {
  const r = spawnSync('flock', ['/tmp/render.lock', process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, GOLDEN_LOCKED: '1' } }); process.exit(r.status ?? 1);
}
process.chdir(ROOT);
const { launchChromium, startVite } = await import('./lib/browser.mjs');
const CFG = JSON.parse(fs.readFileSync('test/golden/frames.json')), W = 540, H = 960, GX = 6, GY = 8, update = !!opt('update'), out = opt('out') ?? 'test/golden/out';
const eps = Object.keys(CFG.episodes).filter(e => !opt('only') || String(opt('only')).split(',').includes(e)); fs.mkdirSync(out, { recursive: true });

const gray = async buf => { const { data } = await sharp(buf).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true }); return data; };
const rgb = async buf => (await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
function psnr(a, b, x0 = 0, y0 = 0, w = W, h = H) { let s = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) for (let c = 0; c < 3; c++) { const i = (y * W + x) * 3 + c, d = a[i] - b[i]; s += d * d; } const m = s / (w * h * 3); return m === 0 ? 99 : Math.min(99, 10 * Math.log10(255 * 255 / m)); }
function ssim(a, b, x0 = 0, y0 = 0, w = W, h = H) {      // mean SSIM over 8x8 windows (luma)
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2; let t = 0, n = 0;
  for (let by = y0; by + 8 <= y0 + h; by += 8) for (let bx = x0; bx + 8 <= x0 + w; bx += 8) { let ma = 0, mb = 0; for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) { ma += a[y * W + x]; mb += b[y * W + x]; } ma /= 64; mb /= 64;
    let va = 0, vb = 0, cv = 0; for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) { const p = a[y * W + x] - ma, q = b[y * W + x] - mb; va += p * p; vb += q * q; cv += p * q; } va /= 63; vb /= 63; cv /= 63;
    t += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); n++; }
  return t / n;
}
async function compare(ref, now) {
  const [ra, rb, ga, gb] = [await rgb(ref), await rgb(now), await gray(ref), await gray(now)], tw = W / GX, th = H / GY, tiles = [];
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) tiles.push({ i, j, psnr: psnr(ra, rb, i * tw, j * th, tw, th), ssim: ssim(ga, gb, i * tw, j * th, tw, th) });
  const worst = tiles.reduce((m, t) => t.psnr < m.psnr ? t : m), worstS = tiles.reduce((m, t) => t.ssim < m.ssim ? t : m);
  return { psnr: psnr(ra, rb), ssim: ssim(ga, gb), tilePsnr: worst.psnr, tileSsim: worstS.ssim, tiles };
}
async function diffPicture(ref, now, r, file) {      // reference | new | difference x4 with failing tiles outlined
  const [a, b] = [await rgb(ref), await rgb(now)], d = Buffer.alloc(a.length); for (let i = 0; i < a.length; i++) d[i] = Math.min(255, Math.abs(a[i] - b[i]) * 4);
  const L = own ? CFG.limits.same : CFG.limits.cross, tw = W / GX, th = H / GY, boxes = r.tiles.filter(t => t.psnr < L.tilePsnr || t.ssim < L.tileSsim).map(t => `<rect x="${t.i * tw + 1}" y="${t.j * th + 1}" width="${tw - 2}" height="${th - 2}" fill="none" stroke="red" stroke-width="3"/>`).join('');
  const dimg = await sharp(d, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}">${boxes}</svg>`) }]).png().toBuffer();
  await sharp({ create: { width: W * 3 + 12, height: H, channels: 3, background: '#222' } }).composite([{ input: ref, left: 0, top: 0 }, { input: now, left: W + 6, top: 0 }, { input: dimg, left: 2 * W + 12, top: 0 }]).png().toFile(file);
}

const { server, port } = await startVite(5198), browser = await launchChromium(), version = browser.version(), rows = []; let bad = 0;
const sets = fs.readdirSync('test/golden').filter(d => /^\d+\./.test(d) && fs.statSync(`test/golden/${d}`).isDirectory()), own = sets.includes(version);
const near = v => sets.slice().sort((a, b) => score(b) - score(a))[0], score = s => { const a = s.split('.').map(Number), b = version.split('.').map(Number); let k = 0; while (k < 4 && a[k] === b[k]) k++; return k * 1e6 - Math.abs((a[k] ?? 0) - (b[k] ?? 0)); };
const refDir = update || own ? `test/golden/${version}` : `test/golden/${near(version)}`, L = own || update ? CFG.limits.same : CFG.limits.cross;
if (update) fs.mkdirSync(refDir, { recursive: true });
console.log(`Chromium ${version}: ${update ? 'writing references to' : own ? 'strict compare with' : 'NO references for this build: loose compare with'} ${refDir}`);
try {
  for (const ep of eps) {
    const t0 = Date.now(), page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 600000 });
    for (const f of CFG.episodes[ep]) {
      const url = await page.evaluate(f2 => { if (BT.speed && f2 > 0) BT.pose(f2 - 1); return BT.png(f2); }, f);      // same order as tools/render-frames.mjs
      const now = await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(W, H, { kernel: 'lanczos3' }).png().toBuffer(), name = `${ep}_f${String(f).padStart(5, '0')}.png`, refFile = `${refDir}/${name}`;
      fs.writeFileSync(path.join(out, name), now);
      if (update) { fs.writeFileSync(refFile, now); rows.push({ ep, f, note: 'reference written' }); continue; }
      if (!fs.existsSync(refFile)) { bad++; rows.push({ ep, f, fail: true, note: `no reference ${refFile} (run with --update on main)` }); continue; }
      const ref = fs.readFileSync(refFile), r = await compare(ref, now), fail = r.psnr < L.psnr || r.ssim < L.ssim || r.tilePsnr < L.tilePsnr || r.tileSsim < L.tileSsim;
      if (fail) { bad++; await diffPicture(ref, now, r, path.join(out, `DIFF_${name}`)); }
      rows.push({ ep, f, fail, psnr: r.psnr, ssim: r.ssim, tilePsnr: r.tilePsnr, tileSsim: r.tileSsim });
    }
    if (errs.length) { bad++; rows.push({ ep, f: '-', fail: true, note: `page errors: ${errs.slice(0, 3).join(' | ')}` }); }
    await page.close(); console.log(`${ep}: ${CFG.episodes[ep].length} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await browser.close(); await server.close(); }
for (const r of rows) console.log(`${r.fail ? 'FAIL' : 'ok  '} ${r.ep} frame ${r.f}  ${r.note ?? `PSNR ${r.psnr.toFixed(1)} dB (worst tile ${r.tilePsnr.toFixed(1)})  SSIM ${r.ssim.toFixed(4)} (worst tile ${r.tileSsim.toFixed(4)})`}`);
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ chromium: version, refs: refDir, limits: L, rows }, null, 1));
console.log(update ? `references written to ${refDir} (${rows.length} frames)` : bad ? `GOLDEN FRAMES CHANGED (${bad}): see ${out}/DIFF_*.png. If the change is meant, run node tools/golden.mjs --update and say why in the PR.` : `GOLDEN FRAMES MATCH (${rows.length})`);
process.exit(bad ? 1 : 0);
