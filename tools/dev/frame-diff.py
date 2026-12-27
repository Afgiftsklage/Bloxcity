#!/usr/bin/env python3
# Picture difference between two folders of frames (same file names): PSNR and SSIM per frame, on 8-bit RGB / luma.
#   python3 -I tools/dev/frame-diff.py /tmp/ab_p3/a /tmp/ab_p3/b [--psnr 45 --ssim 0.995] [--json out.json] [--heat dir]
# PSNR: over all RGB values (identical frames = inf). SSIM: luma (BT.709), 11x11 Gaussian window sigma 1.5, the usual constants (Wang et al. 2004).
# Exit code 1 when any frame is below either threshold. --heat writes a x8 amplified difference picture per frame that is not identical.
import sys, os, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

def ssim(x, y):
    x = x.astype(np.float64); y = y.astype(np.float64); C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    f = lambda a: gaussian_filter(a, 1.5, truncate=3.5)
    mx, my = f(x), f(y); sxx, syy, sxy = f(x * x) - mx * mx, f(y * y) - my * my, f(x * y) - mx * my
    return float((((2 * mx * my + C1) * (2 * sxy + C2)) / ((mx * mx + my * my + C1) * (sxx + syy + C2))).mean())

def main():
    a, b = sys.argv[1], sys.argv[2]; arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    tp, ts, heat = float(arg('--psnr', 45)), float(arg('--ssim', 0.995)), arg('--heat', None)
    rows, bad = [], 0
    for n in sorted(os.listdir(a)):
        if not n.endswith('.png') or not os.path.exists(os.path.join(b, n)): continue
        A = np.asarray(Image.open(os.path.join(a, n)).convert('RGB')); B = np.asarray(Image.open(os.path.join(b, n)).convert('RGB'))
        d = A.astype(np.int16) - B.astype(np.int16); mse = float((d.astype(np.float64) ** 2).mean())
        psnr = float('inf') if mse == 0 else 10 * np.log10(255 ** 2 / mse)
        w = np.array([0.2126, 0.7152, 0.0722]); s = 1.0 if mse == 0 else ssim(A @ w, B @ w)
        changed = float((np.abs(d).max(axis=2) > 2).mean() * 100)
        ok = psnr >= tp and s >= ts; bad += not ok
        rows.append({ 'frame': n, 'psnr': psnr, 'ssim': s, 'maxdiff': int(np.abs(d).max()), 'pct_px_over_2': changed, 'ok': ok })
        print(f"{n}  PSNR {'identical' if mse == 0 else f'{psnr:6.2f} dB'}  SSIM {s:.5f}  max diff {int(np.abs(d).max()):3d}  pixels off by >2: {changed:5.2f} %  {'ok' if ok else 'BELOW THRESHOLD'}")
        if heat and mse > 0:
            os.makedirs(heat, exist_ok=True); Image.fromarray(np.clip(np.abs(d) * 8, 0, 255).astype(np.uint8)).save(os.path.join(heat, n.replace('.png', '_diff.png')))
    fin = [r['psnr'] for r in rows if r['psnr'] != float('inf')]
    print(f"{len(rows)} frames, {sum(r['psnr'] == float('inf') for r in rows)} identical; min PSNR {min(fin) if fin else float('inf'):.2f} dB, min SSIM {min(r['ssim'] for r in rows):.5f}; thresholds PSNR >= {tp} dB, SSIM >= {ts}: {'PASS' if not bad else f'{bad} FAIL'}")
    if arg('--json', None): json.dump(rows, open(arg('--json', None), 'w'), indent=1, default=str)
    sys.exit(1 if bad else 0)

main()
