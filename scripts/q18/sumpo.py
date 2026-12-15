import json,sys,collections
d=json.load(open(sys.argv[1]))['data']
r=collections.defaultdict(lambda:[0,0])
for x in d:
  if x['qb'] and x['qb']>=x['q']*0.5: continue
  usd=x['amt']*x['rate']*(1-(x['qb'] or 0)/x['q'] if x['q'] else 1)
  # rate = to entity ccy; ONC/KGP entity ccy? 
  k=(x['sub'], 'over' if (x['due'] or '9')<'2026-12-14' else ('win' if (x['due'] or '9')<'2027-03-08' else 'later'))
  r[k][0]+=usd; r[k][1]+=1
for k,v in sorted(r.items()): print(k,round(v[0]/1000),v[1])
