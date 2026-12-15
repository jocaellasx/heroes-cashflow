import json
A=json.load(open('/tmp/w51/bis/nokgp.json'))
its=json.load(open('/tmp/w51/s/items51.json'));by={i['id']:i for i in its}
CL=None
for case,view,start in (('base','sale_budget','2027-02-01'),('up','upside_budget','2027-01-04')):
  X=A[view];W=X['W'];L=X['ent']['KGP']['lines']
  for cat,ls in L.items():
    if cat in ('ic','one'): continue
    iid=f'adj-kgp-share-{case}-{cat}-w51';old=by.get(iid)
    parts=[];seen={}
    for lab,v in ls:
      oc=seen.get(lab,0);seen[lab]=oc+1
      pv={W[j]:round(-v[j],3) for j in range(len(W)) if W[j]>=start and abs(v[j])>0.0005}
      if pv:
        cl=None
        if old:
          for p in old['split']:
            if p.get('el')==lab and p.get('oc',0)==oc: cl=p['cl']
          if cl is None:
            for p in old['split']:
              if p.get('el')==lab: cl=p['cl']
          if cl is None: cl=old['split'][-1]['cl'];print('  cl fallback',iid,lab,cl)
        parts.append({'el':lab,'oc':oc,'cl':cl,'v':pv})
    cv=X['ent']['KGP']['cats'].get(cat,[0]*len(W))
    res={W[j]:round(-(cv[j]-sum(v[j] for _,v in ls)),3) for j in range(len(W)) if W[j]>=start}
    res={k:v for k,v in res.items() if abs(v)>0.0005}
    if res:
      print('  residual',iid,round(sum(res.values()),2))
      rcl=[p['cl'] for p in (old or {}).get('split',[]) if not p.get('el')]
      parts.append({'cl':rcl[0] if rcl else (old['split'][-1]['cl'] if old else None),'v':res})
    if not parts:
      if old: old['pay']={};old['split']=[]; print('emptied',iid)
      continue
    miss=[p['el'] for p in parts if p['cl'] is None]
    if not old: print('NEW item needed',iid,[p['el'] for p in parts]);continue
    if miss: print('no cl for',iid,miss)
    pay={}
    for p in parts:
      for w,v in p['v'].items(): pay[w]=round(pay.get(w,0)+v,3)
    print(iid,'old',round(sum(old['pay'].values()),1),'new',round(sum(pay.values()),1))
    old['split']=parts;old['pay']=pay
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
