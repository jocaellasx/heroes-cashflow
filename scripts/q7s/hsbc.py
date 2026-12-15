import json,datetime as dt,collections
I='/tmp/q7/sim/items/';B=json.load(open('/tmp/q7/b_0.json'))
FX=1.2935;START0=1204.3*FX;CAP=2500*FX;EXTRA=1000*FX;R=0.065
def add(w,n):return (dt.date.fromisoformat(w)+dt.timedelta(weeks=n)).isoformat()
def mend(w):  # week containing month end -> month key of that end
  d=dt.date.fromisoformat(w);e=d+dt.timedelta(days=6)
  return e.month!=d.month or (e+dt.timedelta(days=1)).month!=e.month
for k,h,scen in (('sale_budget','base','sale'),('upside_budget','up','sale'),('harvest_budget','down','nosale')):
  b=B[k];W=b['W'];L=dict((n,v) for n,v in b['ent']['TUT']['lines']['pos'] if n in('HSBC Loan Bond Draw-Down','HSBC Loan Bond Repayment','Live PO Balance'))
  base=[];o=START0
  for j in range(len(W)): o+=L['HSBC Loan Bond Draw-Down'][j]+L['HSBC Loan Bond Repayment'][j];base.append(o)
  x={};rep=collections.Counter()
  def extra_out(w): return sum(v for ww,v in x.items() if ww<=w<add(ww,10))
  for j,w in enumerate(W):
    if w<'2027-01-04':continue
    need=max(0,-L['Live PO Balance'][j]); eo=extra_out(w)
    room=max(0,min(EXTRA-eo, CAP-(base[j]+eo)))
    v=min(need,room)
    if v>0.0005: x[w]=round(v,3)
  dv=x; rv={};pay=collections.Counter();iv={};acc=0
  for w,v in x.items():
    pay[w]+=v; r=add(w,10)
    if r<=W[-1]: rv[r]=-v; pay[r]-=v
  for w in W:
    if w<'2027-01-04':continue
    acc+=extra_out(w)*R/52
    if mend(w) and acc>0.0005: iv[w]=round(-acc,3);pay[w]-=acc;acc=0
  sp=[{'el':'Live PO Balance','oc':0,'cl':'live-pos-balance','v':dict(dv)},{'el':'Y','oc':0,'cl':'other','v':{w:-v for w,v in dv.items()}},
      {'el':'HSBC Loan Bond Draw-Down','oc':0,'cl':'hsbc-drawdown','v':dict(dv)},{'el':'HSBC Loan Bond Repayment','oc':0,'cl':'hsbc-repayment','v':{w:round(v,3) for w,v in rv.items()}}]
  it={'week':'2026-12-14','kind':'adj','e':'TUT','ccy':'USD','fx':1,'scen':scen,'hscen':h,'lever':'hsbc','id':f'adj-hsbc1m-tut-{h}-w51','by':'Claude','sec':'pos','line':'hsbc1m','nline':'HSBC trade +1M GBP',
    'label':'Tutti · HSBC trade line +1M GBP (button): more PO balances paid with import loan bonds','split':sp,'pay':{w:round(v,3) for w,v in sorted(pay.items()) if abs(v)>=0.0005},
    'note':"Joanna 15 Dec: 'quiero un botón que sea trade HSBC sube por 1m gbp, que afectaría a las POs que puedo financiar, en todos los casos'. Only with the HSBC +1M GBP button on. From 4 Jan 2027 the loan-bond limit is 2.5M GBP instead of 1.5M: PO balances that the model pays in cash (Live PO Balance) are paid with a loan bond while the extra bonds stay ≤ 1M GBP (1,293.5k USD at 1.2935) and total bonds ≤ 2.5M GBP; each bond repaid 10 weeks later; interest 6.5% a year (assumed, as on the other bonds) on the extra balance, paid in the month-end week. Bonds still open at 27 Dec 2027 are repaid after the horizon. Script /tmp/q7s/hsbc.py."}
  json.dump(it,open(I+it['id']+'.json','w'))
  peak=max(extra_out(w) for w in W)
  print(it['id'],'draw',round(sum(dv.values())),'repay',round(sum(rv.values())),'int',round(sum(iv.values())),'net',round(sum(pay.values())),'peak extra',round(peak),'Dec27 extra',round(extra_out(W[-1])))
  # interest into split
  it['split'].append({'el':'Interest','oc':0,'cl':'interest','v':iv})
  json.dump(it,open(I+it['id']+'.json','w'))
