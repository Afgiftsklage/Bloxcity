// Writes docs/INDEX.md: a map of the repo (rule books, docs, tools, episodes, research), each with its own first line.
//   node tools/docs-index.mjs           rewrite docs/INDEX.md
//   node tools/docs-index.mjs --check   exit 1 when docs/INDEX.md is out of date (npm test prints a warning, it never fails on this)
// A tool's line is the first comment line of the file, an episode's line its script title, a doc's line its first heading. To improve a line, edit the file it comes from.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '..'); process.chdir(ROOT);
const tracked = new Set(execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n'));
const files = d => [...tracked].filter(f => f.startsWith(d + '/') && !f.slice(d.length + 1).includes('/')).sort();
const dirs = d => [...new Set([...tracked].filter(f => f.startsWith(d + '/') && f.slice(d.length + 1).includes('/')).map(f => f.slice(d.length + 1).split('/')[0]))].sort();
const clip = s => s.replace(/\s+/g, ' ').replace(/\|/g, '/').trim().slice(0, 160);
function firstLine(f) {
  const t = fs.readFileSync(f, 'utf8').split('\n'); if (/\.md$/.test(f)) return clip((t.find(l => /^#\s/.test(l)) ?? t.find(l => l.trim()) ?? '').replace(/^#+\s*/, ''));
  for (const l of t.slice(0, 12)) { const m = l.match(/^\s*(?:\/\/|#(?!!)|"""|''')\s*(.+?)\s*(?:"""|''')?$/); if (m && !/^(-\*-|coding|eslint|@ts)/.test(m[1])) return clip(m[1]); }
  return '';
}
const out = ['# Repo map', '', '_Made by `node tools/docs-index.mjs` from the first line of each file; `npm test` warns when it is out of date. Start with [README.md](../README.md)._', ''];
out.push('## Rule books (repo root)', '');
for (const f of [...tracked].filter(f => /^[A-Z][A-Z_]+\.md$/.test(f)).sort()) out.push(`- [${f}](../${f}): ${firstLine(f)}`);
out.push('', '## Docs', ''); for (const f of [...tracked].filter(f => /^docs\/.*\.md$/.test(f) && f !== 'docs/INDEX.md').sort()) out.push(`- [${f.slice(5)}](${f.slice(5)}): ${firstLine(f)}`);
out.push('', '## Tools (`tools/`, run from the repo root)', '');
for (const d of ['tools', 'tools/lib', 'tools/dev']) { if (d !== 'tools') out.push('', `### ${d}/`, ''); for (const f of files(d).filter(f => /\.(m?js|py|ps1)$/.test(f))) out.push(`- [${f.slice(d.length + 1)}](../${f}): ${firstLine(f)}`); }
out.push('', '## Tests and CI', '', '- [ci.md](ci.md): what CI checks, how to run it, how to update the references');
for (const f of [...tracked].filter(f => /^test\/.*\.m?js$/.test(f)).sort()) out.push(`- [${f}](../${f}): ${firstLine(f)}`);
out.push('', '## Episodes (`episodes/<id>/`)', '', '| id | title | files |', '|---|---|---|');
for (const e of dirs('episodes')) { const s = `episodes/${e}/script.json`; let title = ''; try { title = JSON.parse(fs.readFileSync(s, 'utf8')).title ?? ''; } catch {} const docs = ['publish.md', 'MAKING_OF.md'].filter(x => tracked.has(`episodes/${e}/${x}`)).map(x => `[${x}](../episodes/${e}/${x})`).join(', '); out.push(`| \`${e}\` | ${clip(title)} | ${docs} |`); }
out.push('', '## Research (`research/`)', ''); for (const f of files('research')) out.push(`- [${f.slice(9)}](../${f})${/\.md$/.test(f) ? ': ' + firstLine(f) : ''}`);
for (const d of dirs('research')) { const md = files(`research/${d}`).filter(f => f.endsWith('.md')); out.push(`- \`${d}/\` (${files(`research/${d}`).length} files)${md.length ? ': ' + md.slice(0, 8).map(f => `[${path.basename(f)}](../${f})`).join(', ') : ''}`); }
out.push('', '## Other folders', '', '- `web/`: the Three.js renderer (Vite); engine parts in `web/src/engine/`', '- `remotion/`: frames + voices + captions -> MP4', '- `blender/`: headless asset builds', '- `music/`: shared cues and `library.json`', '- `brand/`: channel name, logo, banner', '');
const text = out.join('\n'), file = 'docs/INDEX.md';
if (process.argv.includes('--check')) { const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''; if (now !== text) { console.log('docs/INDEX.md is out of date: run node tools/docs-index.mjs and commit it'); process.exit(1); } console.log('docs/INDEX.md up to date'); }
else { fs.writeFileSync(file, text); console.log(`wrote ${file} (${out.length} lines)`); }
