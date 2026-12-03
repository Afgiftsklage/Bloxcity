# Offline fallback for tools/transcribe.py: forced alignment of the known caption text with pocketsphinx (model ships inside the pip package,
# so it works when the whisper model cannot be downloaded). Aligns the RAW take (natural pitch aligns better than the pitched-up clip) and shifts
# the times by the silence that process-voices.mjs trimmed. Words the dictionary does not know (EWWW, NOOOO) are placed from the loudness envelope.
# usage: pip install pocketsphinx numpy ; python3 tools/align-words.py ep08   -> episodes/ep08/words.json  (same format as transcribe.py)
import sys, json, re, os, subprocess
import numpy as np
from pocketsphinx import Decoder, get_model_path
ep = sys.argv[1]; d = f'episodes/{ep}'; mp = get_model_path()
script = json.load(open(f'{d}/script.json')); voices = json.load(open(f'{d}/voices.json')); fps = script['fps']
def pcm(path, sr=16000):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout, dtype=np.int16)
def lead(x, sr=16000):      # leading silence of the raw take, as process-voices.mjs trims it (-45 dBFS, 10 ms windows, 40 ms pre-roll kept)
    w = sr // 100; thr = 32768 * 10 ** (-45 / 20); a = 0
    while a + w < len(x) and np.sqrt(np.mean(x[a:a + w].astype(float) ** 2)) < thr: a += w
    return max(0, a / sr - 0.04)
def bursts(env, n):         # n loudest-separated onsets in the 30 fps envelope (for words the dictionary does not have)
    on = [i for i in range(len(env)) if env[i] >= 0.18 and (i == 0 or env[i - 1] < 0.18)]
    while len(on) < n: on.append(on[-1] + 6 if on else 0)
    return [i / fps for i in on[:n]]
out = {}
for line in script['lines']:
    lid = line['id']; dur = voices[lid]['dur']; tempo = line.get('tempo') or script['characters'][line['speaker']].get('tempo') or 1; env = voices[lid]['env']; want = line['caption'].split()
    txt = ' '.join(re.sub(r"[^a-z']", '', w.lower()) for w in want); raw = pcm(f'{d}/voices_raw/{lid}.mp3'); off = lead(raw); times = None
    try:
        dec = Decoder(hmm=os.path.join(mp, 'en-us/en-us'), dict=os.path.join(mp, 'en-us/cmudict-en-us.dict'), logfn='/dev/null', samprate=16000)
        dec.set_align_text(txt); dec.start_utt(); dec.process_raw(raw.tobytes(), full_utt=True); dec.end_utt()
        if dec.hyp():
            segs = [((s.start_frame / 100 - off) / tempo, (s.end_frame / 100 - off) / tempo) for s in dec.seg() if s.word not in ('<s>', '</s>', '<sil>', '(NULL)') and not s.word.startswith('[')]
            if len(segs) == len(want): times = segs
    except Exception as e: pass
    how = 'aligned'
    if times is None:
        st = bursts(env, len(want)); times = [(a, (st[i + 1] if i + 1 < len(st) else dur) - 0.02) for i, a in enumerate(st)]; how = 'ENVELOPE (check by hand)'
    out[lid] = [{'text': w, 'start': round(min(dur - 0.1, max(0, a)), 3), 'end': round(min(dur, max(b, a + 0.08)), 3)} for w, (a, b) in zip(want, times)]
    print(lid, how, '|', ' '.join(f"{w['text']}@{w['start']:.2f}" for w in out[lid]))
    print('    env ', ''.join(' .:-=+*#%@'[min(9, int(e * 10))] for e in env), f'({dur}s, 30 fps)')
json.dump(out, open(f'{d}/words.json', 'w'), indent=1)
