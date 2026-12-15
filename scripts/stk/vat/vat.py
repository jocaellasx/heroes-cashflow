import json,datetime as dt,collections
DB='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items'
I=lambda i:json.load(open(f'{DB}/{i}.json'))
def mon(s):return dt.date.fromisoformat(s)
F={'TUT':{'dtc':0.2/(1.2*0.96),'b2b':0.9155/6,'in':0.2/1.2},'ILT':{'dtc':0.1/(1.1*0.977),'b2b':0.965/11,'in':0.1/1.1}}
out={}
for e,k in [('TUT','tut'),('ILT','ilt')]:
  per=collections.defaultdict(float);det=collections.defaultdict(float)
  for kind in ['dtc','b2b','log','mkt']:
    it=I(f'adj-flat27-{k}-{kind}-w50')
    for w,v in it['pay'].items():
      if w<'2027-01-01':continue
      d=-v  # budget-view extra (cobros +, costs -)
      if kind in('dtc','b2b'): vat=-d*F[e][kind]
      else: vat=-d*F[e]['in']   # extra cost (negative) -> reduces payable (positive)
      m=mon(w)+dt.timedelta(days=3)  # mid-week month
      per[(m.year,m.month)]+=vat;det[kind]+=vat
  # payment weeks
  pay={}
  if e=='TUT':
    qd={1:'2027-04-26',2:'2027-07-26',3:'2027-10-25'}
    for (y,mo),v in per.items():
      q=(mo-1)//3+1
      if q in qd: pay[qd[q]]=round(pay.get(qd[q],0)+v,3)
  else:
    for (y,mo),v in per.items():
      if mo==12:continue
      d21=dt.date(y,mo+1,21);wk=d21-dt.timedelta(days=d21.weekday())
      pay[wk.isoformat()]=round(pay.get(wk.isoformat(),0)+v,3)
  out[e]=dict(sorted(pay.items()))
  print(e,{k:round(v) for k,v in det.items()},'total',round(sum(pay.values())),'excluded (paid 2028)',round(sum(v for (y,m),v in per.items())-sum(pay.values())))
  print(out[e])
json.dump(out,open('vat.json','w'))
