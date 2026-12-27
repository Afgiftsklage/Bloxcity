// Stale-branch report: every branch on GitHub with its last commit, how far it is ahead of / behind main, and its pull request.
// Report only: it deletes nothing. Needs the GitHub CLI (gh) signed in.   node tools/branch-report.mjs [owner/repo] > docs/branches.md
import { execFileSync } from 'node:child_process';
const repo = process.argv[2] || 'Afgiftsklage/Bloxcity', api = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] }));
const pages = p => { const all = []; for (let i = 1; ; i++) { const r = api(`${p}${p.includes('?') ? '&' : '?'}per_page=100&page=${i}`); all.push(...r); if (r.length < 100) return all; } };
const branches = pages(`repos/${repo}/branches`), prs = pages(`repos/${repo}/pulls?state=all`), main = api(`repos/${repo}`).default_branch, now = Date.now();
const rows = branches.filter(b => b.name !== main).map(b => {
  let c; try { c = api(`repos/${repo}/compare/${encodeURIComponent(main)}...${encodeURIComponent(b.name)}`); } catch { c = { ahead_by: '?', behind_by: '?', commits: [], unrelated: true }; }
  const last = c.commits.at(-1)?.commit ?? api(`repos/${repo}/commits/${b.commit.sha}`).commit;
  const date = (last.committer ?? last.author).date, pr = prs.filter(p => p.head.ref === b.name).sort((x, y) => y.number - x.number)[0];
  const state = pr ? (pr.merged_at ? `#${pr.number} merged` : `#${pr.number} ${pr.state}`) : 'no PR';
  const verdict = c.unrelated ? 'no shared history with main: decide' : c.ahead_by === 0 ? 'fully in main: safe to delete' : pr?.merged_at ? 'PR merged, later commits not in main: look first' : pr?.state === 'open' ? 'open PR: keep' : 'unmerged work: decide';
  return { name: b.name, date: date.slice(0, 10), days: Math.floor((now - Date.parse(date)) / 864e5), ahead: c.ahead_by, behind: c.behind_by, state, verdict, msg: (last.message ?? '').split('\n')[0].slice(0, 70) };
}).sort((a, b) => a.verdict.localeCompare(b.verdict) || b.days - a.days);
const count = v => rows.filter(r => r.verdict === v).length;
console.log(`# Branch report (${new Date().toISOString().slice(0, 10)})\n\nMade by \`node tools/branch-report.mjs\`. Report only: nothing was deleted. ${rows.length} branches besides \`${main}\`.\n`);
for (const v of [...new Set(rows.map(r => r.verdict))]) console.log(`- **${v}**: ${count(v)}`);
console.log('\n"Ahead" = commits on the branch that main does not have; "behind" = commits on main the branch does not have.\n\n| branch | last commit | days | ahead | behind | PR | verdict | last message |\n|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| \`${r.name}\` | ${r.date} | ${r.days} | ${r.ahead} | ${r.behind} | ${r.state} | ${r.verdict} | ${r.msg.replace(/\|/g, '/')} |`);
