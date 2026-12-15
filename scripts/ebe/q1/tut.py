import json,re,collections
d=json.load(open('/tmp/ebe/tut25/after.json'));P=json.load(open('/tmp/ebe/stk/need.json'))
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I);EXCL=re.compile(r'import vat|DX FREIGHT|Moonshot',re.I)
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)];FXG=1.31
def dash(k):
  W=d[k]['W'];o=collections.defaultdict(float)
  for lab,v in d[k]['ent']['TUT']['lines']['pos']:
    if FIN.search(lab) or EXCL.search(lab):continue
    for w,x in zip(W,v):o[w[:7]]+=-(x or 0)
  return [o[m] for m in M]
B=dash('sale_budget');D=dash('harvest_budget')
p=P['TUT|down'];cons=[p['dec26']]+p['cons'];fut=p['cons']+p['cons'][:3];paid=p['start']+205*FXG-580*FXG
new=[];cov=[]
for i in range(13):
  T=sum(fut[i:i+3]);c=B[i] if i<=3 else max(0,cons[i]+T-paid)
  paid+=c-cons[i];new.append(c);cov.append(round(paid/(T/3),2))
print('base ',[round(x) for x in B]);print('down ',[round(x) for x in D]);print('new  ',[round(x) for x in new]);print('cover',cov)
print('delta (new-down, + = more spend)',[round(a-b) for a,b in zip(new,D)],'total',round(sum(new)-sum(D)))
json.dump({'new':new,'down':D,'base':B},open('/tmp/ebe/q1/tut_rule.json','w'))
