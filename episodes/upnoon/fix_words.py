# words.json for the lines pocketsphinx could not align on their own: use the chunk alignment (split_chunks.py) or the ElevenLabs timings,
# shifted by the leading silence process-voices.mjs trims.  Run after tools/align-words.py.
import json, subprocess, numpy as np
sc = json.load(open('script.json')); W = json.load(open('words.json')); CW = json.load(open('chunk_words.json')); V = json.load(open('voices.json'))
def lead(p, sr=16000):
    x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(sr),'-f','s16le','-'],capture_output=True,check=True).stdout,dtype=np.int16)
    w = sr // 100; thr = 32768 * 10 ** (-45 / 20); a = 0
    while a + w < len(x) and np.sqrt(np.mean(x[a:a + w].astype(float) ** 2)) < thr: a += w
    return max(0, a / sr - 0.04)
BAD = {'L02','L15','L21','L24','L29','L30','L31','L34'}
EL = {'L10': [(0.528, 0.62), (0.64, 0.72), (0.8, 1.12), (1.28, 1.84), (1.92, 2.44), (2.56, 2.8), (2.88, 3.52), (3.68, 4.24), (4.347, 5.28)]}
for l in sc['lines']:
    i = l['id']; cap = l['caption'].split(); off = lead(f'voices_raw/{i}.mp3'); dur = V[i]['dur']
    src = [(w['start'], w['end']) for w in CW[i]] if i in CW else EL.get(i)
    if not src or (i not in EL and i not in BAD): continue
    assert len(src) == len(cap), (i, len(src), len(cap))
    W[i] = [{'text': c, 'start': round(min(dur - 0.1, max(0, a - off)), 3), 'end': round(min(dur, max(b - off, a - off + 0.08)), 3)} for c, (a, b) in zip(cap, src)]
    print(i, ' '.join(f"{w['text']}@{w['start']:.2f}" for w in W[i]))
json.dump(W, open('words.json', 'w'), indent=1)
