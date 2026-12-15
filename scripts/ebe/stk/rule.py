import json
P=json.load(open('/tmp/ebe/stk/need.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
FXG=1.31
out={}
for key,p in P.items():
  e,case=key.split('|')
  cons=[p['dec26']]+p['cons']            # Dec26..Dec27
  fut=p['cons']+p['cons'][:3]           # Jan27..Mar28 proxy
  dep={'TUT':205*FXG,'SMO':252*FXG}[e];unpaid={'TUT':580*FXG,'SMO':0}[e]
  Pst=p['start']+dep-unpaid
  da=p['dash'];new=[];paid=Pst;cov=[]
  for i,m in enumerate(M):
    T=sum(fut[i:i+3]) if i<len(fut) else 0  # next 3 months after month m
    if i<=3: c=da[i]                         # Dec26-Mar27 placed POs kept
    else: c=max(0,cons[i]+T-paid)
    paid=paid+c-cons[i];new.append(c);cov.append(round(paid/(T/3),1) if T else 0)
  out[key]={'new':new,'dash':da}
  print(key,'tot new',round(sum(new)),'dash',round(sum(da)),'diff',round(sum(da)-sum(new)))
  print('   new ',[round(x) for x in new]);print('   dash',[round(x) for x in da]);print('   cover',cov)
json.dump(out,open('/tmp/ebe/stk/rule.json','w'))
