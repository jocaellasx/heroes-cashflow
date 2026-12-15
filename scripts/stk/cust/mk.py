import json,sys,datetime as dt
DB=sys.argv[1]
b=json.load(open('bud.json'));W=b['W'];labs=b['labs'];L=b['L'];bud={int(k):v for k,v in b['bud'].items()}
dl={int(k):v for k,v in json.load(open('delta.json'))['delta'].items()}
BM=json.load(open('/tmp/stk/bud_mon.json'));R=[BM['TUT']['a26'][m]/BM['TUT']['bu'][m] for m in range(12)]
I=lambda i:json.load(open(f'{DB}/items/{i}.json'))
def occ(ix):
  return sum(1 for j in range(ix) if labs[j]==labs[ix])
def r(w):
  s=(dt.date.fromisoformat(w)-dt.timedelta(42)).isoformat()
  return 1.0 if s<'2027-01-01' else R[int(s[5:7])-1]
out=[]
for iid,fn in (('adj-bud27-tut-b2b-w50',lambda ix,i:dl[ix][i]),('adj-flat27-tut-b2b-w50',lambda ix,i:(bud.get(ix,[0]*56)[i])*(r(W[i])-1))):
  it=I(iid); parts=[]; pay={}
  for ix in range(8,len(labs)):
    if ix==33: continue   # TUT- ILT: already removed by adj-tut-ic-ilt-tutau-cost-w50 (HAP buys direct)
    v={W[i]:round(fn(ix,i),4) for i in range(56) if abs(fn(ix,i))>=0.00005}
    if not v: continue
    for w,x in v.items(): pay[w]=pay.get(w,0)+x
    parts.append({'el':labs[ix],'oc':occ(ix),'cl':'b2b-collections','v':v})
  T=sum(abs(sum(p['v'].values())) for p in parts)
  for p in parts: p['sh']=round(sum(p['v'].values())/sum(pay.values()),6)
  old=sum(float(x) for x in it['pay'].values()); new=sum(pay.values())
  print(iid,'old',round(old,1),'new',round(new,1),'diff',round(new-old,1),'parts',len(parts))
  if iid.startswith('adj-flat'):
    oldw={w:float(x) for w,x in it['pay'].items()}
    print('  max week diff flat',max(abs(pay.get(w,0)-oldw.get(w,0)) for w in set(pay)|set(oldw)))
  pay={w:round(x,4) for w,x in sorted(pay.items())}
  upd={'pay':pay,'lcpay':dict(pay),'split':parts,'note':it['note']+" | 8 Dec v2 (Joanna 'el budget 2027 es POR CLIENTE'): each original customer line now gets its own budget customer (Key Independents→Key Indie, Retail Independents + iL Tutto Independents UK→Other Indies, Ebebek/Export ROW→Export ROW, Export US (Boba)→Export US, others 1:1), collected on its terms; model lines with no budget customer (Tesco, Ireland, small dropship lines, VAT lines, second Shop Direct line) go to 0 from their first budget week. TUT- ILT is left out because adj-tut-ic-ilt-tutau-cost-w50 already removes it (it was being removed twice, −3.2M in 2027)."}
  if iid.startswith('adj-flat'): upd['note']=it['note']+" | 8 Dec v2: per customer line (budget customer × (2026/2027 ratio − 1)), same total."
  out.append((iid,upd))
json.dump(out,open('upd.json','w'))
