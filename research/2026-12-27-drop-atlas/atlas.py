import json, os, statistics, sys
sys.path.insert(0, '/home/user/wt/lane2/tools')
L = '/tmp/lane2'
MAP = {'_Tcwp50BkKA':'dec24b','gF57RgHa2fE':'dec24','BnOJWyrvAxE':'dec23','yQTiDd1kKmI':'dec17','dFVv6QUMO4I':'dec18b','nS7rU0iZb3I':'dec18',
'N6vWvy0gWYk':'sp04','PYhHDgbU09A':'sp03','OapgaEL-au8':'sp02','IWjjCXo_xik':'sp01','za1AnBX4Sow':'dec14','hvMfuTcktI0':'dec12','pVy6CIbxq_M':'dec11',
'Xkx2JjW7mXc':'dec10','OMqX4eaDzM0':'dec09b','Cv7-LlbRPCs':'dec08','CiJkBc6s_Vc':'dec07','O4sXHH5U9NI':'dec06b','jn-N5qQ-4Jk':'dec06','DXIK6zNY87Q':'dec05b',
'zeQSLqlY1cc':'dec04b','xlYMF7F0HzE':'dec03b','4eTx7QlOZGg':'dec03','e2L2fEC-120':'dec02c','t-w_GiBQUrU':'dec02b','vxY1l9QfJsA':'dec02','AhRI3Qt0Nf4':'dec04',
'DN6nEvvDidY':'ep09','1EMmSPqlbVo':'ep04','M_mmWRED7Nc':'ep08','qrLMS9ezOu8':'ep06','PAqX4mc_tDQ':'ep07','Onp0foNn5ew':'ep05','9porGVokrZE':'ep01','y0a_wjSycZk':'hour',
'd-s-8lAWagI':'?hidden-cake','TvHVNPIwMSw':'?monster-voice','21S9Ypnvpas':'?cookies-every-night','A99kUi6pGVc':'?blames-everything'}
perf = {}
for r in json.load(open(L+'/perf.json'))['rows']:
    if r['platform']=='youtube' and r.get('permalink'):
        vid = r['permalink'].rstrip('/').split('/')[-1].split('=')[-1]
        l = r['cells'].get('live') or {}
        perf[vid] = (l.get('views'), l.get('likes'), r['title'])
rows = json.load(open(L+'/ret1.json'))['data'] + json.load(open(L+'/ret2.json'))['data']
by, rel = {}, {}
for r in rows:
    by.setdefault(r['video'], []).append((r['elapsed_video_time_ratio'], r['audience_watch_ratio']))
    if r['elapsed_video_time_ratio'] >= 0.995: rel[r['video']] = r.get('relative_retention_performance')
out = []
for vid, pts in by.items():
    pts.sort(); w = [p[1] for p in pts]
    if len(w) != 100: continue
    ep = MAP.get(vid, '?')
    dur, lines = None, []
    tp = f'{L}/eps/{ep}/timeline.json'
    caps = {}
    if os.path.exists(tp):
        t = json.load(open(tp)); dur = t.get('duration')
        try:
            for ln in json.load(open(f'{L}/eps/{ep}/script.json')).get('lines', []): caps[ln.get('id')] = (ln.get('speaker'), ln.get('caption') or ln.get('text') or '')
        except Exception: pass
        lines = [(v['start'], v['start']+v.get('dur',0), v['line']) for v in t.get('voices', [])]
    v = perf.get(vid, (None, None, ''))
    # per-second loss share: viewers lost in each 5% window as share of start viewers
    w0 = w[0]
    windows = []
    for k in range(0, 95, 5):
        lost = (w[k] - w[k+5]) / w0
        windows.append((k, round(lost, 3)))
    def at(p):
        if not dur: return None
        s = p/100*dur
        on = [l for l in lines if l[0]-0.3 <= s <= l[1]+0.3]
        if not on:
            b = [l for l in lines if l[1] < s]; on = b[-1:] if b else []
        if not on: return (round(s,1), '', '', '')
        sp, cap = caps.get(on[0][2], ('',''))
        return (round(s,1), on[0][2], sp, cap)
    # biggest drops by 2%-step: report top 4 drops (non-overlapping) after 2 %
    steps = [(i, w[i-1]-w[i]) for i in range(2, 100)]
    top = []
    for i, s in sorted(steps, key=lambda x: -x[1]):
        if s <= 0: break
        if all(abs(i-j) > 3 for j, _ in top): top.append((i, s))
        if len(top) == 5: break
    o = {'vid': vid, 'ep': ep, 'dur': dur, 'views': v[0], 'likes': v[1], 'title': v[2][:70], 'start': round(w0,3), 'end': round(w[-1],3),
         'end_rel_start': round(w[-1]/w0,3), 'w5': round(w[4],3), 'w20': round(w[19],3), 'w50': round(w[49],3), 'w90': round(w[89],3),
         'last10': round(1-w[-1]/w[89],3), 'rel_end': rel.get(vid),
         'loss_6_20s': None,
         'top_drops': [{'pct': i, 'lost_pts': round(s*100,1), 'share_of_start': round(s/w0*100,1), 'at': at(i)} for i, s in sorted(top)]}
    if dur:
        p6, p20 = min(99, int(6/dur*100)), min(99, int(20/dur*100))
        o['loss_6_20s'] = round((w[p6]-w[p20])/w[p6], 3)
        p10 = min(99,int(10/dur*100)); o['keep_10s'] = round(w[p10]/w0,3)
    out.append(o)
json.dump(out, open(L+'/atlas.json','w'), indent=1)
out.sort(key=lambda o: -(o['views'] or 0))
for o in out:
    print(f"{o['ep']:22} {o['views']!s:>6} dur={o['dur'] and round(o['dur'])} start={o['start']} end={o['end']} endrel={o['end_rel_start']} last10={o['last10']} 6-20s={o['loss_6_20s']} keep10={o.get('keep_10s')} rel={o['rel_end']}")
    for d in o['top_drops']: print('     ', d)
