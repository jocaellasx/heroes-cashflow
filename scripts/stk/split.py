import json,re,sys,os,shutil
D=sys.argv[1]
ed=json.load(open(D+'/entdetail/2026-12-07.json'));ed=ed.get('data',ed)['entities']
W=json.load(open(D+'/weeks/2026-12-07.json'));W=W.get('data',W)['weeks']
cob=json.load(open('/tmp/stk/map/cob.json'))
y27=[i for i,w in enumerate(W) if w.startswith('2027')]
def tot(l): return sum(l['v'][i] for i in y27)
def occ(ls,j): return sum(1 for k in range(j) if ls[k]['label']==ls[j]['label'])
def clmk(lab):
  return 'marketing-amz' if re.search('PPC',lab,re.I) else ('marketing-other' if lab.startswith('Other') else 'marketing-d2c')
def cllog(e): return {'TUT':'tut-fulfilment','ILT':'ilt-fulfilment','SMO':'smo-fulfilment'}.get(e,'3pl-warehousing')
def one(e,cat,lab,cl,oc=0):
  ls=ed[e]['lines'][cat];n=[l['label'] for l in ls].count(lab)
  assert n>oc,(e,cat,lab)
  return [{'el':lab,'oc':oc,'cl':cl,'sh':1}]
def prorata(e,cat,pick,clf):
  ls=ed[e]['lines'][cat];rows=[]
  for j,l in enumerate(ls):
    if pick(j,l):
      t=abs(tot(l))
      if t>1: rows.append((j,l,t))
  T=sum(r[2] for r in rows)
  return [{'el':l['label'],'oc':occ(ls,j),'cl':clf(j,l),'sh':round(t/T,6)} for j,l,t in rows]
def b2b(e):
  m=cob[e]
  return prorata(e,'cobros',lambda j,l: m[j]=='b2b-collections' and l['label'] not in('TUT- ILT',) and not l['label'].startswith('Other (not') and tot(l)>0,lambda j,l:'b2b-collections')
S={
 'adj-bob-tutti-amz-us-w50':one('BOB','cobros','Boba','amz-collections'),
 'adj-onc-tutti-amz-eu-w50':one('ONC','cobros','Onco','amz-collections'),
 'adj-tut-tutti-amz-us-w50':one('TUT','cobros','Tutti Bambini','amz-collections'),
 'adj-tut-tutti-amz-eu-w50':one('TUT','cobros','Tutti Bambini','amz-collections'),
 'adj-bud27-smo-amz-w50':one('SMO','cobros','Snuggle Me Organic','amz-collections'),
 'adj-bud27-tut-dtc-w50':one('TUT','cobros','Tutti.com','d2c-collections'),
 'adj-bud27-ilt-dtc-w50':one('ILT','cobros','Collections D2C','d2c-collections'),
 'adj-bud27-smo-dtc-w50':one('SMO','cobros','D2C Sales - Evergreen','d2c-collections'),
 'adj-tut-ic-ilt-tutau-cost-w50':one('TUT','cobros','TUT- ILT','b2b-collections'),
 'adj-bud27-tut-b2b-w50':b2b('TUT'),'adj-bud27-ilt-b2b-w50':b2b('ILT'),'adj-bud27-smo-b2b-w50':b2b('SMO'),
 'adj-tut-rebates-ryan-w50':b2b('TUT'),
 'adj-bob-tutti-ppc-us-w50':one('BOB','mkt','Amazon PPC - USD','marketing-amz'),
 'adj-onc-tutti-ppc-eu-w50':one('ONC','mkt','Amazon PPC - EUR','marketing-amz'),
 'adj-tut-tutti-ppc-us-w50':one('TUT','mkt','PPC Amazon','marketing-amz'),
 'adj-tut-tutti-ppc-eu-w50':one('TUT','mkt','PPC Amazon','marketing-amz'),
 'adj-bud27-tut-mkt-w50':prorata('TUT','mkt',lambda j,l:True,lambda j,l:clmk(l['label'])),
 'adj-bud27-ilt-mkt-w50':prorata('ILT','mkt',lambda j,l:True,lambda j,l:clmk(l['label'])),
 'adj-bud27-smo-mkt-w50':prorata('SMO','mkt',lambda j,l:True,lambda j,l:clmk(l['label'])),
 'adj-bud27-tut-log-w50':one('TUT','log','Fulfilment','tut-fulfilment'),
 'adj-bud27-ilt-log-w50':prorata('ILT','log',lambda j,l:True,lambda j,l:'ilt-fulfilment'),
 'adj-bud27-smo-log-w50':prorata('SMO','log',lambda j,l:True,lambda j,l:'smo-fulfilment'),
 'adj-tut-logistics-26-w50':one('TUT','log','Fulfilment','tut-fulfilment'),
 'adj-bud27-tut-opex-w50':one('TUT','opex','Payrun Opex other','other-opex'),
 'adj-tut-payrun-2027-w50':one('TUT','opex','Payrun Opex other','other-opex'),
 'adj-tut-paye-deel-26-w50':one('TUT','opex','PAYE - Office','payroll'),
 'adj-tut-payroll-dec26-w50':one('TUT','opex','Payroll - Office','payroll'),
 'adj-htl-amzsaving-nosale-w50':one('HTL','opex','Payroll - Amazon (goes with the sale)','payroll'),
 'adj-bud27-smo-stock-w50':one('SMO','pos','New POs - Balance','new-pos-balance'),
 'adj-bob-ic-tut-stock-us-w50':one('BOB','pos','New POs - Balance','new-pos-balance'),
 'adj-onc-ic-tut-stock-eu-w50':one('ONC','pos','New POs - Balance','new-pos-balance'),
}
for k in ['adj-tut-ic-bob-stock-us-w50','adj-tut-ic-onc-stock-eu-w50','adj-tut-ic-ilt-stock-w50','adj-tut-no-au-stock-w50','adj-tut-newpos-2027-w50']: S[k]=one('TUT','pos','Live PO Balance','live-pos-balance')
for k in ['adj-ilt-ic-tut-stock-w50','adj-ilt-ic-ilt-stock-rec-w50','adj-ilt-newpos-2027-w50']: S[k]=one('ILT','pos','Live POs - Balance','live-pos-balance')
half=['adj-bud27-smo-amz-w50','adj-bud27-smo-b2b-w50','adj-bud27-smo-dtc-w50','adj-bud27-smo-mkt-w50','adj-bud27-smo-log-w50','adj-bud27-smo-stock-w50']
out=[]
for k,sp in S.items():
  p=D+'/items/'+k+'.json';d=json.load(open(p))
  d['split']=sp
  if k in half:
    for f in ('pay','lcpay'):
      if f in d: d[f]={a:round(b*0.5,3) for a,b in d[f].items()}
    d['note']=d.get('note','')+" | 8 Dec: SMO growth cut (Joanna 7 Dec, half the budget change) merged into this line (was the separate 'Prudence' line)."
  d['note']=d.get('note','')+" | 8 Dec (Joanna 'mételo en las líneas originales'): no separate line; goes into "+", ".join(sorted(set(x['el'] for x in sp)))[:300]+"."
  json.dump(d,open(p,'w'));out.append(k)
for k in ['adj-smo-growthcut-cobros-w50','adj-smo-growthcut-log-w50','adj-smo-growthcut-mkt-w50','adj-smo-growthcut-pos-w50']:
  shutil.move(D+'/items/'+k+'.json','/tmp/stk/removed_'+k+'.json')
json.dump(out,open('/tmp/stk/split_ids.json','w'));print(len(out))
for k in ['adj-bud27-tut-b2b-w50','adj-bud27-tut-mkt-w50']: print(k,[(x['el'][:20],x['cl'],x['sh']) for x in S[k]])
