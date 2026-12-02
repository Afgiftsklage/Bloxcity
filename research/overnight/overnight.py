# Overnight research runner (slow on purpose to avoid YouTube rate limits).
# - every hour: snapshot @tales_of_bloxcity Shorts view counts -> channel_snapshots.csv
# - between snapshots: one niche search every ~90 s (Shorts filter and "this week" filter) -> niche_dec.jsonl
# usage: python3 -I overnight.py <queries.txt> <outdir> <stop_unix_ts>
import json, re, sys, time, subprocess, urllib.parse, csv, os, datetime
QF, OUT, STOP = sys.argv[1], sys.argv[2], float(sys.argv[3])
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36'
def get(url):
    return subprocess.run(['curl', '-s', '-L', '-A', UA, '-H', 'Accept-Language: en', '-b', 'SOCS=CAI', url], capture_output=True, text=True).stdout
def views(t):
    if not t: return None
    t = t.replace(',', '').lower(); m = re.match(r'([\d.]+)\s*([km]?)', t)
    if not m: return 0 if 'no' in t else None
    return int(float(m.group(1)) * {'': 1, 'k': 1e3, 'm': 1e6}[m.group(2)])
def data(html):
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html)
    return json.loads(m.group(1)) if m else None
def walk(o, out):
    if isinstance(o, dict):
        if 'shortsLockupViewModel' in o:
            v = o['shortsLockupViewModel']; om = v.get('overlayMetadata', {})
            out.append({'id': v.get('onTap', {}).get('innertubeCommand', {}).get('reelWatchEndpoint', {}).get('videoId'),
                        'title': om.get('primaryText', {}).get('content'), 'views': views(om.get('secondaryText', {}).get('content')), 'kind': 'short'})
        if 'videoRenderer' in o:
            v = o['videoRenderer']
            out.append({'id': v.get('videoId'), 'title': ''.join(r.get('text', '') for r in v.get('title', {}).get('runs', [])),
                        'views': views(v.get('viewCountText', {}).get('simpleText')), 'age': v.get('publishedTimeText', {}).get('simpleText'),
                        'channel': v.get('ownerText', {}).get('runs', [{}])[0].get('text'), 'len': v.get('lengthText', {}).get('simpleText'), 'kind': 'video'})
        for x in o.values(): walk(x, out)
    elif isinstance(o, list):
        for x in o: walk(x, out)
def log(*a): print(datetime.datetime.utcnow().strftime('%H:%M:%S'), *a, flush=True)
qs = [l.strip() for l in open(QF) if l.strip()]
jobs = [(q, f) for q in qs for f in ('EgIYAQ%3D%3D', 'EgIIAw%3D%3D')]   # shorts filter, uploaded this week
snapf = os.path.join(OUT, 'channel_snapshots.csv'); nichef = os.path.join(OUT, 'niche_dec.jsonl')
last_snap = 0; backoff = int(os.environ.get("GAP", 90))
while time.time() < STOP:
    if time.time() - last_snap > 3600:
        d = data(get('https://www.youtube.com/@tales_of_bloxcity/shorts')); out = []
        if d: walk(d, out)
        ts = datetime.datetime.utcnow().isoformat(timespec='minutes')
        with open(snapf, 'a', newline='') as f:
            for r in out: csv.writer(f).writerow([ts, r['id'], r['views'], r['title']])
        log('snapshot', len(out)); last_snap = time.time()
    if jobs:
        q, f = jobs[0]
        d = data(get('https://www.youtube.com/results?search_query=' + urllib.parse.quote(q) + '&sp=' + f))
        if d is None:
            backoff = min(backoff * 2, 1800); log('blocked, backoff', backoff)
        else:
            jobs.pop(0); backoff = int(os.environ.get("GAP", 90)); out = []; walk(d, out)
            with open(nichef, 'a') as fh:
                for r in out:
                    if r['id'] and r['title']: fh.write(json.dumps({**r, 'q': q, 'filter': 'shorts' if f.startswith('EgIY') else 'week'}) + '\n')
            log(len(out), f[:4], q)
    time.sleep(backoff if jobs else 300)
    if not jobs: break
log('done')
