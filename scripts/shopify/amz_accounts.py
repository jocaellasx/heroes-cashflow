"""16 Dec (Joanna: 'las collections de amazon no están divididas por seller account porque?' → 'haz el 3'):
in the no-sale cases her Amazon file has ONE receipts row per entity, loaded on the main account line (Onco / KG Physio / Boba).
Spread it over the Amazon seller-account lines with the weekly mix of the model's own account lines (her weekly model by account,
the values that adj-herdn-*-cobros-w51 had set to zero). Entity total per week unchanged."""
import json,sys
DB,CASE=sys.argv[1:3]
ACC={'onc':(['Baby Uma','Bumco','Cherish Baby Care','Cradle Star','Onco','Trunki','Beco'],('Onco',0)),
     'kgp':(["Earth's Pearl",'KG Physio','Clever Yellow','Davaon','DogRook','Good Natured','JNW Direct','Premium Care','Theraflow','Oliver James'],('KG Physio',0)),
     'bob':(['Beco','Boba'],('Boba',0))}
X=json.load(open(CASE))['weekly'];W=X['weeks']
for e,(labs,main) in ACC.items():
  p=f'{DB}/items/adj-herdn-{e}-cobros-w51.json';d=json.load(open(p))
  d.setdefault('disabled',{}); assert 'acct16' not in d['disabled']
  d['disabled']['acct16']={'pay':dict(d['pay']),'split':json.loads(json.dumps(d['split'])),'why':'16 Dec: before spreading her Amazon receipts over seller accounts'}
  # final weekly value of the main line from the case run (occurrence index among same labels)
  L=X['entities'][e.upper()]['lines_2027']['cobros'];occ={};F=None
  for l in L:
    k=occ.get(l[0],0);occ[l[0]]=k+1
    if (l[0],k)==main: F=dict(zip(W,l[2]))
  parts=[x for x in d['split'] if x['el'] in labs]
  mainp=[x for x in parts if (x['el'],x['oc'])==main][0]
  moved=0
  for w in W:
    if w<'2026-12-28': continue
    m={id(x):(-x['v'].get(w,0) if x is not mainp else F[w]-x['v'].get(w,0)) for x in parts}
    S=sum(v for v in m.values() if v>0)
    if S<=0.001 or abs(F[w])<0.001: continue
    for x in parts:
      mv=max(m[id(x)],0);nf=F[w]*mv/S
      old=x['v'].get(w,0);nd=round(nf-m[id(x)],3)
      if abs(nd)>0.0005: x['v'][w]=nd
      elif w in x['v']: del x['v'][w]
      if x is not mainp: moved+=nf
  pay={}
  for x in d['split']:
    for w,v in x['v'].items(): pay[w]=round(pay.get(w,0)+v,3)
  d['pay']={w:v for w,v in sorted(pay.items()) if abs(v)>0.0005}
  if d.get('lcpay') is not None: d['lcpay']=dict(d['pay'])
  d['note']=(d.get('note') or '')+f" | 16 Dec (Joanna: collections by seller account): her Amazon receipts spread over the seller-account lines with the weekly mix of the model's own account lines ({round(moved,1)} moved off the main line); entity total unchanged (old values in disabled.acct16)."
  json.dump(d,open(p,'w'));print(e,'moved',round(moved,1))
