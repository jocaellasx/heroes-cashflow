import json,glob,os,copy,collections,datetime,calendar
K=29;N=56
L='live17';O='live18_new'
def ld(p):
  d=json.load(open(p));return d.get('data',d) if isinstance(d,dict) and 'data' in d and 'version' in d else d
W=ld(f'{L}/weeks/2026-12-07.json');ED=ld(f'{L}/entdetail/2026-12-07.json');SC=ld(f'{L}/scen/2026-12-07.json');SR=ld(f'{L}/src/2026-12-07.json')
XW=json.load(open('ext/sale/wk50.json'));XE=json.load(open('ext/sale/entdetail.json'));XB=json.load(open('ext/sale/base.json'));XS=json.load(open('ext/scen_full.json'))
weeks=XW['weeks'];H2=weeks[K:]
r3=lambda v:[round(x,3) for x in v]
Z=[0.0]*K
def ap(live,ext):  # live 29 + ext tail
  assert len(live)==K,len(live); return r3(list(live)+list(ext[K:]))
nz=lambda v:any(abs(x)>=0.0005 for x in v)
report=[]
# ---------- weeks doc
w=copy.deepcopy(W);f=w['forecast'];xf=XW['forecast']
w['weeks']=weeks;w['weekNums']=XW['weekNums']
xs={s['id']:s for s in xf['sections']}
for s in f['sections']:
  x=xs[s['id']];s['total']=ap(s['total'],x['total'])
  occ=collections.defaultdict(list)
  for xl in x['lines']: occ[xl['id']].append(xl)
  for l in s['lines']:
    xl=occ[l['id']].pop(0) if occ[l['id']] else None
    l['v']=ap(l['v'],xl['v'] if xl else [0]*N)
    kb={k['e']:k for k in (xl or {}).get('by',[])}
    for k in l.get('by',[]):
      xk=kb.pop(k['e'],None); k['v']=ap(k['v'],xk['v'] if xk else [0]*N)
    for e,xk in kb.items():
      if nz(xk['v'][K:]): l.setdefault('by',[]).append({'e':e,'v':r3(Z+xk['v'][K:])})
  for lst in occ.values():
    for xl in lst:
      if nz(xl['v'][K:]):
        nl=copy.deepcopy(xl);nl['v']=r3(Z+xl['v'][K:])
        for k in nl.get('by',[]): k['v']=r3(Z+k['v'][K:])
        s['lines'].append(nl);report.append(f"new fc line {s['id']}/{xl['id']}")
f['opfcf']=ap(f['opfcf'],xf['opfcf']);f['net']=ap(f['net'],xf['net'])
def chain(bop,eop,flow):
  e=list(eop);b=list(bop)
  for j in range(K,N):
    b.append(e[-1]);e.append(e[-1]+flow[j])
  return r3(b),r3(e)
f['bop'],f['eop']=chain(f['bop'],f['eop'],f['net'])
for E,x in f['entities'].items():
  x['flow']=ap(x['flow'],xf['entities'][E]['flow'])
  x['bop'],x['eop']=chain(x['bop'],x['eop'],x['flow'])
if w.get('nexxus'):
  xr={r['label']:r for r in XW['nexxus']['rows']}
  for r in w['nexxus']['rows']: r['v']=ap(r['v'],xr.get(r['label'],{'v':[0]*N})['v'])
# base exc/tax
newBase={'exc':[],'tax':[]};baseAdd={}
for kind in ('exc','tax'):
  occ=collections.defaultdict(list)
  for x in XB[kind]: occ[(x['label'],x['e'])].append(x)
  for b in w['base'][kind]:
    x=occ[(b['label'],b['e'])].pop(0) if occ[(b['label'],b['e'])] else None
    if not x: continue
    add={k:v for k,v in x['pay'].items() if k>=H2[0]}
    if add: b['pay'].update(add);baseAdd[b['id']]=add
  n=len([1 for b in w['base'][kind]])
  for lst in occ.values():
    for x in lst:
      add={k:v for k,v in x['pay'].items() if k>=H2[0]}
      if not add: continue
      n+=1;nid=f'w50-{kind}-{n:02d}'
      while any(b['id']==nid for b in w['base'][kind]): n+=1;nid=f'w50-{kind}-{n:02d}'
      nb={k:v for k,v in x.items() if k!='id'};nb['id']=nid;nb['pay']=add;nb['week']='2026-12-07'
      w['base'][kind].append(nb);newBase[kind].append(nb);report.append(f'new base {nid} {x["label"]} {x["e"]} {round(sum(add.values()),1)}')
m=json.load(open('ext/sale_ext_c.json'));Sx={s['name']:s for s in m['sheets']}
w['loanEnd']['SMO'].update({'bal':round(Sx['SMO']['cells']['BM43']['v'],3),'w':weeks[-1]})
w['loanEnd']['ILT'].update({'w':weeks[-1]})
w['source']=w.get('source','')+' Extended to 27 Dec 2027 by copying her weekly formulas 27 more weeks (7 Dec).'
w['updatedAt']='2026-12-07'
# ---------- entdetail
ed=copy.deepcopy(ED);idxmap={}
for E,x in ed['entities'].items():
  xe=XE['entities'][E]
  for c in x['cats']: x['cats'][c]=ap(x['cats'][c],xe['cats'].get(c,[0]*N))
  for c in set(xe['lines'])|set(x['lines']):
    ls=x['lines'].setdefault(c,[]);occ=collections.defaultdict(list)
    for xl in xe['lines'].get(c,[]): occ[xl['label']].append(xl)
    for l in ls:
      xl=occ[l['label']].pop(0) if occ[l['label']] else None
      l['v']=ap(l['v'],xl['v'] if xl else [0]*N)
    for lst in occ.values():
      for xl in lst:
        if nz(xl['v'][K:]): ls.append({'label':xl['label'],'v':r3(Z+xl['v'][K:])});report.append(f'new ent line {E}/{c}/{xl["label"]}')
    # catch residual: lines must sum to cats
    s=[sum(l['v'][i] for l in ls) for i in range(N)]
    if c in x['cats']:
      res=[a-b for a,b in zip(x['cats'][c],s)]
      if max(abs(v) for v in res[K:])>0.5: report.append(f'WARN {E} {c} lines vs cats H2 {round(max(abs(v) for v in res[K:]),1)}')
# ---------- scen
sc=copy.deepcopy(SC)
def gm(a,b):  # merge dict/list structures: a live(29), b ext(56)
  if isinstance(a,list) and (not a or isinstance(a[0],(int,float))): return ap(a,b if b is not None else [0]*N)
  if isinstance(a,dict):
    out={}
    for k in set(a)|set(b or {}):
      if k in a: out[k]=gm(a[k],(b or {}).get(k))
      else:
        v=b[k]
        if isinstance(v,list) and v and isinstance(v[0],(int,float)):
          if nz(v[K:]): out[k]=r3(Z+v[K:])
        elif isinstance(v,dict):
          z=zfill(v)
          if z: out[k]=z
    return out
  return a
def zfill(v):
  if isinstance(v,list): return r3(Z+v[K:]) if nz(v[K:]) else None
  out={}
  for k,x in v.items():
    z=zfill(x)
    if z: out[k]=z
  return out or None
sc['fc']=gm(SC['fc'],XS['fc'])
for E in set(SC['ent'])|set(XS['ent']):
  a=SC['ent'].get(E);b=XS['ent'].get(E,{'cats':{},'lines':{},'flow':[0]*N})
  if a is None: a={'cats':{},'lines':{},'flow':list(Z)}
  o={'cats':gm(a['cats'],b['cats']),'flow':ap(a['flow'],b['flow']),'lines':{}}
  for c in set(a['lines'])|set(b['lines']):
    occ=collections.defaultdict(list)
    for xl in b['lines'].get(c,[]): occ[xl['label']].append(xl)
    out=[]
    for l in a['lines'].get(c,[]):
      xl=occ[l['label']].pop(0) if occ[l['label']] else None
      out.append({**l,'d':ap(l['d'],xl['d'] if xl else [0]*N)})
    entl=ed['entities'][E]['lines'].get(c,[])
    used=collections.Counter(l['label'] for l in out)
    for lst in occ.values():
      for xl in lst:
        if not nz(xl['d'][K:]): continue
        lab=xl['label'];pos=[i for i,l in enumerate(entl) if l['label']==lab]
        k=used[lab];used[lab]+=1
        i=pos[k] if k<len(pos) else None
        out.append({'i':i,'label':lab,'d':r3(Z+xl['d'][K:])});report.append(f'new scen line {E}/{c}/{lab} i={i}')
    if out: o['lines'][c]=out
  sc['ent'][E]=o
sc['updatedAt']='2026-12-07'
# ---------- src: pad with 0 (green, forecast)
def pad(v):
  if isinstance(v,list) and (not v or isinstance(v[0],(int,float))): return list(v)+[0]*(N-len(v)) if len(v)==K else v
  if isinstance(v,dict): return {k:pad(x) for k,x in v.items()}
  return v
sr=copy.deepcopy(SR);sr['sale']=pad(sr['sale']);sr['nosale']=pad(sr['nosale'])
for p,d in [('weeks',w),('entdetail',ed),('scen',sc),('src',sr)]:
  os.makedirs(f'{O}/{p}',exist_ok=True);json.dump(d,open(f'{O}/{p}/2026-12-07.json','w'),separators=(',',':'),ensure_ascii=False)
json.dump({'baseAdd':baseAdd,'newBase':newBase,'report':report},open('ext/merge_out.json','w'),indent=1,ensure_ascii=False)
print('\n'.join(report[:80]))
print('group eop', [round(x) for x in f['eop'][26:]])
