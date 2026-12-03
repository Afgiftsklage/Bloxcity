# Hand corrections to words.json after tools/align-words.py (run again whenever words.json is regenerated).
import json
p='episodes/dec05b/words.json'; w=json.load(open(p))
def fix(lid, starts, end=None):
    ws=w[lid]; assert len(ws)==len(starts), lid
    for i,(x,s) in enumerate(zip(ws,starts)):
        x['start']=s; x['end']=(starts[i+1]-0.02) if i+1<len(starts) else (end or max(x['end'], s+0.3))
fix('L02',[0.0,0.13,0.27,0.55,0.97,1.63,1.9],2.45)
fix('L10',[0.17,0.97,1.73,1.95,2.3],2.75)
fix('L16',[0.07,1.2],1.75)
fix('L24',[0.1,0.95,1.93],3.3)
fix('L29',[0.03,0.13,0.4,0.6,0.72,1.27,1.62,2.2,2.3,2.85],3.2)
json.dump(w,open(p,'w'),indent=1)
