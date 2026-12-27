// Shared by the tests in test/: run a tool the way the qa gate does, and make throwaway episodes.
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
export const ROOT = path.resolve(import.meta.dirname, '..');
// The three delivered episodes whose files and look the tests guard (seat = Sister Stories #26, three = #27, squint_p1 = Inspector Squint pilot 1).
export const DELIVERED = ['seat', 'three', 'squint_p1'];
export function run(cmd, args, { cwd = ROOT, timeout = 600000, env } = {}) {
  return new Promise(res => { const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
    const t = setTimeout(() => p.kill('SIGKILL'), timeout); p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d);
    p.on('close', code => { clearTimeout(t); res({ code, out, err }); }); });
}
export const runSync = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, ...o }); return { code: r.status, out: r.stdout ?? '', err: r.stderr ?? '' }; };
// A throwaway copy of an episode under episodes/_test_* (ignored by git), so a test can break its files without touching the real one.
export function copyEpisode(ep, tag) {
  const name = `_test_${tag}_${process.pid}`, dst = path.join(ROOT, 'episodes', name); fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'episodes', ep), dst, { recursive: true, filter: s => !/\/(frames|frames_wide|qa|out|voices_raw|contact)(\/|$)/.test(s.slice(path.join(ROOT, 'episodes', ep).length)) });
  const tf = path.join(dst, 'timeline.json'); if (fs.existsSync(tf)) { const raw = fs.readFileSync(tf, 'utf8'), tl = JSON.parse(raw); if (tl.ep === ep) { tl.ep = name; fs.writeFileSync(tf, JSON.stringify(tl, null, raw.includes('\n ') ? 1 : 0)); } }      // the timeline names its episode
  return { name, dir: dst, done: () => fs.rmSync(dst, { recursive: true, force: true }) };
}
// FAIL lines without their numbers: what failed, not by how much (numbers can move by a hair between machines)
export const failKinds = text => [...new Set(text.split('\n').map(l => l.trim()).filter(l => /^FAIL\b/.test(l)).map(l => l.replace(/-?\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').slice(0, 120)))].sort();
