import json,os,statistics
L='/tmp/lane2'
A={o['vid']:o for o in json.load(open(L+'/atlas.json'))}
rows=json.load(open(L+'/ret1.json'))['data']+json.load(open(L+'/ret2.json'))['data']
by={}
for r in rows: by.setdefault(r['video'],[]).append((r['elapsed_video_time_ratio'],r['audience_watch_ratio']))
out={}
for vid,o in A.items():
    ep=o['ep']; d=o['dur']
    if not d or not os.path.exists(f'{L}/eps/{ep}/timeline.json'): continue
    w=[p[1] for p in sorted(by[vid])]
    def at(s):
        x=s/d*100
        if x<=1: return w[0]
        if x>=100: return w[-1]
        i=int(x); f=x-i
        return w[i-1]+(w[min(i,99)]-w[i-1])*f
    t=json.load(open(f'{L}/eps/{ep}/timeline.json'))
    sc={l['id']:l for l in json.load(open(f'{L}/eps/{ep}/script.json')).get('lines',[])}
    vs=sorted(t.get('voices',[]),key=lambda v:v['start'])
    segs=[]
    for i,v in enumerate(vs):
        a=v['start']; b=vs[i+1]['start'] if i+1<len(vs) else d
        if b-a<0.3: continue
        la, lb = at(max(a,0.33)), at(b)
        loss=(la-lb)/la; rate=loss/(b-a)
        l=sc.get(v['line'],{})
        segs.append(dict(line=v['line'],sp=l.get('speaker'),cap=l.get('caption') or l.get('text',''),a=round(a,1),b=round(b,1),loss=round(loss,3),rate=round(rate,4),note=(l.get('note') or '')[:120]))
    med=statistics.median([s['rate'] for s in segs]) if segs else 0
    for s in segs: s['x']=round(s['rate']/med,2) if med>0 else None
    out[ep]=dict(views=o['views'],dur=d,segs=segs,med=med)
json.dump(out,open(L+'/lines.json','w'),indent=1)
for ep,v in sorted(out.items(),key=lambda kv:-(kv[1]['views'] or 0)):
    print(f"\n## {ep} views={v['views']} dur={round(v['dur'])} median loss/s={v['med']:.4f}")
    for s in v['segs']:
        flag=' <<<' if s['x'] and s['x']>=2 and s['a']>2.5 else ''
        print(f"  {s['a']:5.1f}-{s['b']:5.1f} {s['line']:4} {str(s['sp'])[:7]:7} loss={s['loss']*100:4.1f}% x{s['x']}{flag}  {s['cap'][:75]}")
