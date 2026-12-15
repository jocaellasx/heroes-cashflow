import json,sys
sys.path.insert(0,'/tmp/stk/fx');from sim import run,L,n
EN={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me'}
items=[]
def item(id,e,scen,hscen,label,dD,dR,W,note):
  sp=[];pay={}
  for el,cl,a in (('FXPC Drawdown','fxpc-drawdown',dD),('FXPC Repayment','fxpc-repayment',dR)):
    v={W[i]:round(x,3) for i,x in enumerate(a) if abs(x)>=0.0005}
    if v: sp.append({'el':el,'oc':0,'cl':cl,'v':v})
    for w,x in v.items(): pay[w]=round(pay.get(w,0)+x,3)
  it={'id':id,'week':'2026-12-07','kind':'adj','by':'Claude','e':e,'sec':'pos','ccy':'USD','fx':1,'scen':scen,'line':id.replace('-w50',''),'nline':'Flexport facility','label':label,'split':sp,'pay':dict(sorted(pay.items())),'note':note}
  if hscen: it['hscen']=hscen
  return it
# sale: SMO no draws from Jan 27
v='sale_budget';W=n[v]['W'];N=len(W);dr=L(v,'SMO','FXPC Drawdown')
dD=[-dr[i] if W[i]>='2027-01-04' else 0 for i in range(N)];dR=[(dr[i-12] if i>=12 and W[i-12]>='2027-01-04' else 0) for i in range(N)]
items.append(item('adj-fxpc-sale-smo-w50','SMO','sale',None,'Snuggle Me · Flexport facility lost with the Nexxus sale: no drawdowns from Jan 2027',dD,dR,W,"Joanna 9 Dec: with the Nexxus sale SMO, BOB, ONC and KGP lose the Flexport facility; last drawdown Dec 2026, what is drawn is repaid (12 weeks), POs paid direct from Jan 2027. Removes SMO model drawdowns Jan-Feb 2027 and their repayments."))
for v,h,s,t,tag,lab,nt in [('nosale_budget','hold','2027-02-22','2027-12-27','grow','Flexport facility kept all 2027 (her Live POs formula carried on)',"Joanna 9 Dec, Hold & grow: all four keep the Flexport facility. Her Live POs tab rows 164-179 carried on past 15 Feb 2027 (her formula stopped at column M): shared limit 1,500k BOB/HUS/KGP/ONC, capacity = limit - balance after repayments, drawdown = MIN(financeable due, pro-rata share of capacity), financeable = Live POs balance + F&D + billed F&D + New POs balance + F&D; repaid 12 weeks later. Redo each roll-forward."),
                     ('harvest_budget','harvest','2027-02-22','2027-03-29','harv','Flexport facility kept while still buying (to Mar 2027), lost from Apr',"Joanna 9 Dec, Hold & harvest: facility kept while ONC/KGP/BOB still buy (her Live POs formula carried to 29 Mar 2027), lost from April for all four incl. SMO; drawn amounts repaid 12 weeks later. Redo each roll-forward.")]:
  W,dD,dR,hist,nd,nr=run(v,s,t)
  for e in ['ONC','KGP','BOB','SMO']:
    items.append(item(f'adj-fxpc-{tag}-{e.lower()}-w50',e,'nosale',h,f'{EN[e]} · {lab}',dD[e],dR[e],W,nt))
for it in items:
  json.dump(it,open(f"/tmp/stk/fx/{it['id']}.json",'w'))
  print(it['id'],round(sum(it['pay'].values()),1),len(it['pay']))
