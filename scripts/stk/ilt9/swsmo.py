import json,math,glob
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
a=json.load(open('/tmp/stk/aud3.json'))['sale_budget'];W=a['W'];N=len(W)
ME=[i for i in range(N) if i==N-1 or W[i+1][:7]!=W[i][:7]]
old={}
for f in glob.glob(D+'ic-mesw-smo-*-w50.json'):
  it=json.load(open(f))
  if it.get('scen') in (None,'both'): old[it['id']]=it
y=list(a['ent']['SMO']['eop'])
for it in old.values():
  for iso,usd in it['pay'].items():
    i=W.index(iso)
    for j in range(i,N): y[j]+=usd
print('min without sweeps',round(min(y)),W[y.index(min(y))])
pays={}
for i in ME:
  x=min(y[i:])-250
  lc=math.floor(x/10)*10 if x>0 else 0
  if lc>=10:
    pays[W[i]]=lc
    for j in range(i,N): y[j]-=lc
print('min after',round(min(y)),W[y.index(min(y))])
ops=[];new=set()
tmpl=next(iter(old.values()))
for iso,lc in pays.items():
  sid=f'ic-mesw-smo-{iso}-w50';new.add(sid)
  it=dict(tmpl);it.update({'id':sid,'lc':lc,'pay':{iso:float(lc)},'label':f'Snuggle Me (HUS) → HTL month-end sweep, USD {lc:,.0f}k','note':"Joanna 8 Dec: month-end sweeps from every entity except TUT, only what keeps the entity at or above its minimum (250k USD for SMO) in every later week. Recalculated 9 Dec after fixing the double-counted reversal of her model's SMO sweeps (Jun–Dec 2027). Recalculate at each roll-forward."})
  ops.append(it)
for sid,it in old.items():
  if sid not in new:
    it=dict(it);it['pay']={};it['lc']=0;it['label']=it['label'].split(',')[0]+' (removed 9 Dec: no cash above minimum)';ops.append(it)
for it in ops: json.dump(it,open(D+it['id']+'.json','w'))
json.dump(ops,open('/tmp/stk/ilt9/swsmo_ops.json','w'))
print('new',pays,sum(pays.values()))
print('old',{k[12:22]:sum(v['pay'].values()) for k,v in sorted(old.items())},sum(sum(v['pay'].values()) for v in old.values()))
print(json.dumps(tmpl)[:400])
