import json,math,glob,os,re,sys
M=sys.argv[1]
idx={'cur':(1,2,3),'new':(4,5,6)}[M]
E0=json.load(open(f'p_{M}_{idx[0]}.json'));ENX=json.load(open(f'p_{M}_{idx[1]}.json'));EFX=json.load(open(f'p_{M}_{idx[2]}.json'))
FAM={'base':(ENX,'sale_budget'),'up':(ENX,'upside_budget'),'down':(E0,'harvest_budget'),'downflx':(EFX,'harvest_budget'),'nxoff':(E0,'sale_budget'),'nxoffup':(E0,'upside_budget')}
I='/tmp/w51/sim51/items/'
old={}
for f in glob.glob(I+'ic-mesw-*-w51.json')+glob.glob(I+'ic-close-kgp-*-w51.json'):
  it=json.load(open(f)); m=re.match(r'ic-(?:mesw|close)-(\w+)-(\d{4}-\d\d-\d\d)-(.*)-w51',it['id']); old.setdefault((m.group(1),m.group(3)),{})[m.group(2)]=it
CI=I if M=='cur' else '/tmp/amzq2/sim/items/'
close={'base':json.load(open(CI+'ic-close-kgp-2027-01-25-base-w51.json')),'up':json.load(open(CI+'ic-close-kgp-2026-12-28-up-w51.json'))}
proc={}
for f in glob.glob(I+'w51-exc-*.json'):
  i=json.load(open(f))
  if i.get('kind')=='exc' and i.get('cat')=='Nexxus proceeds' and i['e'] in('ONC','BOB') and i.get('pay'):
    c='up' if i['id'].startswith('w51-exc-up') else i.get('hscen'); proc.setdefault((c,i['e']),set()).update(i['pay'])
COMP={'base':'2027-02-01','up':'2027-01-04'}
res={}
for (e,fam) in sorted(old):
  X,v=FAM[fam]; X=X[v]; W=X['W']; E=e.upper(); path=list(X['ent'][E]['eop']); mn=250 if E=='SMO' else 200
  fx=0.65352 if E=='ILT' else 1.0
  end=len(W)
  if E=='KGP' and fam in COMP:
    end=W.index(COMP[fam]); c=close[fam]; cw=next(iter(c['pay'])); 
    for j in range(len(W)):
      if W[j]>=cw: path[j]+=c['pay'][cw]
  me=[w for k,w in enumerate(W) if (k+1==len(W) or W[k+1][:7]!=w[:7]) and w>='2026-12-21' and k<end]
  sw=sorted(set(me)|(proc.get((fam,E),set()) if fam in('base','up') else set()))
  cum=0;ev={}
  for w in sw:
    k=W.index(w)
    if E=='KGP' and fam in COMP and k==end-1:
      lc=round((path[k]-cum-mn)/fx,3)
      if lc>0: ev[w]=lc;cum+=lc*fx
      continue
    room=min(path[j] for j in range(k,end))-cum-mn
    lc=math.floor(room/fx/10)*10 if room>0 else 0
    if lc*fx>=50: ev[w]=lc;cum+=lc*fx
  if E=='KGP' and fam in COMP and W[end-1] not in ev:
    k=end-1;lc=round((path[k]-cum-mn)/fx,3)
    if lc>0: ev[W[k]]=lc;cum+=lc*fx
  fin=[path[j]-sum(a*fx for w,a in ev.items() if w<=W[j]) for j in range(end)]
  res[f'{e}|{fam}']={'ev':ev,'min':round(min(fin)),'minw':W[fin.index(min(fin))]}
  o={w:it.get('lc') for w,it in old[(e,fam)].items() if sum(abs(x) for x in it['pay'].values())>0}
  same=all(abs(o.get(w,0)-ev.get(w,0))<0.01 for w in set(o)|set(ev))
  print(e,fam,'SAME' if same else 'DIFF', '' if same else ('old',dict(sorted(o.items())),'new',dict(sorted(ev.items()))),'min',round(min(fin)),W[fin.index(min(fin))])
json.dump(res,open(f'sw_{M}.json','w'))
