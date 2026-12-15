import json,math,glob,os,re,sys
M=sys.argv[1]; MIR=sys.argv[2]
idx={'cur':(1,2,3),'new':(4,5,6)}[M]
E0=json.load(open(f'p_{M}_{idx[0]}.json'));ENX=json.load(open(f'p_{M}_{idx[1]}.json'));EFX=json.load(open(f'p_{M}_{idx[2]}.json'))
FAM={'base':(ENX,'sale_budget'),'up':(ENX,'upside_budget'),'down':(E0,'harvest_budget'),'downflx':(EFX,'harvest_budget'),'nxoff':(E0,'sale_budget'),'nxoffup':(E0,'upside_budget')}
old={}
for f in glob.glob('/tmp/w51/sim51/items/ic-mesw-*-w51.json'):
  it=json.load(open(f)); m=re.match(r'ic-mesw-(\w+)-(\d{4}-\d\d-\d\d)-(.*)-w51',it['id']); old.setdefault((m.group(1),m.group(3)),{})[m.group(2)]=it
fams=sorted(old)
res={}
for (e,fam) in fams:
  X,v=FAM[fam]; X=X[v]; W=X['W']; E=e.upper(); path=X['ent'][E]['eop']; mn=250 if E=='SMO' else 200
  t=next(iter(old[(e,fam)].values())); fx=abs(t['pay'][next(iter(t['pay']))]/t['lc']) if t.get('lc') else 1
  me=[w for k,w in enumerate(W) if (k+1==len(W) or W[k+1][:7]!=w[:7]) and w>='2026-12-21']
  cum=0;ev={}
  for w in me:
    k=W.index(w);room=min(path[k:])-cum-mn
    lc=math.floor(room/fx/10)*10 if room>0 else 0
    if lc*fx>=50: ev[w]=lc;cum+=lc*fx
  res[(e,fam)]=(ev,fx)
  o={w:it.get('lc') for w,it in old[(e,fam)].items() if sum(abs(x) for x in it['pay'].values())>0}
  same= o==ev
  print(e,fam,'fx%.4f'%fx,'SAME' if same else 'DIFF', '' if same else ('old',o,'new',ev))
json.dump({f'{e}|{fam}':r for (e,fam),r in res.items()},open(f'sw_{M}.json','w'))
