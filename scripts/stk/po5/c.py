import json,openpyxl,collections,datetime as dt
U=1/0.770241
a=json.load(open('/tmp/stk/aud.json'))['sale_budget'];W=a['W'];t=a['ent']['TUT']['lines']['pos']
def line(lab):
  r=[0]*len(W)
  for l,arr in t:
    if l==lab: r=[x+(y or 0) for x,y in zip(r,arr)]
  return r
dash=[x+y for x,y in zip(line('Live PO Balance'),line('Y'))]
draw=line('HSBC Loan Bond Draw-Down'); rep=line('HSBC Loan Bond Repayment')
# NS weekly TUT (all unpaid incl bond-pending) USD
exec(open('/tmp/stk/po5/b.py').read().split("print('---check')")[0].replace("print(","(lambda *a,**k:None)("))
wk=lambda d: (d-dt.timedelta(days=d.weekday())).strftime('%Y-%m-%d')
ns=collections.defaultdict(float)
for po,rs in byPO.items():
  if ent(rs[0])!='TUT': continue
  oa=sum(r[10] for r in rs); ratio=min(1,unb.get(po,0)/oa) if oa else 0
  for r in rs: ns[wk(max(r[15],NOW))]+=r[14]*ratio*U*1
for l in open('/tmp/stk/po5/bills.txt'):
  po,u,fx,due=l.split()
  if po in byPO and ent(byPO[po][0])=='TUT': ns[wk(max(dt.datetime.fromisoformat(due),NOW))]+=float(u)*float(fx)/1000*U
mon=lambda w:w[:7]
gapm={'2027-01':0,'2027-02':0}
for i,w in enumerate(W):
  if mon(w) in gapm: gapm[mon(w)]+=ns.get(w,0)+dash[i]
print('gap by month',{k:round(v) for k,v in gapm.items()})
nsm={m:sum(ns.get(w,0) for w in W if mon(w)==m) for m in gapm}
P={w:gapm[mon(w)]*ns.get(w,0)/nsm[mon(w)] for w in W if mon(w) in gapm}
# bond
out=1120.9; newrep=collections.defaultdict(float); D={}
for i,w in enumerate(W):
  out+= (draw[i]+rep[i])/U   # rep negative
  out-= newrep.get(w,0)
  p=P.get(w,0)/U
  room=max(0,1500-out); d=min(p,room); D[w]=d*U; out+=d
  if d>0: newrep[W[i+10]]+=d
  if mon(w)<'2027-04': print(w,'out',round(out),'room',round(room),'P',round(P.get(w,0)),'bond',round(d*U))
pay=collections.defaultdict(float); v={'live':{},'y':{},'dd':{},'rp':{}}
for w,p in P.items():
  v['live'][w]=-(p-D[w]); v['y'][w]=-D[w]; v['dd'][w]=D[w]
for w,g in newrep.items(): v['rp'][w]=-g*U
for k in v:
  for w,x in v[k].items(): pay[w]+=x
pay={w:round(x,3) for w,x in sorted(pay.items()) if abs(x)>0.0005}
json.dump({'pay':pay,'v':{k:{w:round(x,3) for w,x in sorted(d.items()) if abs(x)>0.0005} for k,d in v.items()},'P':P,'D':D},open('/tmp/stk/po5/tut_item.json','w'))
print('total P',round(sum(P.values())),'bond',round(sum(D.values())),'pay sum',round(sum(pay.values())))
print('impact to 1 Mar wk',round(sum(x for w,x in pay.items() if w<='2027-03-01')))
