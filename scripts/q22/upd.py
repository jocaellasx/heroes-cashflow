import json,re,collections
exec(open('/tmp/q11s/herdn.py').read().split('for k in [')[0].split("MAP={")[0].replace("H=json.load(open('/tmp/up21/her.json'))","").replace("B=json.load(open('/tmp/q7/prev/f_.json'))['harvest_budget'];W=B['W']","W=[]").replace("I='/tmp/q11/sim/items/'","I='/tmp/q22/sim/items/'"),globals()) if False else None
src=open('/tmp/q11s/herdn.py').read()
mapsrc=src[src.index('MAP={'):src.index('NOTE=')]
exec(mapsrc)
O=json.load(open('/tmp/up21/her.json'));N=json.load(open('/tmp/up22/her.json'))
I='/tmp/q22/sim/items/';tot={}
for e in ['ONC','KGP','BOB']:
  for sec in ['cobros','mkt','pos','log']:
    p=I+f'adj-herdn-{e.lower()}-{sec}-w51.json';it=json.load(open(p))
    d=collections.defaultdict(collections.Counter)
    for k,(s2,l) in MAP[e].items():
      if s2!=sec: continue
      for w in set(O[e].get(k,{}))|set(N[e].get(k,{})):
        x=N[e].get(k,{}).get(w,0)-O[e].get(k,{}).get(w,0)
        if abs(x)>=0.0005: d[l][w]+=x
    if not d: continue
    for l,dv in d.items():
      s=next((s for s in it['split'] if s['el']==l and int(s.get('oc',0))==0),None)
      assert s,(e,sec,l)
      for w,x in dv.items(): s['v'][w]=round(s['v'].get(w,0)+x,3)
      for w,x in dv.items(): it['pay'][w]=round(it['pay'].get(w,0)+x,3)
    it['pay']=dict(sorted(it['pay'].items()))
    if 'v3 file' not in it['note']: it['note']+=" 15 Dec 18:36: updated to Joanna's file v3 (Amazon/DTC/B2B receipts lower; net cash 2027 = PC3 6.94 + stock 2.18 + receivables net 1.17 + prepayments 0.21 + 0.38 cost difference = 10.9M) — v3 file /tmp/up22."
    json.dump(it,open(p,'w'));tot[(e,sec)]=round(sum(sum(v.values()) for v in d.values()),1)
print(tot,round(sum(tot.values()),1))
