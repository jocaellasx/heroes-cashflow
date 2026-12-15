import json,os
sw=json.load(open('/tmp/ebe/sw.json'));rm=json.load(open('/tmp/ebe/rm.json'))
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me (HUS)','ILT':'Il Tutto (HAP)'}
CN={'base':'Base','up':'Upside','down':'Downside','bleed':'Amazon bleed-down'}
SC={'base':'sale','up':'sale','down':'nosale','bleed':'nosale'}
MIN={'SMO':250};FX={'ILT':0.6584}
S='/tmp/ebe/sim1/items/';new={}
for k,s in sw.items():
  e,c=k.split('|')
  for w,lc in s.items():
    assert lc>0
    fx=FX.get(e,1.0);ccy='AUD' if e=='ILT' else 'USD'
    it={'id':f'ic-mesw-{e.lower()}-{w}-{c}-w50','week':'2026-12-07','kind':'ic','from':e,'to':'HTL','e':e,'ccy':ccy,'fx':fx,'lc':lc,
        'pay':{w:round(lc*fx,3)},'src':'mesw','scen':SC[c],'hscen':c,'by':'Claude',
        'label':f'{NM[e]} → HTL month-end sweep, {ccy} {lc:,}k ({CN[c]})',
        'note':f'Joanna 10 Dec: sweeps recalculated per case after every change ("barridos y fondeos eficientes"): month-end sweep of what keeps the entity at or above {MIN.get(e,200)}k USD in every later week ({CN[c]}, buttons off); no sweep under 50k (it waits for the next month); no HTL funding needed in any case.'}
    new[it['id']]=it
ops=[]
for i,it in new.items():
  old=S+i+'.json'
  json.dump(it,open(old,'w'))
for i in rm:
  if i in new:continue
  d=json.load(open('/tmp/stk/sc/sim/items/'+i+'.json'))
  d['disabled']={'pay':d['pay'],'lc':d.get('lc'),'why':'10 Dec recalculation: no sweep this month in this case'};d['pay']={};d['lc']=0
  json.dump(d,open(S+i+'.json','w'))
print(len(new),'new/updated',len([i for i in rm if i not in new]),'neutralised',len([i for i in new if i not in rm]),'brand new')
