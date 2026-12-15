import json,collections
items=json.load(open('/tmp/ebe/stk/mkt_split.json'))
for case,hs,split,gap,paid in items:
  sp=[{'cl':'marketing-amz' if s['lab'].startswith('Amazon') else 'marketing-d2c','el':s['lab'],'oc':s['oc'],'v':s['v']} for s in split]
  pay=collections.defaultdict(float)
  for s in sp:
    for w,x in s['v'].items():pay[w]+=x
  tot=-sum(pay.values())
  it={"id":f"adj-smo-mkt-bud27-{case}-w50","week":"2026-12-07","kind":"adj","by":"Claude","e":"SMO","sec":"mkt","line":"smo-mkt-bud27","nline":"Marketing to budget",
   "label":f"Snuggle Me · 2027 marketing to the FY27 budget{' at 2026 sales (77%)' if case=='down' else ''} (+{tot/1000:.2f}M)",
   "ccy":"USD","fx":1,"scen":"nosale" if case=='down' else "both","hscen":hs,
   "note":("Joanna 10 Dec ('marketing en SMO vale lo arreglamos'): SMO marketing paid each month of 2027 brought to the FY27 budget marketing of Snuggle Me"+(" scaled to 2026 sales (2026/2027 budget revenue 0.773), as Downside sales are at the 2026 level" if case=='down' else "")+
      ". Spread over the existing marketing lines pro rata. Gap by month USD k: "+json.dumps({m:round(g) for m,g in gap.items()})),
   "split":sp,"pay":{k:round(v,3) for k,v in sorted(pay.items())}}
  json.dump(it,open(f"/tmp/ebe/stk/{it['id']}.json","w"));print(it['id'],round(tot,1))
