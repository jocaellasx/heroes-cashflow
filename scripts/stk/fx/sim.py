import json,sys
n=json.load(open('/tmp/stk/eb/aud_new.json'))
ENTS=['BOB','SMO','KGP','ONC']
FIN=['Live POs - Balance','Live POs - Freight & Duty','Closed POs - Freight & Duty','New POs - Balance','New POs - Freight & Duty']
def L(v,e,lab):
  W=n[v]['W'];a=[0]*len(W)
  for l,arr in n[v]['ent'][e]['lines']['pos']:
    if l==lab: a=[x+y for x,y in zip(a,arr)]
  return a
def run(v,start_wk,stop_wk):
  W=n[v]['W'];N=len(W);i0=W.index(start_wk)
  dr={e:L(v,e,'FXPC Drawdown') for e in ENTS};rp={e:L(v,e,'FXPC Repayment') for e in ENTS}
  bills={e:[rp[e][i]+(dr[e][i-12] if i>=12 else 0) for i in range(N)] for e in ENTS}
  fin={e:[-sum(L(v,e,l)[i] for l in FIN) for i in range(N)] for e in ENTS}
  nd={e:dr[e][:i0]+[0]*(N-i0) for e in ENTS}
  bal=1500.0;hist=[]
  for i in range(N):
    rep=sum(bills[e][i]-(nd[e][i-12] if i>=12 else 0) for e in ENTS)
    post=bal+rep;cap=max(0,1500-post)
    if i>=i0 and W[i]<=stop_wk:
      F={e:max(0,fin[e][i]) for e in ENTS};S=sum(F.values())
      for e in ENTS: nd[e][i]=min(F[e],F[e]/S*cap) if S>0 else 0
    bal=post+sum(nd[e][i] for e in ENTS);hist.append(bal)
  nr={e:[bills[e][i]-(nd[e][i-12] if i>=12 else 0) for i in range(N)] for e in ENTS}
  dD={e:[nd[e][i]-dr[e][i] for i in range(N)] for e in ENTS};dR={e:[nr[e][i]-rp[e][i] for i in range(N)] for e in ENTS}
  return W,dD,dR,hist,nd,nr
if __name__=='__main__':
  for v,s,t in [('nosale_budget','2027-02-22','2027-12-27'),('harvest_budget','2027-02-22','2027-03-29')]:
    W,dD,dR,h,nd,nr=run(v,s,t)
    print(v,'max bal',round(max(h)),'end bal',round(h[-1]))
    for e in ENTS:
      net=[a+b for a,b in zip(dD[e],dR[e])];cum=0;mx=0
      for x in net: cum+=x;mx=max(mx,cum)
      print(' ',e,'draws27',round(sum(x for w,x in zip(W,nd[e]) if w>='2027')),'dDraw',round(sum(dD[e])),'dRep',round(sum(dR[e])),'net Dec27',round(sum(net)),'peak',round(mx))
