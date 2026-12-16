"""16 Dec (Joanna card 'Moverlas a marzo'): her-file PO payments taken out of the first 13 weeks (3.3, disabled.w13po on
adj-herdn-{onc,kgp,bob}-pos-w51) are paid in the first week after the window, w/c 8 Mar 2027, same split lines."""
import json,sys
DB=sys.argv[1];W='2027-03-08'
for e in ['onc','kgp','bob']:
  p=f'{DB}/items/adj-herdn-{e}-pos-w51.json';d=json.load(open(p))
  assert 'w13po' in d['disabled'] and 'rt8mar' not in d['disabled']
  d['disabled']['rt8mar']={'pay':dict(d['pay']),'split':json.loads(json.dumps(d['split'])),'lcpay':d.get('lcpay'),'why':'16 Dec: before re-timing the 3.3 removal to 8 Mar'}
  tot=0
  for r in d['disabled']['w13po']['split']:
    s=round(sum(r['v'].values()),3)
    if abs(s)<0.001: continue
    t=[x for x in d['split'] if x['el']==r['el']]
    assert t, r['el']
    t[0]['v'][W]=round(t[0]['v'].get(W,0)+s,3);tot+=s
  pay={}
  for x in d['split']:
    for w,v in x['v'].items(): pay[w]=round(pay.get(w,0)+v,3)
  d['pay']={w:v for w,v in sorted(pay.items()) if abs(v)>0.0005}
  if d.get('lcpay') is not None: d['lcpay']=dict(d['pay'])
  d['note']=(d.get('note') or '')+f" | 16 Dec (Joanna: 'Moverlas a marzo'): the {round(tot,1)} of her-file PO payments taken out of 28 Dec–1 Mar (3.3) are paid w/c 8 Mar 2027 (old values in disabled.rt8mar)."
  json.dump(d,open(p,'w'));print(e,round(tot,1),{k:v for k,v in d.items() if k in('scen','hscen')})
