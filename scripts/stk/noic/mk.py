import json
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
both=['adj-tut-tutti-amz-us-w50','adj-tut-tutti-amz-eu-w50','adj-tut-tutti-ppc-us-w50','adj-tut-tutti-ppc-eu-w50',
 'adj-flat27-tut-tutti-amz-us-w50','adj-flat27-tut-tutti-amz-eu-w50','adj-flat27-tut-tutti-ppc-us-w50','adj-flat27-tut-tutti-ppc-eu-w50']
zero=['adj-bob-tutti-amz-us-w50','adj-bob-tutti-ppc-us-w50','adj-onc-tutti-amz-eu-w50','adj-onc-tutti-ppc-eu-w50',
 'adj-flat27-bob-tutti-amz-us-w50','adj-flat27-bob-tutti-ppc-us-w50','adj-flat27-onc-tutti-amz-eu-w50','adj-flat27-onc-tutti-ppc-eu-w50',
 'adj-bob-ic-tut-stock-us-w50','adj-onc-ic-tut-stock-eu-w50','adj-tut-ic-bob-stock-us-w50','adj-tut-ic-onc-stock-eu-w50']
ops=[]
for i in both:
  it=json.load(open(D+i+'.json')); it['scen']='both'
  it['note']=(it.get('note') or '')+" | 9 Dec (Joanna 'no hay intercompanies'): Tutti Amazon US/EU belongs to TUT in BOTH views; no intercompany stock sales to Boba/Onco."
  ops.append(it); json.dump(it,open(D+i+'.json','w'))
for i in zero:
  it=json.load(open(D+i+'.json')); it['pay']={}
  if 'split' in it:
    for s in it['split']: s['v']={}
  it['label']='REMOVED 9 Dec · '+it.get('label','')
  it['note']=(it.get('note') or '')+" | REMOVED 9 Dec (Joanna 'no hay intercompanies, no me metas intercompanies'): Tutti Amazon stays in TUT in both views."
  for k in ('lc','amt'):
    if k in it: it[k]=0
  ops.append(it); json.dump(it,open(D+i+'.json','w'))
json.dump(ops,open('ops1.json','w'));print(len(ops))
