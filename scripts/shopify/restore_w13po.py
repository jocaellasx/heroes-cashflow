"""16 Dec (Joanna card 'Tu fichero'): ONC/KGP/BOB first 13 weeks use her file's PO rows as they are:
undo the 3.3 removal (disabled.w13po) in the ORIGINAL weeks of adj-herdn-{onc,kgp,bob}-pos-w51 (not moved to March)."""
import json,sys
DB=sys.argv[1]
for e in ['onc','kgp','bob']:
  p=f'{DB}/items/adj-herdn-{e}-pos-w51.json';d=json.load(open(p))
  w13=d['disabled']['w13po'];assert 'rt8mar' not in d['disabled'] and 'w13back' not in d['disabled']
  d['disabled']['w13back']={'pay':dict(d['pay']),'split':json.loads(json.dumps(d['split'])),'lcpay':d.get('lcpay'),'why':'16 Dec: before restoring her-file PO rows in 28 Dec-1 Mar (Joanna card Tu fichero)'}
  tot=0
  for r in w13['split']:
    t=[x for x in d['split'] if x['el']==r['el']];assert t,r['el']
    for w,v in r['v'].items():
      t[0]['v'][w]=round(t[0]['v'].get(w,0)+v,3);tot+=v
  pay={}
  for x in d['split']:
    for w,v in x['v'].items(): pay[w]=round(pay.get(w,0)+v,3)
  d['pay']={w:v for w,v in sorted(pay.items()) if abs(v)>0.0005}
  if d.get('lcpay') is not None: d['lcpay']=dict(d['pay'])
  d['note']=(d.get('note') or '')+f" | 16 Dec (Joanna: 'las POs de mi fichero y las de NetSuite deberían ser las mismas' + card 'Tu fichero'): her-file PO rows restored in 28 Dec–1 Mar ({round(tot,1)}); 3.3 removal undone for these items (old values in disabled.w13back)."
  json.dump(d,open(p,'w'));print(e,round(tot,1),round(sum(w13['pay'].values()),1))
