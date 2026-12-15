import json,collections
d=json.load(open('/tmp/ebe/aud_now.json'));E=json.load(open('/tmp/ebe/ebe.json'))
bud=[-x for x in E['SMO']['mkt']]
M=[f'2027-{m:02d}' for m in range(1,13)]
items=[]
for case,k,f,hs in [('nodown','sale_budget',1.0,'nodown'),('down','harvest_budget',0.773,'down')]:
  W=d[k]['W'];L=d[k]['ent']['SMO']['lines']['mkt']
  paid={m:sum(-x for lab,v in L for w,x in zip(W,v) if w[:7]==m) for m in M}
  gap={m:bud[i]*f-paid[m] for i,m in enumerate(M)}
  pneg={m:sum(-x for lab,v in L for w,x in zip(W,v) if w[:7]==m and x<0) for m in M}
  print(case,'paid',round(sum(paid.values())),'target',round(sum(bud)*f),'gap',round(sum(gap.values())),{m:round(g) for m,g in gap.items()})
  print('  lines',[(lab,round(sum(v[i] for i,w in enumerate(W) if w>='2027'))) for lab,v in L])
  # split pro-rata on negative weekly values within month
  occ=collections.Counter();split=[]
  for lab,v in L:
    oc=occ[lab];occ[lab]+=1
    vv={}
    for i,w in enumerate(W):
      m=w[:7]
      if m in gap and v[i]<0 and pneg[m]>0:
        vv[w]=round(-gap[m]*(-v[i])/pneg[m],3)
    if vv: split.append({'lab':lab,'oc':oc,'v':vv})
  items.append((case,hs,split,gap,paid))
json.dump(items,open('/tmp/ebe/stk/mkt_split.json','w'))
