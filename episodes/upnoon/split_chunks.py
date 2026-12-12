# Splits the narrator's long ElevenLabs takes (chunks/Cn.mp3) into one raw take per script line (voices_raw/Lxx.mp3),
# cutting in the middle of the pause between the last word of a line and the first word of the next (pocketsphinx forced alignment).
import json, re, os, subprocess, numpy as np
from pocketsphinx import Decoder, get_model_path
mp = get_model_path(); L = {a: c for a, b, c in (l.strip().split('|') for l in open('lines.txt'))}; chunks = json.load(open('chunks.json'))
def pcm(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True,check=True).stdout,dtype=np.int16)
SUB = {"pickle's": 'pickles', 'untying': 'un tying'}
norm = lambda w: ' '.join(SUB.get(re.sub(r"[^a-z']", '', p), re.sub(r"[^a-z']", '', p)) for p in w.lower().split('-'))
out = {}
for c, ids in chunks.items():
    raw = pcm(f'chunks/{c}.mp3'); words = []; owner = []; wid = []; cw = []
    for i in ids:
        for w in L[i].split():
            cw.append((i, w))
            for t in norm(w).split(): words.append(t); owner.append(i); wid.append(len(cw)-1)
    dec = Decoder(hmm=os.path.join(mp,'en-us/en-us'), dict=os.path.join(mp,'en-us/cmudict-en-us.dict'), logfn='/dev/null', samprate=16000)
    dec.set_align_text(' '.join(words)); dec.start_utt(); dec.process_raw(raw.tobytes(), full_utt=True); dec.end_utt()
    segs = [(s.word, s.start_frame/100, s.end_frame/100) for s in dec.seg() if s.word not in ('<s>','</s>','<sil>','(NULL)')]
    assert len(segs) == len(words), (c, len(segs), len(words))
    cuts = [0.0]
    for k in range(1, len(ids)):
        j = owner.index(ids[k]); cuts.append((segs[j-1][2] + segs[j][1]) / 2)
    cuts.append(len(raw)/16000)
    for k, i in enumerate(ids):
        subprocess.run(['ffmpeg','-v','error','-y','-i',f'chunks/{c}.mp3','-ss',f'{cuts[k]:.3f}','-to',f'{cuts[k+1]:.3f}','-c:a','libmp3lame','-q:a','2',f'voices_raw/{i}.mp3'],check=True)
        ws = {}
        for n, (tok, a, b) in enumerate(segs):
            if owner[n] != i: continue
            k2 = wid[n]; ws.setdefault(k2, [a, b]); ws[k2][1] = b
        out[i] = [{'w': cw[k2][1], 'start': round(a - cuts[k], 3), 'end': round(b - cuts[k], 3)} for k2, (a, b) in sorted(ws.items())]
        print(c, i, f'{cuts[k]:.2f}-{cuts[k+1]:.2f}', L[i][:50])

json.dump(out, open('chunk_words.json', 'w'), indent=0)
