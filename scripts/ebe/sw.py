import json,math
d=json.load(open('/tmp/ebe/nosw.json'))
CASES={'base':'sale_budget','up':'upside_budget','down':'harvest_budget','bleed':'bleed_budget'}
MIN={'ONC':200,'KGP':200,'BOB':200,'SMO':250,'ILT':200}
FX={'ILT':0.6584};MINSW=50
out={}
for c,k in CASES.items():
  W=d[k]['W']
  me=[w for i,w in enumerate(W) if (i+1==len(W) or W[i+1][:7]!=w[:7]) and w>='2026-12-28']
  for e,m in MIN.items():
    if e=='KGP' and c in('base','up'):continue
    base=d[k]['ent'][e]['eop'][:];fx=FX.get(e,1.0);ev={}
    # fundings first: minimal HTL->entity where the path breaches the minimum (week before the breach)
    path=base[:]
    i=0
    while i<len(W):
      if path[i]<m-0.5 and W[i]>='2026-12-14':
        need=m-min(path[i:]);amt=math.ceil(need/fx/10)*10;wk=W[max(i-1,0)]
        ev[wk]=ev.get(wk,0)-amt
        for j in range(max(i-1,0),len(W)):path[j]+=amt*fx
      i+=1
    cum=0
    for mw in me:
      i=W.index(mw);room=min(path[j] for j in range(i,len(W)))-cum-m
      lc=math.floor(room/fx/10)*10 if room>0 else 0
      if lc*fx>=MINSW or (mw==me[-1] and lc>0 and False):
        ev[mw]=ev.get(mw,0)+lc;cum+=lc*fx
    fin=[p-sum(a*fx for w2,a in ev.items() if a>0 and w2<=w) for w,p in zip(W,path)]
    out[f'{e}|{c}']=ev
    print(c,e,'sweeps',sum(a for a in ev.values() if a>0),'n',sum(1 for a in ev.values() if a>0),'fund',{w:a for w,a in ev.items() if a<0},'min',round(min(fin[1:])),'end',round(fin[-1]))
json.dump(out,open('/tmp/ebe/sw.json','w'))
