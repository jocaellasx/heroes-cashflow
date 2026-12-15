import csv,collections,datetime as dt,json,sys
rows=list(csv.reader(open('/tmp/up9/sl.csv',encoding='utf-8-sig')))
H=[h.strip() for h in rows[6]]; ix={h:i for i,h in enumerate(H)}
def n(s):
  s=(s or '').replace(',','').strip()
  try: return float(s)
  except: return 0.0
def d(s):
  try: return dt.datetime.strptime(s.strip(),'%d/%m/%Y')
  except: return None
MAP={'ONCO GROUP LIMITED':'ONC','KG PHYSIO LTD':'KGP','BOBA INC':'BOB','HEROES AUSTRALIA PTY LTD':'ILT','HEROES TECHNOLOGY (US) LLC':'SMO','TUTTI FRUTTI DIRECT LIMITED':'TUT'}
sk=collections.defaultdict(lambda:{'q':0,'v':0,'s':0,'last':None})
for r in rows[7:]:
  if len(r)<len(H)-1 or not r or r[0].startswith('Total'): continue
  e=MAP.get(r[ix['Subsidiary']].split(':')[-1].strip())
  if not e: continue
  s=sk[(e,r[ix['Item']])]
  s['q']+=n(r[ix['Ending Inv Qty On-hand']]); s['v']+=n(r[ix['Ending Inv On-hand Value']]); s['s']+=n(r[ix['Sales']])
  ld=d(r[ix['LAST SALES DATE']])
  if ld and (s['last'] is None or ld>s['last']): s['last']=ld
FX=1.298;MON=14;Hm=13  # Dec26-Dec27 (Nov netted)
res=collections.defaultdict(lambda:collections.defaultdict(float))
for (e,_),s in sk.items():
  res[e]['stock']+=s['v']
  if s['q']<=0 or s['s']<=0: continue
  if s['last'] and s['last']<dt.datetime(2026,5,1): res[e]['dead']+=s['v'];continue
  uc=s['v']/s['q'];mc=s['s']/MON*uc
  res[e]['cons12']+=mc*12
  res[e]['need']+=max(0,mc*(Hm+1)+3*mc-s['v']) - 0  # incl Nov consumption
  res[e]['nov']+=mc
out={e:{k:round(v*FX) for k,v in r.items()} for e,r in res.items()}
for e,r in out.items(): print(e,r)
json.dump(out,open('/tmp/stk/po5/need2.json','w'))
