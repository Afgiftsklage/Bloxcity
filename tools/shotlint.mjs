// Shot lint for ANY episode (cut-driven, one-scene takes or camera grammar v2): measures the real camera against the real heads in the page,
// without rendering a picture (a 50 s episode takes about a minute). Run it before the full render, next to `npm run contact`.
//   node tools/shotlint.mjs <ep> [--step 3] [--gap 3] [--json out.json]     exit code 1 when something FAILS (--soft: always 0)
//   node tools/shotlint.mjs <ep> --boxes                                     prints the big props of the set as an `avoid` list for edit() (grammar.js)
// FAIL  nothing new on screen for more than --gap + 0.5 s   weak or empty opening frame   a face under the caption band   two almost identical shots in a row
// WARN  the gap itself, a face cut off or hidden, few close-ups, no insert, too much time with the camera travelling, late first cut
// "New on screen" = a cut to a different picture, or a camera move that has come to rest on one (> 25 degrees, or the main face changes size by 1.4x, or another face).
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const args = process.argv.slice(2), ep = args[0], opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true; };
if (!ep || ep.startsWith('--')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0]); process.exit(1); }
const server = await createServer({ configFile: 'web/vite.config.js', server: { port: 5230, strictPort: false }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 270, height: 480 } }); page.on('pageerror', e => console.error('PAGE ERROR', e.message));
await page.goto(`http://localhost:${server.config.server.port}/?ep=${ep}`); await page.waitForFunction(() => window.BT?.ready, null, { timeout: 120000 });
const bye = async c => { await b.close(); await server.close(); process.exit(c); };

if (opt('boxes')) {
  console.log(await page.evaluate(() => { BT.lint(0); const T = BT.stage.THREE, own = new Set(Object.values(BT.stage.chars).map(c => c.group)), out = {}; let i = 0;
    BT.stage.scene.traverse(o => { if (!o.isMesh || /^(Wall|Floor|Ceiling|Skirting|Rug|Grass|Road|Sidewalk|Sky|Hill|DoorGlow|Moon)/.test(o.name)) return; let v = o.visible, a = o; for (let p = o.parent; p; p = p.parent) { v &&= p.visible; if (own.has(p)) v = false; } if (!v) return;
      const x = new T.Box3().setFromObject(o), z = x.getSize(new T.Vector3()); if (z.y < 0.25 || Math.max(z.x, z.z) < 0.2 || Math.max(z.x, z.z) > 6) return; out[(o.name || o.parent?.name || 'prop') + (out[o.name] || !o.name ? '_' + i++ : '')] = [x.min.x, x.max.x, x.min.y, x.max.y, x.min.z, x.max.z].map(n => +n.toFixed(2)); });
    return 'avoid: {\n' + Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: [${v.join(', ')}],`).join('\n') + '\n}'; }));
  await bye(0);
}
const step = +opt('step', 3), GAP = +opt('gap', 3);
const data = await page.evaluate(step => {
  const T = BT.stage.THREE, V = T.Vector3, tl = BT.timeline, out = [], ray = new T.Raycaster(), rad = Math.PI / 180;
  // half the height of the face as it really is (Squint's lens, a big clay head, a blocky sister head), in metres; was 0.135 x scale for every cast
  const faceHalf = c => { BT.lint(0); const part = c.group.getObjectByName('Lens') ?? c.head.getObjectByName('HeadMesh'); if (!part) return 0.135 * c.scale; const inv = new T.Matrix4().copy(c.head.matrixWorld).invert(), b = new T.Box3(), m = new T.Box3();
    part.traverse(o => { if (!o.isMesh || !o.geometry || o.name === 'FaceDecal') return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(m.copy(o.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))); });
    const s = new V(); c.head.matrixWorld.decompose(new V(), new T.Quaternion(), s); return b.isEmpty() ? 0.135 * c.scale : (b.max.y - b.min.y) * s.y / 2; };
  const FH = Object.fromEntries(Object.entries(BT.stage.chars).map(([n, c]) => [n, faceHalf(c)]));
  for (let f = 0; f < BT.frames; f += step) {
    BT.lint(f); const cam = BT.stage.camera, p = cam.position.clone(), dir = cam.getWorldDirection(new V()), faces = [], solids = [];
    BT.stage.scene.traverseVisible(o => { if (o.isMesh && o.name !== 'FaceDecal' && ![].concat(o.material).every(m => m.transparent && m.opacity < 0.9)) solids.push(o); });
    for (const [n, c] of Object.entries(BT.stage.chars)) {
      if (!c.group.visible) continue; const h = c.headPos(new V()), q = h.clone().project(cam), d = h.distanceTo(p); if (q.z > 1 || !c.head.visible) continue;
      const hh = FH[n] / (d * Math.tan(cam.fov / 2 * rad)), fwd = new V(0, 0, 1).transformDirection(c.head.matrixWorld), to = p.clone().sub(h).normalize(), vis = fwd.dot(to);
      const F = { n, x: q.x, y: q.y, share: hh / cam.aspect, hh, vis }; if (Math.abs(q.x) < 0.95 && Math.abs(q.y) < 1 && hh / cam.aspect > 0.06) {
        const face = h.clone().addScaledVector(fwd, 0.125 * c.scale), up = new V(0, 1, 0), sd = new V().crossVectors(up, fwd).normalize(); let hit = 0;
        for (const [a, e] of [[0, 0.02], [0.05, 0.03], [-0.05, 0.03], [0.03, -0.05], [-0.03, -0.05]]) { const t = face.clone().addScaledVector(sd, a * c.scale).addScaledVector(up, e * c.scale), L = t.distanceTo(p); ray.set(p, t.sub(p).normalize()); ray.near = 0.02; ray.far = Math.max(0.03, L - 0.03); const x = ray.intersectObjects(solids, false).find(q => { for (let a = q.object; a; a = a.parent) if (a === c.head) return false; return true; }); if (x) { hit++; F.by = x.object.name || x.object.parent?.name || 'a prop'; } }
        F.hidden = hit / 5; } else F.off = true;
      faces.push(F);
    }
    const t = (f + 0.5) / BT.fps, shot = tl.shots.find(s => t < s.end) || tl.shots.at(-1);
    out.push({ t, shot: shot.i, dir: dir.toArray(), pos: p.toArray(), fov: cam.fov, faces });
  }
  return { rows: out, shots: tl.shots, dur: tl.duration };
}, step);
await b.close(); await server.close();

// ---- judge
const DEG = 180 / Math.PI, dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], ang = (a, c) => Math.acos(Math.max(-1, Math.min(1, dot(a, c)))) * DEG, { rows, shots, dur } = data;
const good = F => !F.off && F.vis > 0.15 && F.hidden < 0.5 && Math.abs(F.x) + F.share * 0.5 < 1.05, main = r => r.faces.filter(good).sort((a, c) => c.share - a.share)[0] ?? null;
const newer = (a, r) => { const m = main(a), n = main(r), dp = Math.hypot(...a.pos.map((v, i) => v - r.pos[i])); return (m?.n ?? null) !== (n?.n ?? null) && (ang(a.dir, r.dir) > 8 || dp > 0.3) || ang(a.dir, r.dir) > 25 || (m && n && Math.max(m.share / n.share, n.share / m.share) > 1.4) || (!m && !n && dp > 0.7); };
const dt = step / 30; let ref = rows[0]; const news = [0]; let travel = 0;
rows.forEach((r, i) => { if (!i) return; const p = rows[i - 1], cut = p.shot !== r.shot, speed = cut ? 0 : ang(p.dir, r.dir) / dt + Math.hypot(...p.pos.map((v, k) => v - r.pos[k])) / dt * 25; r.speed = speed; if (speed > 22) travel += dt;
  if ((cut || speed < 22) && newer(ref, r)) { news.push(r.t); ref = r; } });
const fails = [], warns = [], per = shots.map(s => { const rs = rows.filter(r => r.shot === s.i); if (!rs.length) return null; const mid = rs[Math.floor(rs.length / 2)], m = main(mid), low = rs.filter(r => r.faces.some(F => !F.off && F.vis > 0.2 && F.share > 0.15 && F.y - F.hh * 0.6 < -0.27)).length / rs.length;
  const read = rs.filter(r => main(r)?.share > 0.15).length / rs.length, big = rs.flatMap(r => r.faces.filter(F => !F.off && F.share > 0.15 && F.vis > 0.15)), hid = big.filter(F => F.hidden >= 0.5), cutoff = big.filter(F => Math.abs(F.x) + F.share * 0.7 > 1.1 || F.y + F.hh > 1.02);
  return { s, rs, m, mid, low, read, hid: hid.length / (big.length || 1), hidBy: hid[0], cutoff: cutoff.length / rs.length, cutWho: cutoff[0]?.n, travel: rs.filter(r => r.speed > 22).length / rs.length }; }).filter(Boolean);
console.log(' shot  time            length  biggest readable face   readable  travelling');
per.forEach((p, i) => { const { s, m } = p, notes = [], at = `${s.start.toFixed(2)} s`;
  if (p.low > 0.3 && p.m) { notes.push('FACE UNDER THE CAPTIONS'); fails.push(`shot ${s.i} (${at}): a face sits in the caption band (68 % of the height)`); }
  if (p.cutoff > 0.4) { notes.push(`${p.cutWho} cut off`); warns.push(`shot ${s.i} (${at}): ${p.cutWho}'s head is cut off by the frame edge`); }
  if (p.hid > 0.5 && !p.m) { notes.push(`${p.hidBy.n} hidden by ${p.hidBy.by}`); warns.push(`shot ${s.i} (${at}): ${p.hidBy.n}'s face is hidden by ${p.hidBy.by}`); }
  const q = per[i - 1]; if (q) { const a = q.rs.at(-1), c = p.rs[0], ma = main(a), mc = main(c); const r = ma && mc ? Math.max(ma.share / mc.share, mc.share / ma.share) : 9, an = ang(a.dir, c.dir); if (r < 1.25 && ma.n === mc.n && an < 20 && Math.abs(ma.x - mc.x) < 0.3) { notes.push('SAME PICTURE AS BEFORE');
    (r < 1.12 && an < 10 ? fails : warns).push(`shot ${s.i} (${at}): almost the same picture as the shot before (${Math.round(an)} degrees, ${r.toFixed(2)}x); change the size a full step or the angle by 30 degrees`); } }
  console.log(`${String(s.i).padStart(4)}  ${s.start.toFixed(2).padStart(6)}-${s.end.toFixed(2).padEnd(6)}  ${(s.end - s.start).toFixed(1).padStart(4)} s  ${(m ? `${m.n} ${Math.round(m.share * 100)} %` : 'none / insert').padEnd(22)}  ${String(Math.round(p.read * 100)).padStart(4)} %  ${String(Math.round(p.travel * 100)).padStart(6)} %   ${notes.join(', ')}`); });
const gaps = news.map((t, i) => [t, (news[i + 1] ?? dur) - t]).sort((a, c) => c[1] - a[1]), o = main(rows[0]), oMax = Math.max(0, ...rows[0].faces.filter(F => !F.off).map(F => F.share));
if (!(o && o.share >= 0.17)) { const later = rows.find(r => main(r)?.share >= 0.17); (oMax > 0.06 || !later || later.t > 1.5 ? fails : warns).push(`opening frame: no readable face of 17 % or more (${oMax ? `biggest head ${Math.round(oMax * 100)} %, turned away, hidden or cut off` : 'nobody in the picture'}; the first one comes at ${later ? later.t.toFixed(1) + ' s' : 'never'}). Fine only if a clear object fills the frame`); }
for (const [t, g] of gaps) if (g > GAP + 0.5) fails.push(`nothing new on screen for ${g.toFixed(1)} s from ${t.toFixed(1)} s`); else if (g > GAP) warns.push(`nothing new on screen for ${g.toFixed(1)} s from ${t.toFixed(1)} s`);
if ((shots[0].end) > 3) warns.push(`the first cut comes at ${shots[0].end.toFixed(1)} s (the best Short: 1.4 s)`);
const close = per.filter(p => p.m?.share >= 0.34).length / per.length, read = rows.filter(r => main(r)?.share > 0.15).length / rows.length, ins = per.filter(p => !p.mid.faces.some(F => !F.off && F.share > 0.12)).length;
if (close < 0.35) warns.push(`only ${Math.round(close * 100)} % of the shots are close-ups (face >= 34 % of the width)`); if (travel / dur > 0.12) warns.push(`the camera is travelling ${Math.round(100 * travel / dur)} % of the time: cut, or make the move shorter`);
if (read < 0.7) warns.push(`a readable face only ${Math.round(read * 100)} % of the time`);
const sum = { ep, seconds: dur, shots: shots.length, newEvery: dur / news.length, longestGap: gaps[0][1], gapAt: gaps[0][0], close, inserts: ins, readable: read, travelling: travel / dur, fails, warns };
console.log(`\n${ep}: ${dur.toFixed(1)} s, ${shots.length} shots, new picture every ${sum.newEvery.toFixed(2)} s, longest gap ${gaps[0][1].toFixed(1)} s (at ${gaps[0][0].toFixed(1)}), close-ups ${Math.round(close * 100)} %, shots without a face ${ins}, readable face ${Math.round(read * 100)} % of the time, travelling ${Math.round(100 * travel / dur)} %`);
fails.forEach(x => console.log('FAIL: ' + x)); warns.forEach(x => console.log('WARN: ' + x)); console.log(fails.length ? `SHOT LINT: ${fails.length} FAIL, ${warns.length} warnings` : `SHOT LINT OK (${warns.length} warnings)`);
if (typeof opt('json') === 'string') fs.writeFileSync(opt('json'), JSON.stringify(sum, null, 1));
process.exit(fails.length && !opt('soft') ? 1 : 0);
