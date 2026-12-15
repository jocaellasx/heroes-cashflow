import json,collections
P=json.load(open('/tmp/ebe/stk/need.json'))
d=json.load(open('/tmp/ebe/aud_now.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
res={}
for e,lines in [('TUT',['Live PO Balance']),('SMO',['New POs - Balance','New POs - Freight & Duty'])]:
  p=P[f'{e}|down'];cons=p['cons'];da=p['dash']
  gap=sum(da)-p['need']
  ai=list(range(4,13)) # Apr..Dec index in M
  prof=[cons[(M[i] and int(M[i][5:])-1+3)%12] for i in ai]
  tot_old=sum(da[i] for i in ai);tot_new=tot_old-gap
  new=[tot_new*x/sum(prof) for x in prof]
  red=[da[i]-n for i,n in zip(ai,new)]
  # available on the lines
  W=d['harvest_budget']['W'];av=collections.defaultdict(float)
  for lab,v in d['harvest_budget']['ent'][e]['lines']['pos']:
    if lab in lines:
      for w,x in zip(W,v):av[w[:7]]+=-x
  print(e,'gap',round(gap),'red by month',[round(x) for x in red],'avail',[round(av[M[i]]) for i in ai])
  # stock path check (arrival = cash shifted +2 months)
  res[e]={M[i]:r for i,r in zip(ai,red)}
json.dump(res,open('/tmp/ebe/stk/red.json','w'))
