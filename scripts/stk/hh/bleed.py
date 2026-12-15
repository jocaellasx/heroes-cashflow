import csv,collections,datetime as dt,json
rows=list(csv.reader(open('/tmp/up9/sl.csv',encoding='utf-8-sig')))
H=[h.strip() for h in rows[6]]; ix={h:i for i,h in enumerate(H)}
def n(s):
  try: return float((s or '').replace(',','').strip())
  except: return 0.0
def d(s):
  try: return dt.datetime.strptime(s.strip(),'%d/%m/%Y')
  except: return None
EM={'ONCO GROUP LIMITED':'ONC','KG PHYSIO LTD':'KGP','BOBA INC':'BOB'}
sk=collections.defaultdict(lambda:{'q':0,'v':0,'s':0,'last':None})
for r in rows[7:]:
  if len(r)<len(H)-1: continue
  e=EM.get(r[ix['Subsidiary']].split(':')[-1])
  if not e or r[ix['Class']] in ('TUT','SMO','ILT'): continue
  s=sk[(e,r[ix['Item']])]
  s['q']+=n(r[ix['Ending Inv Qty On-hand']]); s['v']+=n(r[ix['Ending Inv On-hand Value']]); s['s']+=n(r[ix['Sales']])
  ld=d(r[ix['LAST SALES DATE']])
  if ld and (s['last'] is None or ld>s['last']): s['last']=ld
MON=14; VEL=0.8; FX=1.30; LIQ=0.25
months=['2027-%02d'%m for m in range(4,13)]
out={}
for E in ['ONC','KGP','BOB']:
  base=0; sold=collections.defaultdict(float); liq=0; stock=0; left=0; buckets=collections.defaultdict(float)
  for (e,_),s in sk.items():
    if e!=E or s['q']<=0 or s['v']<=0: continue
    stock+=s['v']
    mc=(s['s']/MON)*(s['v']/s['q']) if s['s']>0 else 0
    base+=mc
    dead= s['s']<=0 or (s['last'] and s['last']<dt.datetime(2026,5,1))
    cov= s['q']/(s['s']/MON) if s['s']>0 else 999
    b='dead' if dead else ('fast' if cov<=6 else ('mid' if cov<=12 else 'slow'))
    buckets[b]+=s['v']
    if dead: left+=s['v']; continue
    rem=s['v']
    for m in months:
      if b=='slow' and m>='2027-07':
        liq+=rem*LIQ; rem=0; break
      x=min(rem,VEL*mc); sold[m]+=x; rem-=x
    left+=rem
  f={m:sold[m]/base for m in months}
  out[E]={'f':f,'liq_usd':liq*FX/1000,'stock_usd':stock*FX/1000,'sold_usd':sum(sold.values())*FX/1000,'left_usd':left*FX/1000,'buckets':{k:round(v*FX/1000) for k,v in buckets.items()}}
  print(E,{m:round(v,2) for m,v in f.items()},'liq',round(out[E]['liq_usd']),'stock',round(out[E]['stock_usd']),'sold@cost',round(out[E]['sold_usd']),'left',round(out[E]['left_usd']),out[E]['buckets'])
json.dump(out,open('/tmp/stk/hh/bleed.json','w'))
