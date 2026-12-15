import json,re,collections
d=json.load(open('/tmp/ebe/tut25/after.json'));W=d['sale_budget']['W']
CUT='2027-05-01'   # orders placed in Q1 at budget pace are paid up to April (~40 days)
CFG={'TUT':[('live-pos-balance','Live PO Balance')],'ILT':[('live-pos-balance','Live POs - Balance')],'SMO':[('new-pos-balance','New POs - Balance'),('new-pos-deposit','New POs - Deposit')]}
NM={'TUT':'Tutti Bambini','ILT':'Il Tutto','SMO':'Snuggle Me'}
def line(k,e,lab):
  r=[0]*len(W)
  for l,v in d[k]['ent'][e]['lines']['pos']:
    if l==lab: r=[a+(b or 0) for a,b in zip(r,v)]
  return r
# TUT later months from the 3-month rule (Downside consumption), with Dec–Apr = Base
P=json.load(open('/tmp/ebe/stk/need.json'));R=json.load(open('/tmp/ebe/q1/tut_rule.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)];FXG=1.31
p=P['TUT|down'];cons=[p['dec26']]+p['cons'];fut=p['cons']+p['cons'][:3];paid=p['start']+205*FXG-580*FXG
new=[];cov=[]
for i in range(13):
  T=sum(fut[i:i+3]);c=R['base'][i] if i<=4 else max(0,cons[i]+T-paid)
  paid+=c-cons[i];new.append(c);cov.append(round(paid/(T/3),2))
tutdelta={M[i]:new[i]-R['down'][i] for i in range(5,13)}   # + = more spend, May on
print('TUT rule new',[round(x) for x in new],'cover',cov);print('TUT May+ delta',{k:round(v) for k,v in tutdelta.items()})
OUT={}
for e,LS in CFG.items():
  B={el:line('sale_budget',e,el) for cl,el in LS};H={el:line('harvest_budget',e,el) for cl,el in LS}
  V={el:{} for cl,el in LS};extra=0
  for cl,el in LS:
    for i,w in enumerate(W):
      if w<CUT and abs(B[el][i]-H[el][i])>0.0005: V[el][w]=B[el][i]-H[el][i];extra-=B[el][i]-H[el][i]
  main=LS[0][1]
  if e=='TUT':
    carry=0
    for m in sorted(tutdelta):
      x=tutdelta[m];ws=[i for i,w in enumerate(W) if w[:7]==m]
      want=carry-x    # cut wanted (+)
      if want>0:
        av=sum(-H[main][i] for i in ws if H[main][i]<0);c=min(want,0.95*av);carry=want-c
        for i in ws:
          if H[main][i]<0: V[main][W[i]]=V[main].get(W[i],0)+c*(-H[main][i])/av
      else:
        carry=0
        for i in ws: V[main][W[i]]=V[main].get(W[i],0)+want/len(ws)
    assert carry<1,('TUT',carry)
  else:
    carry=extra
    for i,w in enumerate(W):
      if w<CUT or carry<=0.001: continue
      av=sum(-H[el][i] for cl,el in LS if H[el][i]<0)
      if av<=0: continue
      c=min(carry,0.5*av);carry-=c   # spread: at most half of each week's purchases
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
  mm={k:round(x) for k,x in sorted(m.items()) if abs(x)>=0.5}
  iid=f'adj-dn27-{e.lower()}-q1asbase-w50'
  why=("from May 2027 TUT buys to keep 3 months of stock cover on Downside sales (FY27 budget COGS × 0.888)" if e=='TUT' else "the extra stock is bought less from May 2027 (at most half of each week's purchases until recovered)")
  it={"by":"Claude","ccy":"USD","fx":1,"kind":"adj","sec":"pos","scen":"nosale","hscen":"down","week":"2026-12-07","id":iid,"e":e,
   "line":f"{e.lower()}-q1asbase","nline":"Purchases vs stock need",
   "label":f"{NM[e]} · Downside: orders placed in Q1 at budget pace (paid to April as in the Base), buying slows from May",
   "note":"Joanna 10 Dec ('en Q1 voy a comprar como si fuera a conseguir el budget… el ritmo de compras bajaría luego'): Downside supplier payments Dec 2026–Apr 2027 set equal to the Base (Q1 orders at budget pace, paid ~40 days later); "+why+". Cash change by month (+ = less spend) USD k: "+json.dumps(mm),
   "split":split,"pay":v}
  json.dump(it,open(f'/tmp/ebe/q1/{iid}.json','w'))
  print(iid,mm,'sum',round(sum(v.values()),2))
