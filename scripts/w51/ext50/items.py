import json,os,glob,collections,datetime,calendar
L='live17';O='live18_new/items';os.makedirs(O,exist_ok=True)
K=29;N=56
M=json.load(open('ext/merge_out.json'));W=json.load(open('live18_new/weeks/2026-12-07.json'));weeks=W['weeks'];H2=weeks[K:]
XE=json.load(open('ext/sale/entdetail.json'))['entities']
def ldv(i):
  d=json.load(open(f'{L}/items/{i}.json'));return d
out={}
def put(it): out[it['id']]=it
D=lambda s:datetime.date.fromisoformat(s)
# 1 base-matched unmodified items
W0=json.load(open(f'{L}/weeks/2026-12-07.json'));W0=W0.get('data',W0)
base0={b['id']:b for k in ('exc','tax') for b in W0['base'][k]}
for i,add in M['baseAdd'].items():
  p=f'{L}/items/{i}.json'
  if not os.path.exists(p): continue
  it=json.load(open(p));it=it.get('data',it)
  if it.get('pay')!=base0[i]['pay']: continue
  it['pay'].update(add);put(it)
for kind,lst in M['newBase'].items():
  for b in lst: put(dict(b))
# 2 rules ending 21 Jun
for p in glob.glob(f'{L}/items/*.json'):
  it=json.load(open(p));it=it.get('data',it)
  if it.get('week')!='2026-12-07':continue
  r=it.get('rule')
  if r and r.get('end')=='2027-06-21': r['end']=weeks[-1];put(it)
def get(i): it=json.load(open(f'{L}/items/{i}.json'));return it.get('data',it)
# 3 TUT logistics weekly -10 GBP
it=get('adj-tut-logistics-26-w50');fx=it['fx']
for wk in H2: it['lcpay'][wk]=-10;it['pay'][wk]=round(-10*fx,3)
put(it)
# 4 PAYE (Mon 7-13) -13, Deel (Mon 22-28) -5 GBP monthly
it=get('adj-tut-paye-deel-26-w50');fx=it['fx']
for wk in H2:
  d=D(wk).day
  v=-13 if 7<=d<=13 else (-5 if 22<=d<=28 else 0)
  if v: it['lcpay'][wk]=v;it['pay'][wk]=round(v*fx,3)
put(it)
# 5 HTL Lite savings: week containing the 21st
it=get('adj-htl-lite-savings-w50');lc=list(it['lcpay'].values())[0];us=list(it['pay'].values())[0]
for wk in H2:
  d=D(wk)
  if d<=d.replace(day=21)<=d+datetime.timedelta(days=6) or (d.day<=21<=d.day+6): it['lcpay'][wk]=lc;it['pay'][wk]=us
put(it)
# 6 New POs 2027 TUT (loan bonds) / ILT (cash): same method, July-December added
A={'TUT':[1859,1229,1462,1566,1491,1472,1619,1363,1604,1387,2783,1826],'ILT':[587,652,645,766,822,1237,798,842,569,927,1130,893]}
def lines(E,labs):
  ls=XE[E]['lines']['pos'];return [sum(l['v'][i] for l in ls if l['label']==lab) for i in range(N)] if isinstance(labs,str) else None
g=lambda E,lab:[sum(l['v'][i] for l in XE[E]['lines']['pos'] if l['label']==lab) for i in range(N)]
mo=collections.OrderedDict()
for i,wk in enumerate(weeks):
  if wk>='2027-07-01': mo.setdefault(wk[:7],[]).append(i)
# TUT
it=get('adj-tut-newpos-2027-w50');fx=it['fx']
draw=g('TUT','HSBC Loan Bond Draw-Down');rep=g('TUT','HSBC Loan Bond Repayment');lpo=g('TUT','Live PO Balance');frt=g('TUT','Estimated Freight')
avg=sum(A['TUT'])/12;buy=[it['purchases'].get(wk,0) for wk in weeks]
buy[weeks.index('2027-06-28')]=it['purchases']['2027-06-21']   # June weekly rate
tutlog=[]
for m,ix in mo.items():
  t=(0.5*avg+0.5*A['TUT'][int(m[5:])-1])*len(ix)/(52/12);ex=sum(draw[i]-lpo[i]-frt[i] for i in ix);add=max(0,t-ex)
  tutlog.append((m,round(t),round(ex),round(add)))
  for i in ix: buy[i]=add/len(ix)
LIM=1500*fx;Ob=1120.9*fx;sched=[0]*(N+12);outN=0;pay={};fin={};cash={}
for i,wk in enumerate(weeks):
  Ob+=draw[i]+rep[i];r=sched[i];outN-=r
  if r: pay[wk]=round(pay.get(wk,0)-r,3)
  b=buy[i]
  if b:
    room=max(0,LIM-Ob-outN);fi=min(b,room);c=b-fi
    if fi: sched[i+10]+=fi;outN+=fi;fin[wk]=round(fi,3)
    if c: pay[wk]=round(pay.get(wk,0)-c,3);cash[wk]=round(c,3)
old=it['pay']
diffH1=[wk for wk in weeks[:K] if abs(pay.get(wk,0)-old.get(wk,0))>0.01]
it.update({'pay':pay,'lcpay':{k:round(v/fx,3) for k,v in pay.items()},'financed':fin,'purchases':{weeks[i]:round(b,3) for i,b in enumerate(buy) if b}})
it['note']+=' Extended to December 2027 with the same method (7 Dec); after the 21 Jun the bonds drawn are repaid 10 weeks later within the horizon.'
put(it)
print('TUT H1 diffs',diffH1,'purchases H2',round(sum(buy[K:])),'cash H2',round(sum(v for k,v in pay.items() if k>=H2[0])),tutlog)
# ILT
it=get('adj-ilt-newpos-2027-w50')
ex=[a+b for a,b in zip(g('ILT','Live POs - Balance'),g('ILT','Live POs - Freight & Duty'))]
avg=sum(A['ILT'])/12;iltlog=[]
it['pay']['2027-06-28']=it['pay']['2027-06-21'];it['lcpay']['2027-06-28']=it['lcpay']['2027-06-21']
for m,ix in mo.items():
  e=sum(ex[i] for i in ix);t=(0.5*avg+0.5*A['ILT'][int(m[5:])-1])*len(ix)/(52/12);add=max(0,t+e)
  iltlog.append((m,round(t),round(-e),round(add)))
  for i in ix: it['pay'][weeks[i]]=round(-add/len(ix),3);it['lcpay'][weeks[i]]=round(-add/len(ix),3)
put(it);print('ILT',iltlog)
for i,it in out.items(): json.dump(it,open(f'{O}/{i}.json','w'),ensure_ascii=False)
print(len(out),sorted(out))
