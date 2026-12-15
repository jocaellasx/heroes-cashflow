import json,re,collections
d=json.load(open('/tmp/ebe/aud_now.json'))
E=json.load(open('/tmp/ebe/ebe.json'))
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I)
EXCL=re.compile(r'import vat|DX FREIGHT|Moonshot',re.I)
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
def dash(case,e):
  W=d[case]['W'];o=collections.defaultdict(float)
  for lab,v in d[case]['ent'][e]['lines']['pos']:
    if FIN.search(lab) or EXCL.search(lab):continue
    for w,x in zip(W,v):o[w[:7]]+=-x
  return [o[m] for m in M]
FXG=1.31
P={}
# consumption landed USD k by month 2027 (budget entity) ; downside = 2026 level
for e,S0,dep,unpaid,c26,downf in [
  ('TUT',(3382+49+2184+101)*FXG,205*FXG,580*FXG,None,None),
  ('SMO',1855*FXG,252*FXG,0,None,0.773)]:
  bud=[-x for x in E[e]['cogs']]
  if e=='TUT':
    f=38803/43696  # Downside/Base TUT collections 2027: same budget margin, 2026 sales volume
  else: f=downf
  for case,k in [('base','sale_budget'),('down','harvest_budget')]:
    cons=[x*(1 if case=='base' else f) for x in bud]
    dec26=bud[11]*f; nov26=bud[10]*f  # Nov/Dec 2026 at 2026 pace
    if e=='SMO': start=S0  # Sep BS, assume Oct-Nov replenished
    else: start=S0-nov26
    end_cover=sum(cons[0:3])
    need=dec26+sum(cons)+end_cover-start-dep+unpaid
    da=dash(k,e)
    # need profile by cash month: arrivals A(m)=cons(m) from when stock falls to cover; cash 30% m-4, 70% m-2
    print(e,case,'start stock',round(start),'cover months',round(start/(sum(cons[0:3])/3),1),'need Dec26-Dec27',round(need),'dash',round(sum(da)),'gap',round(sum(da)-need))
    P[(e,case)]=dict(need=need,dash=da,cons=cons,start=start,dec26=dec26)
json.dump({f'{a}|{b}':v for (a,b),v in P.items()},open('/tmp/ebe/stk/need.json','w'))
for e in ['TUT','SMO']:
  print(e,'dash base',[round(x) for x in P[(e,'base')]['dash']]);print(e,'dash down',[round(x) for x in P[(e,'down')]['dash']])
