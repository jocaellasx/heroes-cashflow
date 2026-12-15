import json,collections
d=json.load(open('/tmp/ebe/aud_cur.json'));R=json.load(open('rule25.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
U=1/0.770241
for case,k in [('base','sale_budget'),('down','harvest_budget')]:
  W=d[k]['W'];t=d[k]['ent']['TUT']['lines']['pos']
  def line(lab):
    r=[0]*len(W)
    for l,a in t:
      if l==lab: r=[x+(y or 0) for x,y in zip(r,a)]
    return r
  live=line('Live PO Balance');dr=line('HSBC Loan Bond Draw-Down');rp=line('HSBC Loan Bond Repayment')
  r=R[case];delta={M[i]:r['new'][i]-r['dash'][i] for i in range(13)}  # + = more spend
  wks=collections.defaultdict(list)
  for i,w in enumerate(W): wks[w[:7]].append(i)
  V={'live':collections.defaultdict(float),'y':collections.defaultdict(float),'dd':collections.defaultdict(float),'rp':collections.defaultdict(float)}
  # spend increases: evenly over weeks of month
  P={}
  for m,x in delta.items():
    if x>0.5:
      ws=[i for i in wks[m] if W[i]>='2027-01-18']   # ordered today, paid ~40 days later
      for i in ws: P[i]=x/len(ws)
  # cuts: pro-rata on Live PO Balance, cap 95%
  carry=0
  for m in M:
    x=-delta[m]+carry if delta[m]<-0.5 or carry>0 else 0
    if x<=0: continue
    av=sum(-live[i] for i in wks[m] if live[i]<0)
    c=min(x,0.95*av);carry=x-c
    for i in wks[m]:
      if live[i]<0: V['live'][W[i]]+=c*(-live[i])/av
  assert carry<1,carry
  O=[];o=1120.9
  for i in range(len(W)): o+=(dr[i]+rp[i])/U;O.append(o)
  newrep=collections.defaultdict(float);bond=0;log=[]
  for i,w in enumerate(W):
    p=P.get(i,0)/U;room=max(0,1500-max(O[i:i+10]));b=min(p,room)
    for j in range(i,min(i+10,len(W))): O[j]+=b
    if b>0: newrep[i+10]+=b;bond+=b*U
    if p>0:
      V['live'][w]+=-(p-b)*U;V['y'][w]+=-b*U;V['dd'][w]+=b*U
      log.append((w,round(p*U),round(b*U),round(room*U)))
  for i,g in newrep.items(): V['rp'][W[i]]+=-g*U
  print(case,'bond room log (week,topup,bond,room USD)',log)
  print(case,'on bond',round(bond),'direct',round(sum(P.values())-bond))
  CL={'live':('live-pos-balance','Live PO Balance'),'y':('other','Y'),'dd':('hsbc-drawdown','HSBC Loan Bond Draw-Down'),'rp':('hsbc-repayment','HSBC Loan Bond Repayment')}
  split=[];pay=collections.defaultdict(float)
  for kk,(cl,el) in CL.items():
    v={w:round(x,3) for w,x in sorted(V[kk].items()) if abs(x)>=0.001}
    if v: split.append({'cl':cl,'el':el,'oc':0,'v':v})
    for w,x in v.items(): pay[w]+=x
  pay={w:round(x,3) for w,x in sorted(pay.items()) if abs(x)>=0.001}
  dmm=collections.defaultdict(float)
  for kk in ('live','y'):
    for w,x in V[kk].items(): dmm[w[:7]]-=x
  dm={m:round(x) for m,x in sorted(dmm.items()) if abs(x)>=0.5}
  iid='adj-dn27-tut-cover25-w50' if case=='down' else 'adj-tut-cover25-nodown-w50'
  it={"by":"Claude","ccy":"USD","fx":1,"kind":"adj","sec":"pos","scen":"nosale" if case=='down' else "both","hscen":"down" if case=='down' else "nodown",
   "week":"2026-12-07","id":iid,"e":"TUT","line":"tut-cover25","nline":"Purchases vs stock need",
   "label":f"Tutti Bambini · {'Downside' if case=='down' else 'Base/Upside/Bleed'}: stock cover never below 2.5 months (top-up orders Feb–Mar 27 via loan bond where room, less buying May–Jun)",
   "note":("Joanna 10 Dec ('no puede bajar de 2.5 meses… un pedido que llegará y se pagará como en 40 días'; 'cuando se pueda usar el loan bond lo usamos'): TUT paid stock (NetSuite BS rolled forward with supplier cash − FY27 budget COGS"+(" × 0.888" if case=='down' else "")+") kept at ≥2.5 months of next months' consumption from Jan 2027; top-up orders paid ~40 days after order; paid through the HSBC loan bond (1.5M GBP facility, repaid 10 weeks later) where there is room, the rest direct. From Apr 27 no buying above 3 months, so May–Jun purchases are lower. Change in supplier purchases by month (+ = more) USD k: "+json.dumps(dm)),
   "split":split,"pay":pay}
  json.dump(it,open(f'{iid}.json','w'))
  cm=collections.defaultdict(float)
  for w,x in pay.items(): cm[w[:7]]+=x
  print(iid,'cash by month',{m:round(x) for m,x in sorted(cm.items())},'total',round(sum(pay.values())))
