# Narrated-run test (Dec 12 2026): close the pauses INSIDE each ElevenLabs take (no time-stretch).
# Every quiet stretch longer than MAXGAP is shortened to KEEP (sentence ends) or KEEP_COMMA; the voice itself is untouched.
# usage: python3 -I tools/tighten-voices.py <ep>     raw takes: episodes/<ep>/voices_orig/*.mp3 -> voices_raw/*.mp3
#        word timings from the ElevenLabs result (episodes/<ep>/el_words/Lxx.json) are remapped -> episodes/<ep>/words.json
#        (after `npm run voices`, run with --words to subtract the leading trim that process-voices does).
import sys, json, subprocess, os, glob
import numpy as np
ep = sys.argv[1]; D = f'episodes/{ep}'; SR = 44100
script = json.load(open(f'{D}/script.json'))
MAXGAP, KEEP, KEEP_COMMA = 0.13, 0.11, 0.07
slow = {l['id'] for l in script['lines'] if l.get('keep_pauses')}
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()
def save(p, x):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-b:a', '192k', p], input=x.astype(np.float32).tobytes(), check=True)
words_only = '--words' in sys.argv
maps = json.load(open(f'{D}/tighten_map.json')) if words_only else {}
if not words_only:
    os.makedirs(f'{D}/voices_orig', exist_ok=True)
    for f in glob.glob(f'{D}/voices_raw/*.mp3'):
        o = f'{D}/voices_orig/' + os.path.basename(f)
        if not os.path.exists(o): os.rename(f, o)
    for f in sorted(glob.glob(f'{D}/voices_orig/*.mp3')):
        lid = os.path.basename(f)[:-4]; x = load(f)
        win = int(SR * 0.01); n = len(x) // win
        e = np.array([np.sqrt(np.mean(x[i*win:(i+1)*win] ** 2)) for i in range(n)])
        thr = max(10 ** (-42 / 20), e.max() * 10 ** (-36 / 20)); quiet = e < thr
        # quiet runs strictly inside the speech
        sp = np.where(~quiet)[0]; a0, a1 = sp[0], sp[-1]
        cuts = []; i = a0
        while i <= a1:
            if quiet[i]:
                j = i
                while j <= a1 and quiet[j]: j += 1
                gap = (j - i) * 0.01
                keep = KEEP if gap > 0.3 else KEEP_COMMA
                if lid in slow: keep = max(keep, min(gap, 0.35))
                if gap > MAXGAP: cuts.append((i * 0.01 + keep / 2, j * 0.01 - keep / 2))
                i = j
            else: i += 1
        # build output, crossfade 5 ms at each cut
        segs = []; prev = 0.0
        for c0, c1 in cuts: segs.append((prev, c0)); prev = c1
        segs.append((prev, len(x) / SR))
        out = []; fade = int(SR * 0.005)
        for s0, s1 in segs:
            y = x[int(s0 * SR):int(s1 * SR)].copy()
            if len(y) > 2 * fade: y[:fade] *= np.linspace(0, 1, fade); y[-fade:] *= np.linspace(1, 0, fade)
            out.append(y)
        y = np.concatenate(out); save(f'{D}/voices_raw/{lid}.mp3', y)
        maps[lid] = cuts
        print(lid, f'{len(x)/SR:.2f}s -> {len(y)/SR:.2f}s', f'{len(cuts)} pauses closed')
    json.dump(maps, open(f'{D}/tighten_map.json', 'w'))
def remap(t, cuts):
    sh = 0.0
    for c0, c1 in cuts:
        if t >= c1: sh += c1 - c0
        elif t > c0: return c0 - sh
    return t - sh
# words.json: ElevenLabs timings -> tightened -> minus process-voices' leading trim (same rule: -45 dBFS in 10 ms windows, 40 ms pre-roll)
caps = {l['id']: l['caption'].split() for l in script['lines']}
W = {}
for lid, cuts in maps.items():
    ew, inb = [], False
    for w in json.load(open(f'{D}/el_words/{lid}.json')):
        if w['type'] != 'word': continue
        t = w['text']
        if t.startswith('['): inb = True
        if not inb: ew.append(w)
        if t.endswith(']'): inb = False
    lead = 0.0
    if words_only:
        x = load(f'{D}/voices_raw/{lid}.mp3'); win = int(SR * 0.01); a = 0
        while a + win < len(x) and np.sqrt(np.mean(x[a:a+win] ** 2)) < 10 ** (-45 / 20): a += win
        lead = max(0, a - int(SR * 0.04)) / SR
    cw = caps[lid]
    if len(cw) != len(ew): print('WORD COUNT', lid, len(cw), len(ew))
    W[lid] = [{'text': cw[k] if k < len(cw) else w['text'], 'start': round(max(0, remap(w['start'], cuts) - lead), 3), 'end': round(max(0, remap(w['end'], cuts) - lead), 3)} for k, w in enumerate(ew)]
json.dump(W, open(f'{D}/words.json', 'w'), indent=1)
print('words.json written', 'with lead trim' if words_only else '(no lead trim yet)')
