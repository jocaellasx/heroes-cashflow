import json,re,sys
D=sys.argv[1]
ed=json.load(open(D+'/entdetail/2026-12-07.json'));ed=ed.get('data',ed)['entities']
w=json.load(open(D+'/weeks/2026-12-07.json'));w=w.get('data',w)
def amz(e,l):
  return (e=='KGP') or (e=='BOB' and l in('Beco','Boba')) or (e=='ONC' and re.match(r'(Baby Uma|Bumco|Cherish|Cradle Star|Onco|Trunki|Beco|Event Uplift)',l)) or (e=='SMO' and re.match(r'(Snuggle Me Organic|Prime Day|Black Friday)',l)) or (e=='TUT' and l=='Tutti Bambini')
def cob(e,ls):
  out=[];state=None
  for l in ls:
    L=l['label']
    if amz(e,L): c='amz-collections'
    elif re.match(r'(Collections D2C|\(-\) Returns|Tutti\.com|\(-\) D2C Comm|\(-\) Payment Com|- Returns|- Commissions|D2C Sales|\(-\) Commissions)',L): c='d2c-collections'
    elif re.match(r'(Exhibitions|Expos)',L): c='expo-other-collections'
    elif re.match(r'\(\+\) (VAT|GST)',L): c=state or 'b2b-collections'
    else: c='b2b-collections'
    if not L.startswith('(+)'): state=c
    out.append(c)
  return out
res={}
for e,d in ed.items():
  ls=d['lines'].get('cobros')
  if not ls: continue
  m=cob(e,ls);res[e]=m
  for s in w['forecast']['sections']:
    if s['id']!='cobros': continue
    for cl in s['lines']:
      b=[x for x in cl.get('by',[]) if x['e']==e]
      tgt=b[0]['v'] if b else [0]*len(ls[0]['v'])
      got=[sum(ls[j]['v'][i] for j in range(len(ls)) if m[j]==cl['id']) for i in range(len(tgt))]
      diff=max(abs(a-b) for a,b in zip(got,tgt))
      print(e,cl['id'],'maxdiff',round(diff,2),'tot',round(sum(tgt)))
json.dump(res,open('/tmp/stk/map/cob.json','w'))
