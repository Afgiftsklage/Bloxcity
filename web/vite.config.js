import { defineConfig } from 'vite';
import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto';
const repo = path.resolve(import.meta.dirname, '..');
// Vite's pre-bundled dependencies. The default place (node_modules/.vite) is shared by every process and by checkouts that link one node_modules: a second
// render starting up rewrote the files under the first one, which then reloaded or hung on "BT.ready". Each checkout gets its own folder, and
// tools/lib/browser.mjs gives every render process its own (VITE_CACHE_DIR).
const cacheDir = process.env.VITE_CACHE_DIR || path.join(os.tmpdir(), `bloxcity-vite-${createHash('sha1').update(repo).digest('hex').slice(0, 8)}`);
// The episodes/ folder lives outside the vite root; expose it at /episodes/* (timeline json, shots).
export default defineConfig({
  root: path.resolve(import.meta.dirname),
  publicDir: 'public', cacheDir,
  server: { fs: { allow: [repo] }, hmr: false, watch: null },       // no file watching: saving a file must not reload a page that is rendering
  resolve: { alias: { '@episodes': path.join(repo, 'episodes') } },
  // scan the page up front, so no dependency is found late (a late one re-bundles everything and reloads the page in the middle of a render)
  optimizeDeps: { entries: ['index.html', 'src/**/*.js'], include: ['three'] },
});
