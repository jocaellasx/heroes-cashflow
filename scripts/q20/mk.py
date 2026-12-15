import json
K={'TUT':.487,'ILT':.465,'SMO':.443}
LN={'TUT':('Live PO Balance','live-pos-balance'),'ILT':('Live POs - Balance','live-pos-balance'),'SMO':('New POs - Balance','new-pos-balance')}
B=json.load(open('pre_case_BaseOff.json'))['weekly'];D=json.load(open('pre_case_Downside.json'))['weekly']
W=D['weeks'];assert W==B['weeks']
tot=0
for e in K:
  bp=B['entities'][e]['blocks']['pos'];dp=D['entities'][e]['blocks']['pos']
  bc=B['entities'][e]['blocks']['cobros'];dc=D['entities'][e]['blocks']['cobros']
  d=[bp[i]-dp[i] if W[i]>='2027-03-08' else 0 for i in range(len(W))]
  cap=-K[e]*sum(bc[i]-dc[i] for i in range(len(W)))
  s=min(1,cap/sum(d))
  if e=='SMO': s=round(cap/-1912.0,4)  # cap base excl. Flexport financing rows (reviewer 4: SMO cut excl. FXPC = 1,912k)
  adj={}
  for i,w in enumerate(W):
    n=s*d[i-4] if i>=4 else 0
    a=d[i]-n
    if abs(a)>=0.0005: adj[w]=round(a,3)
  T=sum(adj.values());tot+=T
  print(e,'d',round(sum(d)),'cap',round(cap),'s',round(s,3),'adj total',round(T),'lost Dec',round(s*sum(d[-4:])))
  ln,cl=LN[e]
  it={"id":f"adj-dn27-{e.lower()}-poslag-w51","week":"2026-12-14","kind":"adj","by":"Claude","e":e,"ccy":"USD","fx":1,"sec":"pos","scen":"nosale","hscen":"down",
   "line":f"{e.lower()}-poslag","nline":"Downside purchases: cap at cost of lost sales + 1-month lag",
   "label":f"{e} · Downside purchases: cut ≤ cost of lost sales, 1-month lag",
   "note":f"Joanna 15 Dec ('si hazlo'): Downside purchase cuts vs Base (Nexxus off) are capped at the stock cost of the lost collections (stock-only K {K[e]} × lower collections = {-cap:,.0f}k vs {-sum(d):,.0f}k modelled, scale {s:.3f}) and reach the cash one month later (4-week lag) — management needs about a month to see the miss and the March cuts move to April. Only from 8 Mar 2027 (first 13 weeks unchanged). Net effect 2027 {T:,.0f}k USD. Built from the Base vs Downside pos block difference of the live model (15 Dec, after the TUT Y-row fix).",
   "pay":adj,"split":[{"el":ln,"oc":0,"cl":cl,"v":adj}]}
  json.dump(it,open(f"sim/items/{it['id']}.json",'w'))
print('total',round(tot))
