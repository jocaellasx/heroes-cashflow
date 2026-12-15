exec(open('/tmp/stk/po5/sl.py').read().split("print({k:round")[0])
import collections
SUB={'2':'KGP','3':'ONC','11':'BOB'}
po=collections.defaultdict(float)
for l in open('/tmp/amz20/po.txt'):
  s,k,q=l.split(); po[(SUB[s],k)]+=float(q)
MON=14
import json as _j;PACE=_j.load(open('/tmp/t20/pace.json'))['r']
months=['Nov26','Dec26','Jan27','Feb27','Mar27','Apr27','May27','Jun27','Jul27','Aug27','Sep27','Oct27','Nov27','Dec27']
for E in ['ONC','KGP','BOB']:
  keys=set(k for (e,k) in sk if e==E)|set(k for (e,k) in po if e==E)
  rows=[]
  for k in keys:
    d=sk.get((E,k),{'q':0,'v':0,'s':0})
    q=max(d['q'],0); uc=(d['v']/d['q']) if d['q']>0 else None
    rows.append([k,q,po.get((E,k),0),d['s']/MON,uc])
  # unit cost fallback: median
  ucs=sorted(r[4] for r in rows if r[4]); med=ucs[len(ucs)//2]
  for r in rows: r[4]=r[4] or med
  rows.sort(key=lambda r:-r[3]*r[4])
  top=set(r[0] for r in rows[:20])
  dem=sum(r[3]*r[4] for r in rows); demtop=sum(r[3]*r[4] for r in rows[:20])
  stv=sum(r[1]*r[4] for r in rows); pov=sum(r[2]*r[4] for r in rows)
  # simulate tail: stock + PO (PO available from Jan27, idx2)
  inv={r[0]:r[1] for r in rows}
  out=[]
  for i,m in enumerate(months):
    if i==2:
      for r in rows: inv[r[0]]+=r[2]
    served=0
    for r in rows:
      if r[0] in top: served+=r[3]*PACE[E][i]*r[4]; continue
      x=min(inv[r[0]],r[3]*PACE[E][i]); inv[r[0]]-=x; served+=x*r[4]
    out.append(served/(dem*PACE[E][i])*100)
  tailcov=(sum(r[1]*r[4]+r[2]*r[4] for r in rows[20:]))/max(dem-demtop,1e-9)
  print(E,'monthly demand at cost GBPk %.0f, top20 share %.0f%%, stock31Oct %.0f, openPO %.0f, tail stock+PO months %.1f'%(dem/1e3,demtop/dem*100,stv/1e3,pov/1e3,tailcov))
  print('  % demand served (top20 always restocked):',' '.join('%s %.0f'%(m,v) for m,v in zip(months,out)))
