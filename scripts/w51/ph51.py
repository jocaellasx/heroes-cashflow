import json,re,collections,datetime,math
m=json.load(open('/tmp/w51/w51_sale_c.json'));S={x['name']:x for x in m['sheets']}
def cl(k): return re.match(r'([A-Z]+)(\d+)',k).groups()
def grid(sh):
  g=collections.defaultdict(dict)
  for k,v in S[sh]['cells'].items():
    a,b=cl(k);g[int(b)][a]=v
  return g
T=grid('TUT');TT=grid('TUT Targets');O=grid('Open AR')
W=S['TUT']['weekCols'];N=len(W)
ex=lambda n:datetime.date(1899,12,30)+datetime.timedelta(days=int(n))
w0=datetime.date(2026,12,14);weeks=[w0+datetime.timedelta(7*i) for i in range(N)]
def widx(d):
  i=(d-w0).days//7
  return i
val=lambda d,a:(d.get(a) or {}).get('v')
# DD block
def cn(a):
  n=0
  for ch in a: n=n*26+ord(ch)-64
  return n
def nm(n):
  s=''
  while n: n,r=divmod(n-1,26);s=chr(65+r)+s
  return s
DD={}
for r in range(5,42):
  k=val(TT[r],'DD')
  if k: DD[k]=[(val(TT[r],nm(cn('DE')+i)) or 0)/1000 for i in range(N)]
# terms from NetSuite (days) and rule
TERMS={'ARGOS001':('D',90),'BOOTS001':('EOMN',0),'DUNEL001':('D',60),'COSTC001':('D',90),'SHOPD001':('D',60),'NEXTP001':('D',40),
 'JOHNL002':('D',30),'ASDAS002':('D',60),'SMYTH001':('D',30),'WAYFA002':('D',7),'TESCO001':('D',4),'ROBER002':('D',35),'HALFO001':('D',60),
 'Export':('D',30),'Ireland':('D',30),'Key Indie':('D',30)}
def term(name):
  for k,v in TERMS.items():
    if str(name).startswith(k): return v
  return ('D',30)
HOL={datetime.date(2026,12,25),datetime.date(2026,12,28),datetime.date(2027,1,1),datetime.date(2027,4,2),datetime.date(2027,4,5),datetime.date(2027,5,3),datetime.date(2027,5,31)}
def paywk(inv_week,rule):
  d=weeks[0]+datetime.timedelta(7*inv_week+2) # Wednesday
  if rule[0]=='EOMN':
    y,mo=d.year,d.month+1
    if mo>12: y,mo=y+1,1
    nx=datetime.date(y+(mo==12),(mo%12)+1,1)
    due=nx-datetime.timedelta(1)
  else: due=d+datetime.timedelta(rule[1])
  while due.weekday()>=5 or due in HOL: due+=datetime.timedelta(1)
  return widx(due)
def smooth(v):
  # lumpy series (zeros between lumps): spread each lump forward until next lump
  nz=[i for i,x in enumerate(v) if abs(x)>1e-9]
  if len(nz)>=len(v)*0.6: return v
  out=[0]*len(v)
  for j,i in enumerate(nz):
    e=nz[j+1] if j+1<len(nz) else min(len(v),i+4)
    for k in range(i,e): out[k]+=v[i]/(e-i)
  return out
def factor(r):
  f=(T[r].get(W[-1]) or {}).get('f') or ''
  x=1.0
  if '*1.2' in f: x*=1.2
  if '90%' in f: x*=0.9
  return x
def fac_f(f):
  x=1.0
  if '*1.2' in f: x*=1.2
  if '90%' in f: x*=0.9
  return x
rows=[24,25,26,27]+list(range(30,43))+[47,58]
res={}
for r in rows:
  lab=val(T[r],'C');cur=[val(T[r],k) or 0 for k in W]
  fs=[(T[r].get(k) or {}).get('f') or '' for k in W]
  hasAR=any('Open AR' in f for f in fs)
  key=lab if lab in DD else None
  if r==37: key='Halfords'
  ar=[0]*N
  if hasAR:
    for x in O.values():
      if val(x,'J')=='TUT' and val(x,'B')==lab and isinstance(val(x,'G'),(int,float)):
        i=widx(ex(val(x,'G'))+datetime.timedelta(2))
        if 0<=i<N: ar[i]+=(val(x,'I') or 0)/1000
  tg=[0]*N
  if key and any('Targets' in f for f in fs):
    tfs=[f for f in fs if 'Targets' in f];f0=fac_f(tfs[0])
    fw=[fac_f(f) if 'Targets' in f else f0 for f in fs]
    s=smooth([x*y for x,y in zip(DD[key],fw)]);rule=term(lab)
    for i in range(N):
      p=paywk(i,rule)
      if 0<=p<N: tg[p]+=s[i]
  new=[a+b for a,b in zip(ar,tg)]
  res[r]=dict(lab=lab,cur=cur,new=new,ar=ar,tg=tg,rule=term(lab))
json.dump(res,open('/tmp/w51/tutph_res.json','w'))
tc=[sum(res[r]['cur'][i] for r in rows) for i in range(N)];tn=[sum(res[r]['new'][i] for r in rows) for i in range(N)]
print('wk ',[w.strftime('%d%b') for w in weeks[:14]])
print('cur',[round(x) for x in tc[:14]],round(sum(tc[:13])),round(sum(tc)))
print('new',[round(x) for x in tn[:14]],round(sum(tn[:13])),round(sum(tn)))
for r in rows:
  c,n=res[r]['cur'],res[r]['new']
  if abs(sum(c)-sum(n))>5 or abs(sum(c[:13])-sum(n[:13]))>5: print(r,str(res[r]['lab'])[:22],res[r]['rule'],'13w cur',round(sum(c[:13])),'new',round(sum(n[:13])),'| 29w',round(sum(c)),round(sum(n)))
