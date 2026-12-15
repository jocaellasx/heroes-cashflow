import json,math,datetime as dt,os,sys
a=json.load(open(sys.argv[1])); D='db/items'
def I(i): return json.load(open(f'{D}/{i}.json'))
def Wr(it): json.dump(it,open(f'{D}/{it["id"]}.json','w'),ensure_ascii=False); json.dump(it,open(f'out/{it["id"]}.json','w'),ensure_ascii=False)
W=a['sale_budget']['W']
def mends(fr):
  r=[]
  for i,w in enumerate(W):
    if w<fr: continue
    if i+1==len(W) or W[i+1][5:7]!=w[5:7]: r.append(w)
  return r
NM={'ONC':'Onco','BOB':'Boba','KGP':'KG Physio'}
def greedy(eop,cands,mn=200,close=None):
  e=list(eop); out={}
  for w in sorted(set(cands)):
    i=W.index(w)
    if close and w>close: break
    if close and w==close:
      amt=round(e[i],3)
    else:
      amt=math.floor((min(e[i:] if not close else e[i:W.index(close)+1])-mn)/10)*10
    if amt>0:
      out[w]=amt
      for t in range(i,len(e)): e[t]-=amt
  return out,e
res={}
# sale cases
for case,v,pw in (('base','sale_budget',['2027-02-01','2027-03-01','2027-03-29']),('up','upside_budget',['2027-01-04','2027-02-01','2027-03-01'])):
  for E in ('ONC','BOB','KGP'):
    eop=a[v]['ent'][E]['eop']
    close='2027-05-17' if E=='KGP' else None
    c=pw+mends('2027-01-04')+([close] if close else [])
    out,e2=greedy(eop,c,close=close)
    res[(case,E)]=(out,min(e2[:W.index(close)] if close else e2))
    for w,amt in out.items():
      isc=(close==w)
      iid=f"ic-{'close' if isc else 'nx'}-{E.lower()}-{w}-{case}-w50"
      Wr({'id':iid,'week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':'USD','fx':1,'lc':amt,'pay':{w:amt},'src':'close' if isc else ('swk' if w in pw else 'mesw'),
          'scen':'sale','hscen':case,'by':'Claude',
          'label':f"{NM[E]} → HTL {'final sweep, all cash (KGP closes)' if isc else ('sweep of Nexxus proceeds' if w in pw else 'month-end sweep')}, USD {amt:,.0f}k ({'Base' if case=='base' else 'Upside'})",
          'note':f"10 Dec (Crayhill {'Base' if case=='base' else 'Upside'} case): sweep only what keeps the entity at 200k in every later week (KGP: all cash in its last week, it closes; ONC/BOB stay open selling Tutti). Recalculate at each roll-forward."})
# harvest: rebuild hh sweeps
v='harvest_budget'
for E in ('ONC','BOB','KGP'):
  old=[f[:-5] for f in os.listdir(D) if f.startswith(f'ic-mesw-{E.lower()}-') and f.endswith('-hh-w50.json')]
  eop=list(a[v]['ent'][E]['eop'])
  for o in old:
    it=I(o)
    for w,x in it['pay'].items():
      i=W.index(w)
      for t in range(i,len(eop)): eop[t]+=x
    if it['pay']:
      it.setdefault('disabled',{})['pay']=it['pay']; it['pay']={}; it['lc']=0; it['label']+=' (recalculated 10 Dec, Downside)'; Wr(it)
  out,e2=greedy(eop,mends('2026-12-28'))
  res[('down',E)]=(out,min(e2))
  for w,amt in out.items():
    iid=f'ic-mesw-{E.lower()}-{w}-dn-w50'
    Wr({'id':iid,'week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':'USD','fx':1,'lc':amt,'pay':{w:amt},'src':'mesw','scen':'nosale','hscen':'harvest','by':'Claude',
        'label':f"{NM[E]} → HTL month-end sweep, USD {amt:,.0f}k (Downside)",'note':"10 Dec (Crayhill Downside): month-end sweep of what keeps the entity at 200k in every later week. Recalculate at each roll-forward."})
for k,(o,m) in res.items(): print(k,round(sum(o.values())),round(m),o)
