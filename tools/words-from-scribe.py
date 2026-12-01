# Word timings from ElevenLabs Scribe (free; run on each generated take through the connector) -> episodes/<ep>/words.json.
# episodes/<ep>/scribe.json holds [text, start, end] per word in RAW-take seconds; this shifts them by the silence process-voices.mjs trimmed
# and prints them over the loudness envelope so they can be checked by eye. usage: python3 tools/words-from-scribe.py dec02
import sys, json, subprocess
import numpy as np
ep = sys.argv[1]; d = f'episodes/{ep}'
sc = json.load(open(f'{d}/scribe.json')); voices = json.load(open(f'{d}/voices.json')); script = json.load(open(f'{d}/script.json'))
def lead(path, sr=16000):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', 'highpass=f=70', '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True, check=True).stdout, dtype=np.int16)
    w = sr // 100; thr = 32768 * 10 ** (-45 / 20); a = 0
    while a + w < len(x) and np.sqrt(np.mean(x[a:a + w].astype(float) ** 2)) < thr: a += w
    return max(0, a / sr - 0.04)
out = {}
for line in script['lines']:
    lid = line['id']; dur = voices[lid]['dur']; off = lead(f'{d}/voices_raw/{lid}.mp3'); want = line['caption'].split()
    assert len(want) == len(sc[lid]), (lid, want, sc[lid])
    out[lid] = [{'text': w, 'start': round(min(dur - 0.1, max(0, a - off)), 3), 'end': round(min(dur, max(b - off, a - off + 0.08)), 3)} for w, (_, a, b) in zip(want, sc[lid])]
    print(lid, f'lead {off:.2f} |', ' '.join(f"{w['text']}@{w['start']:.2f}" for w in out[lid]))
    env = voices[lid]['env']; marks = [' '] * len(env)
    for w in out[lid]: marks[min(len(env) - 1, int(w['start'] * 30))] = '^'
    print('    env ', ''.join(' .:-=+*#%@'[min(9, int(e * 10))] for e in env)); print('        ', ''.join(marks))
json.dump(out, open(f'{d}/words.json', 'w'), indent=1)
