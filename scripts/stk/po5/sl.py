import csv,collections,datetime as dt
rows=list(csv.reader(open('/tmp/up9/sl.csv',encoding='utf-8-sig')))
H=[h.strip() for h in rows[6]]; ix={h:i for i,h in enumerate(H)}
def n(s):
  s=(s or '').replace(',','').strip()
  try: return float(s)
  except: return 0.0
def d(s):
  try: return dt.datetime.strptime(s.strip(),'%d/%m/%Y')
  except: return None
sk=collections.defaultdict(lambda:{'q':0,'v':0,'s':0,'last':None,'locs':set(),'desc':'','cls':''})
tot=collections.defaultdict(float)
for r in rows[7:]:
  if len(r)<len(H)-1 or not r or r[0].startswith('Total'): continue
  sub=r[ix['Subsidiary']].split(':')[-1]
  e={'ONCO GROUP LIMITED':'ONC','KG PHYSIO LTD':'KGP','BOBA INC':'BOB'}.get(sub)
  tot[sub]+=n(r[ix['Ending Inv On-hand Value']])
  if not e: continue
  k=(e,r[ix['Item']]); s=sk[k]
  s['q']+=n(r[ix['Ending Inv Qty On-hand']]); s['v']+=n(r[ix['Ending Inv On-hand Value']]); s['s']+=n(r[ix['Sales']])
  ld=d(r[ix['LAST SALES DATE']])
  if ld and (s['last'] is None or ld>s['last']): s['last']=ld
  s['desc']=r[ix['Description']]; s['cls']=r[ix['Class']]
  if n(r[ix['Ending Inv Qty On-hand']])>0: s['locs'].add(r[0].strip())
print({k:round(v/1000) for k,v in tot.items()})
MON=14
cat=collections.defaultdict(float); cnt=collections.defaultdict(int)
def bucket(s):
  if s['q']<=0: return None
  if s['s']<=0 or (s['last'] and s['last']<dt.datetime(2026,5,1)): return '4 dead (no sales since May-26)'
  c=s['q']/(s['s']/MON)
  return '1 <=6m' if c<=6 else ('2 6-12m' if c<=12 else '3 >12m')
for k,s in sk.items():
  b=bucket(s)
  if not b: continue
  cat[(k[0],b)]+=s['v']; cnt[(k[0],b)]+=1; cat[(k[0],'TOT')]+=s['v']
  s['b']=b
for k in sorted(cat): print(k,round(cat[k]/1000),cnt.get(k,''))
# monthly sales at cost proxy
for e in ['ONC','KGP','BOB']:
  sold=sum(s['s']*(s['v']/s['q'] if s['q']>0 else 0) for (ee,_),s in sk.items() if ee==e)
  print(e,'approx COGS/month of SKUs with stock (cost at ending avg)',round(sold/MON/1000))
import json
top=sorted([(k,s) for k,s in sk.items() if s.get('b','').startswith(('3','4'))],key=lambda x:-x[1]['v'])[:15]
for k,s in top: print(k,s['desc'][:40],s['cls'],round(s['v']/1000),'q',int(s['q']),'sold14m',int(s['s']),s['last'].date() if s['last'] else None)
print('--- bleed')
FX=1.30
for vel in (1.0,0.8,0.6):
  out={}
  for e in ['ONC','KGP','BOB']:
    sell=rest=0
    for (ee,_),s in sk.items():
      if ee!=e or s['q']<=0: continue
      mc=(s['s']/MON)*(s['v']/s['q'])
      x=min(s['v'],9*vel*mc); sell+=x; rest+=s['v']-x
    out[e]=(round(sell*FX/1000),round(rest*FX/1000))
  print('vel',vel,out,'tot sell',sum(v[0] for v in out.values()),'left',sum(v[1] for v in out.values()))
