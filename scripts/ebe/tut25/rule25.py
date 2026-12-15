import json,re,collections
d=json.load(open('/tmp/ebe/aud_cur.json'));P=json.load(open('/tmp/ebe/stk/need.json'))
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I)
EXCL=re.compile(r'import vat|DX FREIGHT|Moonshot',re.I)
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
FXG=1.31
def dash(k):
  W=d[k]['W'];o=collections.defaultdict(float)
  for lab,v in d[k]['ent']['TUT']['lines']['pos']:
    if FIN.search(lab) or EXCL.search(lab):continue
    for w,x in zip(W,v):o[w[:7]]+=-x
  return [o[m] for m in M]
out={}
for case,k in [('base','sale_budget'),('down','harvest_budget')]:
  p=P['TUT|'+case];cons=[p['dec26']]+p['cons'];fut=p['cons']+p['cons'][:3]
  Pst=p['start']+205*FXG-580*FXG
  da=dash(k)
  def run(buy):
    paid=Pst;cv=[]
    for i in range(13):
      T=sum(fut[i:i+3]);paid+=buy[i]-cons[i];cv.append(paid/(T/3))
    return cv
  new=[];paid=Pst
  for i in range(13):
    T=sum(fut[i:i+3]);c=da[i]
    floor=2.5 if i>=1 else 0           # Jan 27 on: order now arrives & is paid ~40 days later
    tgt=3.0 if i>=4 else floor
    after=paid+c-cons[i]
    if i>=1 and after< floor*T/3: c+= floor*T/3-after                 # top-up to 2.5 months
    elif i>=4 and after> tgt*T/3: c=max(0,c-(after-tgt*T/3))          # Apr+: don't buy above 3 months
    paid+=c-cons[i];new.append(c)
  out[case]={'dash':da,'new':new}
  print(case,'dash',[round(x) for x in da],round(sum(da)))
  print(case,'new ',[round(x) for x in new],round(sum(new)))
  print(case,'diff',[round(a-b) for a,b in zip(da,new)],'(+ = less spend) total',round(sum(da)-sum(new)))
  print(case,'cover now',[round(x,1) for x in run(da)])
  print(case,'cover new',[round(x,1) for x in run(new)])
json.dump(out,open('/tmp/ebe/tut25/rule25.json','w'))
