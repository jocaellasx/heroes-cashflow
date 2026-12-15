import json,glob,re,math,copy,sys
I='sim/items/'
FAMC={'down':'mid_case_Downside.json','downflx':'mid_case_Downside_fx.json'}
out={}
for e,fam in [(x,f) for x in ('onc','kgp','bob') for f in ('down','downflx')]:
  X=json.load(open(FAMC[fam]))['weekly'];W=X['weeks'];E=e.upper()
  cl=X['entities'][E]['closing']
  its={}
  for f in glob.glob(I+f'ic-mesw-{e}-*-{fam}-w51.json'):
    it=json.load(open(f));its[re.search(r'\d{4}-\d\d-\d\d',it['id']).group(0)]=it
  # also family-less SMO/ILT sweeps applying to downside? check hscen
  sw=[0]*len(W)
  for w,it in its.items():
    for k,v in it['pay'].items():
      if k in W: sw[W.index(k)]+=v
  cum=0;path=[]
  for i in range(len(W)): cum+=sw[i];path.append(cl[i]+cum)
  mn=250 if E=='SMO' else 200
  tmpl=next(iter(its.values()));fx=tmpl['fx']
  me=[w for k,w in enumerate(W) if (k+1==len(W) or W[k+1][:7]!=w[:7]) and w>='2026-12-21']
  cum=0;ev={}
  for w in me:
    k=W.index(w);room=min(path[k:])-cum-mn
    lc=math.floor(room/fx/10)*10 if room>0 else 0
    if lc*fx>=50: ev[w]=lc;cum+=lc*fx
  old={w:it['lc'] for w,it in its.items() if it['pay']}
  fin=[path[j]-sum(a*fx for w,a in ev.items() if w<=W[j]) for j in range(len(W))]
  oldfin=cl
  print(E,fam,'old',dict(sorted(old.items())),'\n   new',dict(sorted(ev.items())),'min new',round(min(fin)),W[fin.index(min(fin))],'min old',round(min(cl)),W[cl.index(min(cl))],'preSweep min',round(min(path)))
  out[f'{e}|{fam}']=ev
json.dump(out,open('sw_new.json','w'))
