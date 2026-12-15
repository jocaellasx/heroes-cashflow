import json,collections
d=json.load(open('/tmp/ebe/aud_now.json'));R=json.load(open('/tmp/ebe/stk/rule.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
NM={'TUT':'Tutti Bambini','SMO':'Snuggle Me'}
CFG={'TUT':[('live-pos-balance','Live PO Balance')],'SMO':[('new-pos-deposit','New POs - Deposit'),('new-pos-balance','New POs - Balance'),('new-pos-freight-duty','New POs - Freight & Duty')]}
JOBS=[('TUT','down','harvest_budget','q'),('SMO','down','harvest_budget','m'),('SMO','base','sale_budget','m')]
for e,case,k,mode in JOBS:
  r=R[f'{e}|{case}'];W=d[k]['W']
  delta={M[i]:r['dash'][i]-r['new'][i] for i in range(4,13)}   # + = cut spend
  if mode=='q':
    qd={}
    for q in [(4,5,6),(7,8,9),(10,11,12)]:
      ms=[M[i] for i in q];tot=sum(delta[m] for m in ms);dt=sum(r['dash'][i] for i in q)
      for i in q: qd[M[i]]=tot*r['dash'][i]/dt
    delta=qd
  lines=CFG[e];L={}
  for lab,v in d[k]['ent'][e]['lines']['pos']:
    if lab in [l[1] for l in lines]: L[lab]=v
  ms=sorted(delta);av={m:sum(-x for lab in L for w,x in zip(W,L[lab]) if w[:7]==m and x<0) for m in ms}
  # cap cuts at 95% available; carry excess cut to the next months with room
  carry=0
  for m in ms:
    want=delta[m]+carry
    if want>0.95*av[m]: carry=want-0.95*av[m];delta[m]=0.95*av[m]
    else: delta[m]=want;carry=0
  assert carry<1, (e,case,carry)
  split=[]
  for cl,el in lines:
    if el not in L: continue
    v={}
    for i,w in enumerate(W):
      m=w[:7]
      if m in delta and av[m]>0 and L[el][i]<0: v[w]=round(delta[m]*(-L[el][i])/av[m],3)
    v={a:b for a,b in v.items() if abs(b)>=0.001}
    if v: split.append({'cl':cl,'el':el,'oc':0,'v':v})
  pay=collections.defaultdict(float)
  for s in split:
    for w,x in s['v'].items():pay[w]+=x
  tot=sum(pay.values());dm={m:round(delta[m]) for m in ms}
  print(e,case,'net',round(tot,1),dm)
  hs='down' if case=='down' else 'nodown'
  iid=f"adj-dn27-{e.lower()}-stockneed-w50" if case=='down' else f"adj-{e.lower()}-stockneed-nodown-w50"
  it={"by":"Claude","ccy":"USD","fx":1,"kind":"adj","sec":"pos","scen":"nosale" if case=='down' else "both","hscen":hs,"week":"2026-12-07","id":iid,"e":e,
   "line":f"{e.lower()}-stockneed","nline":"Purchases vs stock need",
   "label":f"{NM[e]} · {'Downside' if case=='down' else 'Base/Upside/Bleed'}: Apr–Dec 2027 purchases to stock need, paid ~3 months ahead ({'%+.1f'%(-tot/1000)}M spend)",
   "note":("Joanna 10 Dec ('considerando el stock que tienen a día de hoy… 3 meses antes'): paid stock (NetSuite BS: finished goods + in transit + supplier deposits − unpaid bills, rolled forward with forecast supplier cash − consumption) kept at 3 months of the next months' consumption at each month-end from April 2027; Dec 26–Mar 27 placed POs kept. "
     +("Consumption = FY27 budget COGS × Downside/Base sales (TUT 0.888, SMO 0.773). " if case=='down' else "Consumption = FY27 budget COGS. ")
     +"Change by month (+ = less spend) USD k: "+json.dumps(dm)),
   "split":split,"pay":{a:round(b,3) for a,b in sorted(pay.items())}}
  json.dump(it,open(f"/tmp/ebe/stk/{iid}.json","w"))
