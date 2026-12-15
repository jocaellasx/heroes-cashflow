import json,datetime as dt,collections
I='/tmp/w13/sim/items/'
T=json.load(open('/tmp/w13/nob_true.json')); F=json.load(open('/tmp/w13/nob_false.json'))
WIN=lambda k:'2026-12-14'<=k<='2027-03-01'
CL={'New POs - Balance':'new-pos-balance','New POs - Balance Uplift':'new-pos-balance','New POs - Deposit':'new-pos-deposit','New POs - Deposit Uplift':'new-pos-deposit','New POs - Freight & Duty':'new-pos-freight-duty'}
NM={'ONC':'Onco','KGP':'Kids Grow Pro','BOB':'Boba','SMO':'Snuggle Me','ILT':'Il Tutto'}
NOTE="Joanna 14 Dec ('LAS 13 SEMANAS DEBERIAN SER ACTUALS CASI EN CUANTO A POS PORQUE METES COSAS ENCIMA'; OK to the proposal 'compras = POs abiertas en NetSuite + AP; fuera New POs de esas semanas'): in the weeks 14 Dec 2026–7 Mar 2027 only POs already placed are paid (Live POs lines, from her Live POs file; FXPC unchanged). Her New POs lines (forecast of POs not yet placed) are taken to zero in those weeks. From 8 Mar her New POs formulas run as before."
new={}
def mkitem(iid,e,scen,hscen,X,view,label):
  W=X[view]['W']; sp=[]; pay=collections.defaultdict(float)
  for l,a in X[view]['ent'][e]['lines']['pos']:
    if l not in CL: continue
    v={W[i]:round(-(a[i] or 0),6) for i in range(len(W)) if WIN(W[i]) and abs(a[i] or 0)>1e-9}
    if not v: continue
    sp.append({'el':l,'oc':0,'cl':CL[l],'v':v})
    for k,x in v.items(): pay[k]+=x
  it={'id':iid,'week':'2026-12-14','kind':'adj','by':'Claude','e':e,'sec':'pos','ccy':'USD','fx':1,'scen':scen,'line':'13w-placed','nline':'First 13 weeks: placed POs only','label':label,'note':NOTE,'split':sp,'pay':{k:round(v,6) for k,v in pay.items() if abs(v)>1e-9}}
  if hscen: it['hscen']=hscen
  new[iid]=it; json.dump(it,open(I+iid+'.json','w'))
  print(iid, round(sum(it['pay'].values()),1), [ (s['el'],round(sum(s['v'].values()),1)) for s in sp])
for e in ['ONC','KGP','BOB']:
  mkitem(f'adj-13w-newpos-{e.lower()}-sale-w51',e,'sale',None,T,'sale_budget',f'{NM[e]} · New POs not placed yet taken out of the first 13 weeks (14 Dec–7 Mar)')
  mkitem(f'adj-13w-newpos-{e.lower()}-nosale-w51',e,'nosale',None,F,'harvest_budget',f'{NM[e]} · New POs not placed yet taken out of the first 13 weeks (14 Dec–7 Mar)')
mkitem('adj-13w-newpos-smo-w51','SMO','both',None,T,'sale_budget','Snuggle Me · New POs not placed yet taken out of the first 13 weeks (14 Dec–7 Mar)')
# ILT: typed AUD 200k/week (Feb onwards) replaced by NetSuite placed POs by due week
P=json.load(open('/tmp/iltpo/po.json')); FX=0.65352
ns=collections.defaultdict(float)
for p in P:
  td=dt.datetime.strptime(p['trandate'],'%d/%m/%Y'); u=-p['unbilled']*p['exchangerate']
  if td<dt.datetime(2026,7,1) or u<=0: continue
  d=dt.datetime.strptime(p.get('erd') or p['duedate'],'%d/%m/%Y'); d=max(d,dt.datetime(2026,12,14))
  ns[(d-dt.timedelta(days=d.weekday())).strftime('%Y-%m-%d')]+=u/1000
W=T['sale_budget']['W']; base=dict((l,a) for l,a in T['sale_budget']['ent']['ILT']['lines']['pos'])['Live POs - Balance']
lc={}; 
for i,w in enumerate(W):
  if '2027-02-01'<=w<='2027-03-01':
    assert abs(base[i])>130, (w,base[i])
    lc[w]=round(200-ns.get(w,0),6)   # AUD k: give back typed 200, pay NS due
it={'id':'adj-13w-ilt-nspo-w51','week':'2026-12-14','kind':'adj','by':'Claude','e':'ILT','sec':'pos','ccy':'AUD','fx':FX,'scen':'both','line':'13w-placed','nline':'First 13 weeks: placed POs only',
 'label':'Il Tutto · Feb–early Mar: typed AUD 200k/week replaced by the POs placed in NetSuite (by due date)',
 'note':NOTE.replace("Her New POs lines (forecast of POs not yet placed) are taken to zero in those weeks. From 8 Mar her New POs formulas run as before.","Il Tutto: Dec–Jan already come from her Live POs file (kept); from 1 Feb her sheet has a typed AUD 200k/week forecast — in the weeks 1 Feb–1 Mar it is replaced by the NetSuite open POs (HAP, placed from Jul 2026, unbilled, by due date): AUD "+", ".join(f"{k[5:]} {ns.get(k,0):.0f}k" for k in sorted(lc))+". From 8 Mar her typed AUD 200k/week runs as before."),
 'split':[{'el':'Live POs - Balance','oc':0,'cl':'live-pos-balance','sh':1}],'lcpay':lc,'pay':{k:round(v*FX,6) for k,v in lc.items()}}
new[it['id']]=it; json.dump(it,open(I+it['id']+'.json','w'))
print(it['id'],'AUD',round(sum(lc.values()),1),'USD',round(sum(it['pay'].values()),1))
json.dump(new,open('/tmp/w13/new.json','w'))
