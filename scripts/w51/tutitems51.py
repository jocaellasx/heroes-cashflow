import json
r=json.load(open('/tmp/w51/tutph_res.json'));W=json.load(open('/tmp/w51/sim51/weeks/2026-12-14.json'))['weeks']
ED=json.load(open('/tmp/w51/out/sale/entdetail.json'))['entities']['TUT'];cb=ED['lines']['cobros'];fx=ED['fx']
bylab={r[k]['lab']:r[k]['new'] for k in r}
its=json.load(open('/tmp/w51/s/items51.json'))
for x in its:
  if not x['id'].startswith('eset-tut-cobros'): continue
  lab=x['eline']['label'];g=[v*0.2 for v in r['47']['new']] if lab=='(+) VAT' else bylab.get(lab)
  assert g is not None,lab
  assert cb[x['eline']['idx']]['label']==lab
  ks=sorted(x['set']);n=len(ks)
  old=sum(x['lcset'].values())
  x['set']={W[i]:round(g[i]*fx,3) for i in range(n)};x['lcset']={W[i]:round(g[i],3) for i in range(n)};x['fx']=fx
  if 'WK51' not in x.get('note',''): x['note']=x.get('note','')+' | WK51 (14 Dec): re-phased on the Open AR of 14 Dec.'
  print(lab[:25],round(old),round(sum(x['lcset'].values())))
for i in its:
  if i.get('mode')=='idf': print('idf',i['id'],i['idf'].get('bal'),i.get('fx'))
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
