import json,collections
I='/tmp/w13/sim/items/'
F=json.load(open('/tmp/w13/st_false.json')); NB=json.load(open('/tmp/w13/nob_true.json'))
WIN=lambda k:'2026-12-14'<=k<='2027-03-01'
CL={'New POs - Balance':'new-pos-balance','New POs - Deposit':'new-pos-deposit','Live PO Balance':None}
NM={'ONC':'Onco','KGP':'Kids Grow Pro','BOB':'Boba','SMO':'Snuggle Me'}
NOTE="Joanna 14 Dec ('LAS 13 SEMANAS DEBERIAN SER ACTUALS CASI EN CUANTO A POS PORQUE METES COSAS ENCIMA'; OK to 'compras = POs abiertas en NetSuite + AP; fuera New POs de esas semanas'): weeks 14 Dec 2026–7 Mar 2027 pay only POs already placed (Live POs lines, from her Live POs file; FXPC unchanged). Her New POs - Deposit and New POs - Balance (POs not placed yet) are taken to zero in those weeks; the Uplift lines are left as they are (non-cash, they net against 'Other (not split in the model)'). From 8 Mar her New POs formulas run as before."
new=json.load(open('new.json')); new={k:v for k,v in new.items() if not k.startswith('adj-13w-newpos')}
def mk(iid,e,scen,X,view,label,lines,clmap,note=NOTE):
  W=X[view]['W']; sp=[]; pay=collections.defaultdict(float)
  for l,a in X[view]['ent'][e]['lines']['pos']:
    if l not in lines: continue
    v={W[i]:round(-(a[i] or 0),6) for i in range(len(W)) if WIN(W[i]) and abs(a[i] or 0)>1e-9}
    if not v: continue
    sp.append({'el':l,'oc':0,'cl':clmap[l],'v':v})
    for k,x in v.items(): pay[k]+=x
  it={'id':iid,'week':'2026-12-14','kind':'adj','by':'Claude','e':e,'sec':'pos','ccy':'USD','fx':1,'scen':scen,'line':'13w-placed','nline':'First 13 weeks: placed POs only','label':label,'note':note,'split':sp,'pay':{k:round(v,6) for k,v in pay.items() if abs(v)>1e-9}}
  new[iid]=it; json.dump(it,open(I+iid+'.json','w')); print(iid,round(sum(it['pay'].values()),1),[(s['el'],round(sum(s['v'].values()),1)) for s in sp])
L2=['New POs - Deposit','New POs - Balance']; C2={'New POs - Deposit':'new-pos-deposit','New POs - Balance':'new-pos-balance'}
for e in ['ONC','KGP','BOB']:
  mk(f'adj-13w-newpos-{e.lower()}-nosale-w51',e,'nosale',F,'harvest_budget',f'{NM[e]} · New POs not placed yet taken out of the first 13 weeks (14 Dec–7 Mar)',L2,C2)
mk('adj-13w-newpos-smo-w51','SMO','both',F,'sale_budget','Snuggle Me · New POs not placed yet taken out of the first 13 weeks (14 Dec–7 Mar)',L2,C2)
mk('adj-13w-tut-fixedpo-w51','TUT','both',NB,'sale_budget','Tutti Bambini · fixed 15k GBP/week PO line (no PO behind it) taken out of the first 13 weeks (14 Dec–7 Mar)',['Live PO Balance'],{'Live PO Balance':'live-pos-balance'},
   note="Joanna 8 Dec: her fixed GBP 15k/week 'Live PO Balance' line has no PO behind it (it was zeroed in Q1 by adj-tut-q1-pos-w51, whose Q1 part is now removed). 14 Dec ('las 13 semanas deberían ser actuals casi en cuanto a POs'): taken to zero in the weeks 14 Dec 2026–1 Mar 2027; TUT pays only placed POs there (her loan-bond lines + adj-tut-nspo-w51). From 8 Mar unchanged.")
json.dump(new,open('new.json','w'))
