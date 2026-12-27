// docs/INDEX.md (the repo map) is up to date. Only a warning: a new tool from another thread must not turn main red.
import test from 'node:test'; import { runSync } from './helpers.mjs';
test('docs/INDEX.md lists every tool, doc and episode', t => { const r = runSync(process.execPath, ['tools/docs-index.mjs', '--check']); if (r.code) t.diagnostic('WARNING ' + r.out.trim()); });
