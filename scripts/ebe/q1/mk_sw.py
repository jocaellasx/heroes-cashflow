import json,os
sw=json.load(open('/tmp/ebe/q1/sw.json'));rm=json.load(open('/tmp/ebe/q1/rm_down.json'))
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me (HUS)','ILT':'Il Tutto (HAP)'}
MIN={'SMO':250};FX={'ILT':0.6584}
S='/tmp/stk/sc/sim3/items/';L='/tmp/stk/sc/sim/items/';new={}
for k,s in sw.items():
  e,c=k.split('|')
  for w,lc in s.items():
    fx=FX.get(e,1.0);ccy='AUD' if e=='ILT' else 'USD'
    if lc>0:
      it={'id':f'ic-mesw-{e.lower()}-{w}-{c}-w50','week':'2026-12-07','kind':'ic','from':e,'to':'HTL','e':e,'ccy':ccy,'fx':fx,'lc':lc,
        'pay':{w:round(lc*fx,3)},'src':'mesw','scen':'nosale','hscen':'down','by':'Claude',
        'label':f'{NM[e]} → HTL month-end sweep, {ccy} {lc:,}k (Downside)',
        'note':f'Joanna 10 Dec: sweeps recalculated per case after every change: month-end sweep of what keeps the entity at or above {MIN.get(e,200)}k USD in every later week (Downside, buttons off); no sweep under 50k.'}
    else:
      a=-lc
      it={'id':f'ic-fund-{e.lower()}-{w}-down-w50','week':'2026-12-07','kind':'ic','from':'HTL','to':e,'e':'HTL','ccy':ccy,'fx':fx,'lc':a,
        'pay':{w:round(a*fx,3)},'src':'fund','scen':'nosale','hscen':'down','by':'Claude',
        'label':f'HTL → {NM[e]}: cash to keep {MIN.get(e,200)}k (Downside), {ccy} {a:,}k',
        'note':"Joanna 10 Dec: Downside Q1 purchases as in the Base , so Il Tutto would fall below its minimum; HTL funds the shortfall the week before (no sweep from this entity before then)."}
    new[it['id']]=it
for i,it in new.items(): json.dump(it,open(S+i+'.json','w'))
neut=[]
for i in rm:
  if i in new: continue
  d=json.load(open(L+i+'.json'))
  d['disabled']={'pay':d['pay'],'lc':d.get('lc'),'why':'10 Dec recalculation (Downside Q1 as Base, Flexport stop): no sweep this month'};d['pay']={};d['lc']=0
  json.dump(d,open(S+i+'.json','w'));neut.append(i)
json.dump({'new':new,'neut':neut},open('/tmp/ebe/q1/sw_items.json','w'))
print(len(new),'items',len([i for i in new if i not in rm]),'brand new',len(neut),'neutralised')
