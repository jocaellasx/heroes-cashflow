import csv,collections,datetime as dt
exec(open('/tmp/stk/po5/sl.py').read().split("print({k:round")[0])
MON=14;FX=1.34;H=14  # Nov26-Dec27
res=collections.defaultdict(lambda:collections.defaultdict(float))
for (e,_),s in sk.items():
  if s['s']<=0: continue
  uc=(s['v']/s['q']) if s['q']>0 else None
  if uc is None: continue
  mc=s['s']/MON*uc   # monthly consumption at cost
  need=max(0,mc*H + 3*mc - s['v'])  # keep 3 months cover at end
  res[e]['cons']+=mc*12; res[e]['need']+=need; res[e]['stock']+=s['v']
  res[e]['sell14_nobuy']+=min(s['v'],mc*H)
for e in ['ONC','KGP','BOB']:
  r=res[e];print(e,{k:round(v*FX) for k,v in r.items()})
# SKUs sold in 14m but zero stock at Oct (not captured)
z=collections.Counter();zs=collections.Counter()
for (e,_),s in sk.items():
  if s['q']<=0 and s['s']>0: z[e]+=1; zs[e]+=s['s']
print('sold but no stock at Oct (count, units)',dict(z),dict(zs))
