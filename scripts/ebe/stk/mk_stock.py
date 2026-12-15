import json,collections
d=json.load(open('/tmp/ebe/aud_now.json'));R=json.load(open('/tmp/ebe/stk/red.json'))
W=d['harvest_budget']['W']
CFG={'TUT':[('live-pos-balance','Live PO Balance')],'SMO':[('new-pos-balance','New POs - Balance'),('new-pos-freight-duty','New POs - Freight & Duty')]}
out={}
for e,lines in CFG.items():
  L={lab:v for lab,v in d['harvest_budget']['ent'][e]['lines']['pos'] if lab in [l[1] for l in lines]}
  red=dict(R[e]);ms=sorted(red)
  av={m:sum(-x for lab in L for w,x in zip(W,L[lab]) if w[:7]==m and x<0) for m in ms}
  # cap at 95% of available, redistribute
  for _ in range(20):
    ex=sum(max(0,red[m]-0.95*av[m]) for m in ms)
    if ex<1e-6:break
    for m in ms:red[m]=min(red[m],0.95*av[m])
    room={m:0.95*av[m]-red[m] for m in ms};tr=sum(room.values())
    for m in ms:red[m]+=ex*room[m]/tr
  split=[]
  for cl,el in lines:
    v={}
    for i,w in enumerate(W):
      m=w[:7]
      if m in red and av[m]>0 and L[el][i]<0: v[w]=round(red[m]*(-L[el][i])/av[m],3)
    split.append({'cl':cl,'el':el,'oc':0,'v':{k:x for k,x in v.items() if x}})
  pay=collections.defaultdict(float)
  for s in split:
    for w,x in s['v'].items():pay[w]+=x
  tot=sum(pay.values())
  print(e,'total',round(tot,1),{m:round(red[m]) for m in ms})
  out[e]=(split,{k:round(v,3) for k,v in sorted(pay.items())},tot,{m:round(red[m]) for m in ms})
NM={'TUT':'Tutti Bambini','SMO':'Snuggle Me'}
for e,(split,pay,tot,red) in out.items():
  it={"by":"Claude","ccy":"USD","fx":1,"kind":"adj","sec":"pos","scen":"nosale","hscen":"down","week":"2026-12-07","id":f"adj-dn27-{e.lower()}-stockneed-w50","e":e,
   "line":f"{e.lower()}-stockneed","nline":"Purchases vs stock need",
   "label":f"{NM[e]} · Downside: Apr–Dec 2027 purchases to stock need at 2026 sales ({tot/1000:.1f}M less)",
   "note":("Joanna 10 Dec ('considerando el stock que tienen a día de hoy… 3 meses antes'): need Dec 26–Dec 27 = consumption at 2026 pace (P&L COGS, budget seasonality) + 3 months' cover at end 2027 − stock today (NetSuite BS: finished goods + in transit, deposits paid) + unpaid supplier bills. Placed POs Dec 26–Mar 27 kept. "
     f"Apr–Dec 2027 payments phased on the sales 3 months later (deposit ~4 months, balance ~2 months before). Cut by month USD k: {red}."),
   "split":split,"pay":pay}
  json.dump(it,open(f"/tmp/ebe/stk/{it['id']}.json","w"))
