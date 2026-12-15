import json,math,glob
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
a=json.load(open('/tmp/stk/aud3.json'))['sale_budget'];W=a['W'];N=len(W)
ME=[i for i in range(N) if i==N-1 or W[i+1][:7]!=W[i][:7]]
FX=0.6584
old={}
for f in glob.glob(D+'ic-mesw-ilt-*-w50.json'):
  it=json.load(open(f));old[it['id']]=it
y=list(a['ent']['ILT']['eop'])
for it in old.values():
  for iso,usd in it['pay'].items():
    i=W.index(iso)
    for j in range(i,N): y[j]+=usd
print('min without sweeps',round(min(y)),W[y.index(min(y))])
pays={}
for i in ME:
  x=(min(y[i:])-200)/FX
  lc=math.floor(x/10)*10 if x>0 else 0
  if lc>=10:
    usd=round(lc*FX,3);pays[W[i]]=(lc,usd)
    for j in range(i,N): y[j]-=usd
print('min after',round(min(y)),W[y.index(min(y))])
ops=[];new=set()
for iso,(lc,usd) in pays.items():
  sid=f'ic-mesw-ilt-{iso}-w50';new.add(sid)
  it={'id':sid,'week':'2026-12-07','kind':'ic','from':'ILT','to':'HTL','e':'ILT','ccy':'AUD','fx':FX,'lc':lc,'pay':{iso:usd},'src':'mesw','label':f'Il Tutto (HAP) → HTL month-end sweep, AUD {lc:,.0f}k','note':"Joanna 8 Dec: month-end sweeps from every entity except TUT, only what keeps the entity at or above its minimum (200k USD) in every later week. Recalculated 9 Dec after ILT overheads/marketing to budget and PO rephasing. Recalculate at each roll-forward.",'by':'Claude'}
  ops.append(it)
for sid,it in old.items():
  if sid not in new:
    it=dict(it);it['pay']={};it['lc']=0;it['label']=it['label'].split(',')[0]+' (removed 9 Dec: no cash above minimum)';ops.append(it)
for it in ops: json.dump(it,open(D+it['id']+'.json','w'))
json.dump(ops,open('/tmp/stk/ilt9/sw_ops.json','w'))
print({k:(v[0],round(v[1])) for k,v in pays.items()},'total usd',round(sum(v[1] for v in pays.values())))
print('old',{k[12:22]:round(sum(v['pay'].values())) for k,v in sorted(old.items())},round(sum(sum(v['pay'].values()) for v in old.values())))
