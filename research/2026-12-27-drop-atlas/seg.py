import json
L='/tmp/lane2'
A=json.load(open(L+'/atlas.json'))
rows=json.load(open(L+'/ret1.json'))['data']+json.load(open(L+'/ret2.json'))['data']
by={}
for r in rows: by.setdefault(r['video'],[]).append((r['elapsed_video_time_ratio'],r['audience_watch_ratio']))
DUR={'?cookies-every-night':58,'?blames-everything':61,'?monster-voice':43,'?hidden-cake':68}
print('ep views dur start | loss0-3s | loss3-10s(of@3s) | loss10s-85%(of@10s) | loss85-100%(of@85) | end/start relEnd')
res=[]
for o in A:
    w=[p[1] for p in sorted(by[o['vid']])]
    d=o['dur'] or DUR.get(o['ep'])
    if not d: continue
    ix=lambda s: max(0,min(99,round(s/d*100)-1))
    a,b,c,e=w[0],w[ix(3)],w[ix(10)],w[84]
    r=dict(ep=o['ep'],views=o['views'],dur=round(d),start=round(a,2),l03=round(1-b/a,3),l310=round(1-c/b,3),lmid=round(1-e/c,3),lend=round(1-w[-1]/e,3),endrel=o['end_rel_start'],rel=o['rel_end'])
    res.append(r)
res.sort(key=lambda r:-(r['views'] or 0))
for r in res: print(r)
json.dump(res,open(L+'/seg.json','w'),indent=1)
