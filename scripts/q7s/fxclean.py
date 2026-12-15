import json,collections,datetime as dt
D=json.load(open('/tmp/q7/a_0.json'))
I='/tmp/q7/sim/items/'
def mk(e,fam,blk,scen,hscen):
  W=blk['W'];sp=[];pay=collections.Counter();dv={};rv={}
  for l,v in blk['ent'][e]['lines']['pos']:
    if l!='FXPC Drawdown': continue
    for j,w in enumerate(W):
      if w>='2027-01-04' and abs(v[j])>0.0005:
        dv[w]=round(dv.get(w,0)-v[j],3); pay[w]-=v[j]
        r=(dt.date.fromisoformat(w)+dt.timedelta(weeks=12)).isoformat()
        if r<=W[-1]: rv[r]=round(rv.get(r,0)+v[j],3); pay[r]+=v[j]
  if dv: sp.append({'el':'FXPC Drawdown','oc':0,'cl':'fxpc-drawdown','v':dv})
  if rv: sp.append({'el':'FXPC Repayment','oc':0,'cl':'fxpc-repayment','v':rv})
  it={'week':'2026-12-14','kind':'adj','e':e,'ccy':'USD','fx':1,'scen':scen,'id':f'adj-fxclean-{e.lower()}-{fam}-w51','by':'Claude','sec':'pos','line':'fxpc-clean','nline':'Flexport stock financing withdrawn','label':f'{e} · no Flexport stock-financing drawdowns from 4 Jan 2027 (residual after earlier items), repayments 12 weeks later removed with them','split':sp,'pay':{w:round(x,3) for w,x in sorted(pay.items()) if abs(x)>=0.0005},'note':"15 Dec (Joanna: 'flexport me ha quitado la financiación de stock'): sets any remaining FXPC drawdown from 4 Jan 2027 to zero (net of earlier items) and removes its repayment 12 weeks later. Drawdowns made before stay and are repaid as scheduled."}
  if hscen: it['hscen']=hscen
  json.dump(it,open(I+it['id']+'.json','w')); print(it['id'],round(sum(dv.values())),round(sum(rv.values())))
for e in ['ONC','KGP','BOB','SMO']: mk(e,'down',D['harvest_budget'],'nosale','down')
mk('SMO','sale',D['sale_budget'],'sale',None)
