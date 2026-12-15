import json,math,glob,os
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
a=json.load(open('/tmp/stk/aud.json'));v=a['nosale_budget'];W=v['W']
ME=[i for i in range(56) if i==55 or W[i+1][:7]!=W[i][:7]]
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'}
ops=[];rep={}
for E in ['ONC','KGP','BOB']:
  old={}
  for f in glob.glob(D+f'ic-mesw-{E.lower()}-*-w50.json'):
    it=json.load(open(f))
    if it.get('scen')!='nosale': continue
    old[it['id']]=it
  y=list(v['ent'][E]['eop'])
  for it in old.values():
    for iso,usd in it['pay'].items():
      i=W.index(iso)
      for j in range(i,56): y[j]+=usd
  base_min=min(y)
  pays={}
  for i in ME:
    x=min(y[i:])-200
    lc=math.floor(x/10)*10 if x>0 else 0
    if lc>=10:
      pays[W[i]]=lc
      for j in range(i,56): y[j]-=lc
  rep[E]=({o['id'][8+len(E):-4]:round(sum(o['pay'].values())) for o in old.values()},pays,round(base_min),round(min(y)),W[y.index(min(y))])
  new_ids=set()
  for iso,lc in pays.items():
    sid=f"ic-mesw-{E.lower()}-{iso}-w50"; new_ids.add(sid)
    it={'id':sid,'week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':'USD','fx':1,'lc':lc,'pay':{iso:float(lc)},'src':'mesw','scen':'nosale','label':f"{NM[E]} → HTL month-end sweep, USD {lc:,.0f}k",'note':"Joanna 8 Dec: month-end sweeps from every entity except TUT, only what keeps the entity at or above its minimum (200k USD) in every later week. Recalculated 9 Dec after the 2026-pace purchases. Recalculate at each roll-forward.",'by':'Claude'}
    ops.append(it); json.dump(it,open(D+sid+'.json','w'))
  for sid,it in old.items():
    if sid not in new_ids:
      it=dict(it); it['pay']={}; it['lc']=0; it['label']=it['label'].split(',')[0]+' (removed 9 Dec: no cash above minimum)'
      ops.append(it); json.dump(it,open(D+sid+'.json','w'))
for E,r in rep.items(): print(E,'old',r[0],'new',r[1],'min without sweeps',r[2],'min after',r[3],r[4])
json.dump(ops,open('/tmp/stk/po5/resw_ops.json','w'));print(len(ops))
