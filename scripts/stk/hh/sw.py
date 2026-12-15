import json,math
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
v=json.load(open('/tmp/stk/aud3.json'))['harvest_budget'];W=v['W']
ME=[i for i in range(56) if i==55 or W[i+1][:7]!=W[i][:7]]
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'};ops=[]
for E in NM:
  y=list(v['ent'][E]['eop']);pays={}
  for i in ME:
    x=min(y[i:])-200;lc=math.floor(x/10)*10 if x>0 else 0
    if lc>=10:
      pays[W[i]]=lc
      for j in range(i,56): y[j]-=lc
  for iso,lc in pays.items():
    sid=f"ic-mesw-{E.lower()}-{iso}-hh-w50"
    it={'id':sid,'week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':'USD','fx':1,'lc':lc,'pay':{iso:float(lc)},'src':'mesw','scen':'nosale','hscen':'harvest','label':f"{NM[E]} → HTL month-end sweep, USD {lc:,.0f}k",'note':"Hold & harvest view only. Joanna 8 Dec: month-end sweeps from every entity except TUT, only what keeps the entity at or above its minimum (200k USD) in every later week. Recalculate at each roll-forward.",'by':'Claude'}
    ops.append(it);json.dump(it,open(D+sid+'.json','w'))
  print(E,pays,sum(pays.values()),'min after',round(min(y)))
json.dump(ops,open('/tmp/stk/hh/sweeps.json','w'));print(len(ops))
