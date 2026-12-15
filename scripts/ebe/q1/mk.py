import json,collections
d=json.load(open('/tmp/ebe/tut25/after.json'));W=d['sale_budget']['W']
CFG={'TUT':[('live-pos-balance','Live PO Balance')],'ILT':[('live-pos-balance','Live POs - Balance')],'SMO':[('new-pos-balance','New POs - Balance'),('new-pos-deposit','New POs - Deposit')]}
NM={'TUT':'Tutti Bambini','ILT':'Il Tutto','SMO':'Snuggle Me'}
def line(k,e,lab):
  r=[0]*len(W)
  for l,v in d[k]['ent'][e]['lines']['pos']:
    if l==lab: r=[a+(b or 0) for a,b in zip(r,v)]
  return r
for e,LS in CFG.items():
  V={}
  B={el:line('sale_budget',e,el) for cl,el in LS};H={el:line('harvest_budget',e,el) for cl,el in LS}
  tot=0
  for cl,el in LS:
    V[el]={}
    for i,w in enumerate(W):
      if w<'2027-04-01' and abs(B[el][i]-H[el][i])>0.0005: V[el][w]=B[el][i]-H[el][i];tot-=B[el][i]-H[el][i]
  carry=tot
  for i,w in enumerate(W):
    if w<'2027-04-01' or carry<=0.001: continue
    av=sum(-H[el][i] for cl,el in LS if H[el][i]<0)
    if av<=0: continue
    c=min(carry,0.95*av);carry-=c
    for cl,el in LS:
      if H[el][i]<0: V[el][w]=V[el].get(w,0)+c*(-H[el][i])/av
  assert carry<1,(e,carry)
  split=[];v=collections.defaultdict(float)
  for cl,el in LS:
    vv={w:round(x,3) for w,x in sorted(V[el].items()) if abs(x)>=0.001}
    if vv: split.append({'cl':cl,'el':el,'oc':0,'v':vv})
    for w,x in vv.items(): v[w]+=x
  v={w:round(x,3) for w,x in sorted(v.items()) if abs(x)>=0.001}
  m=collections.defaultdict(float)
  for w,x in v.items(): m[w[:7]]+=x
  iid=f'adj-dn27-{e.lower()}-q1asbase-w50'
  it={"by":"Claude","ccy":"USD","fx":1,"kind":"adj","sec":"pos","scen":"nosale","hscen":"down","week":"2026-12-07","id":iid,"e":e,
   "line":f"{e.lower()}-q1asbase","nline":"Purchases vs stock need",
   "label":f"{NM[e]} · Downside: Q1 2027 purchases as in the Base (orders placed for the budget), {round(tot)}k bought less from April",
   "note":"Joanna 10 Dec ('en Q1 voy a comprar como si fuera a conseguir el budget… el ritmo de compras bajaría luego'): Downside Dec 26–Mar 27 supplier payments set equal to the Base; the extra stock is bought less from April 2027 (first weeks with purchases, pro rata to the Downside purchases), same total for the year. Cash by month USD k: "+json.dumps({k:round(x) for k,x in sorted(m.items())}),
   "split":split,"pay":v}
  json.dump(it,open(f'/tmp/ebe/q1/{iid}.json','w'))
  print(iid,{k:round(x) for k,x in sorted(m.items())},'sum',round(sum(v.values()),3))
