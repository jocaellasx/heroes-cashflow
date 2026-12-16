"""16 Dec (Joanna: 'para las new POs eso [tu fichero], para las ya placed las mismas que los otros casos'):
in Downside / Base-Upside Nexxus off, ONC/KGP/BOB placed POs (Live POs Balance, Live POs F&D, Closed POs F&D) = model lines
(same as Nexxus-on cases): her-file delta on those split lines is removed for all weeks; New POs keep her file."""
import json,sys
DB=sys.argv[1];ELS=('Live POs - Balance','Live POs - Freight & Duty','Closed POs - Freight & Duty')
for e in ['onc','kgp','bob']:
  p=f'{DB}/items/adj-herdn-{e}-pos-w51.json';d=json.load(open(p))
  assert 'placed16' not in d['disabled']
  d['disabled']['placed16']={'pay':dict(d['pay']),'split':json.loads(json.dumps(d['split'])),'lcpay':d.get('lcpay'),'why':'16 Dec: before placed POs = model lines (same as other cases)'}
  rem=0
  for x in d['split']:
    if x['el'] in ELS: rem+=sum(x['v'].values()); x['v']={}
  pay={}
  for x in d['split']:
    for w,v in x['v'].items(): pay[w]=round(pay.get(w,0)+v,3)
  d['pay']={w:v for w,v in sorted(pay.items()) if abs(v)>0.0005}
  if d.get('lcpay') is not None: d['lcpay']=dict(d['pay'])
  d['note']=(d.get('note') or '')+f" | 16 Dec (Joanna: placed POs = same as the other cases; her file only for New POs): her-file delta on Live POs Balance / Live POs F&D / Closed POs F&D removed ({round(-rem,1)}), old values in disabled.placed16."
  json.dump(d,open(p,'w'));print(e,'removed delta',round(rem,1))
