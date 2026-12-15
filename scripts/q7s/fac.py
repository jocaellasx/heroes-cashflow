import json,datetime as dt,collections
I='/tmp/q7/sim/items/'
B0=json.load(open('/tmp/q7/b_0.json'));B1=json.load(open('/tmp/q7/b_1.json'))
FD=('Live POs - Freight & Duty','Closed POs - Freight & Duty','New POs - Freight & Duty')
CAP=1500.0;START='2027-01-04';FEE=1.03
CLOSE={'sale_budget':'2027-02-01','upside_budget':'2027-01-04'}
def add(w,n):return (dt.date.fromisoformat(w)+dt.timedelta(weeks=n)).isoformat()
def rows(blk,e,name):
  return [v for l,v in blk['ent'][e]['lines']['pos'] if l==name]
def fd(blk,e):
  W=blk['W'];o={}
  for l,v in blk['ent'][e]['lines']['pos']:
    if l in FD:
      for j,w in enumerate(W): o[w]=o.get(w,0)-v[j]
  return o
def exrep(blk,e,stop=None):  # existing repayments (positive) per week from START
  W=blk['W'];o={}
  for v in rows(blk,e,'FXPC Repayment'):
    for j,w in enumerate(W):
      if w>=START and v[j]<-0.0005 and (stop is None or w<stop): o[w]=o.get(w,0)-v[j]
  return o
def sim(blk,ents,pre=None,until=None,kgpstop=None):
  """pre: dict week->outstanding already used by others (new draws). returns draws per e, outstanding new series"""
  W=blk['W'];ex={e:exrep(blk,e,kgpstop if e=='KGP' else None) for e in ents}
  exout={w:sum(x for e in ents for ww,x in ex[e].items() if ww>w) for w in W}  # existing outstanding after week w repayments
  draws={e:{} for e in ents};newrep=collections.Counter()
  for w in W:
    if w<START or (until and w>=until): continue
    used=exout[w]+(pre.get(w,0) if pre else 0)+sum(d for e in ents for ww,d in draws[e].items() if ww<=w<add(ww,12))
    room=max(0.0,CAP-used)
    for e in ents:
      need=max(0.0,fd(blk,e).get(w,0))
      x=min(need,room)
      if x>0.0005: draws[e][w]=round(x,3); room-=x
  return draws,exout
def outstanding(draws,W):
  return {w:sum(d for D in draws.values() for ww,d in D.items() if ww<=w<add(ww,12)) for w in W}
def item(e,fam,draws,W,scen,hscen=None,nxf=None,kgpstop=None,label=''):
  dv={};rv={};pay=collections.Counter();fee=0
  for w,x in draws.items():
    dv[w]=x;pay[w]+=x;r=add(w,12)
    if r<=W[-1] and not (kgpstop and r>=kgpstop):
      rv[r]=round(rv.get(r,0)-x*FEE,3);pay[r]-=x*FEE;fee+=x*0.03
  sp=[]
  if dv: sp.append({'el':'FXPC Drawdown','oc':0,'cl':'fxpc-drawdown','v':dv})
  if rv: sp.append({'el':'FXPC Repayment','oc':0,'cl':'fxpc-repayment','v':rv})
  it={'week':'2026-12-14','kind':'adj','e':e,'ccy':'USD','fx':1,'scen':scen,'id':f'adj-fxfrt-{e.lower()}-{fam}-w51','by':'Claude','sec':'pos','line':'fxfrt','nline':'Flexport freight facility','lever':None,'leverOff':'flexport',
   'label':f'{e} · Flexport freight facility (1.5M, freight & duty only){label}','split':sp,'pay':{w:round(x,3) for w,x in sorted(pay.items()) if abs(x)>=0.0005},
   'note':"Joanna 15 Dec: 'flexport me ha quitado la financiación de stock, tengo ahora un facility de 1.5m pero solo sobre freight… con una sale a nexxus lo perdemos completamente'. From 4 Jan 2027 the entity draws 100% of the freight & duty it pays (Live/Closed/New POs F&D rows) within 1,500k shared by Onco, KG Physio, Boba and Snuggle Me, counting the old stock-financing drawdowns still outstanding; each draw repaid 12 weeks later with 3% fee (assumed, like Flexport Capital invoices). Onco/KG Physio/Boba draw first, Snuggle Me uses the room left. Hidden with the Lose Flexport button. Script /tmp/q7s/fac.py."}
  del it['lever']
  if hscen: it['hscen']=hscen
  if nxf: it['nxf']=nxf
  json.dump(it,open(I+it['id']+'.json','w'))
  print(it['id'],'draw',round(sum(dv.values())),'repay',round(sum(rv.values())),'net',round(sum(pay.values())))
  return it
# Downside / Nexxus-off: ONC KGP BOB first (harvest flows), SMO after
H=B0['harvest_budget'];W=H['W']
exS={w:sum(x for ww,x in exrep(H,'SMO').items() if ww>w) for w in W}
exS2={w:sum(x for ww,x in exrep(B0['sale_budget'],'SMO').items() if ww>w) for w in W}
assert all(abs(exS[w]-exS2[w])<1 for w in W),'SMO existing differs by case'
d3,ex3=sim(H,['ONC','KGP','BOB'],pre=exS)
for e in d3: item(e,'down',d3[e],W,'nosale','down',label=' · Downside, and Base/Upside with Nexxus off')
o3=outstanding(d3,W);pre={w:o3[w]+ex3[w] for w in W}
dS,_=sim(H,['SMO'],pre=pre); item('SMO','down',dS['SMO'],W,'nosale','down',label=' · Downside')
for k,h in (('sale_budget','base'),('upside_budget','up')):
  dS,_=sim(B0[k],['SMO'],pre=pre); item('SMO','nx'+h,dS['SMO'],W,'sale',h,nxf='keep',label=f' · {h.title()} with Nexxus off')
# Nexxus on: all four until close, lost from close; KGP repayments after close leave with KG Physio
for k,h in (('sale_budget','base'),('upside_budget','up')):
  blk=B1[k];c=CLOSE[k]
  d,_=sim(blk,['ONC','KGP','BOB','SMO'],until=c,kgpstop=c)
  for e in d:
    item(e,'sale'+h,d[e],blk['W'],'sale',h if e!='SMO' else h,nxf='sale' if e=='SMO' else None,kgpstop=c if e=='KGP' else None,label=f' · {h.title()} with Nexxus sale: lost from completion {c}')
json.dump({'o3':o3,'ex3':ex3},open('/tmp/q7s/fac_out.json','w'))
print('peak ONC/KGP/BOB new',round(max(o3.values())),'existing at 4 Jan',round(ex3['2027-01-04']))
