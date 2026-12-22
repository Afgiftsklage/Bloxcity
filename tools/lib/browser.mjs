// Shared by every tool that opens the renderer: the Vite server on a free port and the software-GL Chromium.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { createServer } from 'vite';
const require = createRequire(import.meta.url), ROOT = path.resolve(import.meta.dirname, '../..');
export async function startVite(port = 5173) {
  const cache = process.env.VITE_CACHE_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), 'bloxcity-vite-'));      // own pre-bundle folder: two renders at once can't break each other
  process.on('exit', () => { try { if (path.basename(cache).startsWith('bloxcity-vite-')) fs.rmSync(cache, { recursive: true, force: true }); } catch {} });
  const server = await createServer({ configFile: path.join(ROOT, 'web/vite.config.js'), server: { port, strictPort: false }, logLevel: 'error' });
  await server.listen(); return { server, port: server.httpServer.address().port };      // the port really in use (another render may hold the default)
}
export const chromePath = () => process.env.CHROME_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
export const launchChromium = (extra = []) => require('playwright').chromium.launch({ executablePath: chromePath(),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync', '--disable-frame-rate-limit', ...extra] });
