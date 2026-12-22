const { chromium } = require('playwright'), fs = require('fs');
(async () => { const js = fs.readFileSync('/tmp/logo/b.js', 'utf8'), font = fs.readFileSync('/home/user/Bloxcity/remotion/public/fonts/Fredoka-Bold.woff2').toString('base64');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [mode, w, h] of [['logo', 1024, 1024], ['banner', 2560, 1440]]) { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('ERR', e.message));
    await p.setContent(`<style>@font-face{font-family:F;src:url(data:font/woff2;base64,${font})}*{margin:0}#stage{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:radial-gradient(circle at 42% 40%,#3b4fb0 0,#25307d 48%,#141a4d 100%)}canvas{position:absolute;inset:0;width:100%;height:100%}.t{position:absolute;left:1012px;top:548px;font:700 196px/1 F;color:#fff3df;text-shadow:0 7px 0 #0c1038,0 16px 26px #0009}.u{position:absolute;left:1022px;top:764px;font:700 98px/1 F;color:#ffc42e;letter-spacing:15px;text-shadow:0 5px 0 #0c1038,0 12px 20px #0009}</style><div id=stage></div>`);
    await p.addScriptTag({ content: js }); await p.evaluate(([w, h, m]) => draw(w * (m === 'logo' ? 2 : 1), h * (m === 'logo' ? 2 : 1), m), [w, h, mode]);
    if (mode === 'banner') await p.evaluate(() => document.getElementById('stage').insertAdjacentHTML('beforeend', '<div class=t>Moonkite</div><div class=u>Animation</div>'));
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: `/tmp/logo/${mode}.png` }); }
  await b.close(); })();
