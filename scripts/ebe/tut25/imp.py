import json
d=json.load(open('/tmp/ebe/aud_cur.json'));R=json.load(open('/tmp/ebe/tut25/rule25.json'))
M=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
for k,case in [('sale_budget','base'),('upside_budget','base'),('harvest_budget','down'),('bleed_budget','base')]:
  W=d[k]['W'];e=d[k]['eop']
  g=e['Group'] if isinstance(e,dict) else e
  r=R[case];dm={M[i]:r['dash'][i]-r['new'][i] for i in range(13)}
  first={}
  for i,w in enumerate(W): first.setdefault(w[:7],i)
  cum=0;new=[]
  for i,w in enumerate(W):
    if first.get(w[:7])==i: cum+=dm.get(w[:7],0)
    new.append(g[i]+cum)
  imin=min(range(len(W)),key=lambda i:g[i]);jmin=min(range(len(W)),key=lambda i:new[i])
  print(k,'low now',round(g[imin]),W[imin],'-> new',round(new[jmin]),W[jmin],'| Dec27',round(g[-1]),'->',round(new[-1]))
