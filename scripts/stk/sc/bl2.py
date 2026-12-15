import json,math
a=json.load(open('/tmp/stk/sc/pb.json'))['bleed_budget'];W=a['W'];D='/tmp/stk/sc/sim/items'
ops=json.load(open('/tmp/stk/sc/opsC.json'))
NM={'ONC':'Onco','BOB':'Boba','KGP':'KG Physio'}
def mends(fr):
  return [w for i,w in enumerate(W) if w>=fr and (i+1==len(W) or W[i+1][5:7]!=w[5:7])]
for E in ('ONC','BOB','KGP'):
  e=list(a['ent'][E]['eop']);out={}
  for w in mends('2026-12-28'):
    i=W.index(w);amt=math.floor((min(e[i:])-200)/10)*10
    if amt>0:
      out[w]=amt
      for t in range(i,len(e)):e[t]-=amt
  print(E,sum(out.values()),round(min(e)),out)
  for w,amt in out.items():
    it={'id':f'ic-mesw-{E.lower()}-{w}-bl-w50','week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':'USD','fx':1,'lc':amt,'pay':{w:amt},'src':'mesw','scen':'nosale','hscen':'bleed','by':'Claude',
        'label':f"{NM[E]} → HTL month-end sweep, USD {amt:,.0f}k (Amazon bleed-down)",'note':"10 Dec (Amazon bleed-down view): month-end sweep of what keeps the entity at 200k in every later week. Recalculate at each roll-forward."}
    json.dump(it,open(f"{D}/{it['id']}.json",'w'),ensure_ascii=False);ops.append({'op':'set','path':'items/'+it['id'],'data':it,'_id':it['id']})
json.dump(ops,open('/tmp/stk/sc/opsC.json','w'),ensure_ascii=False);print(len(ops))
