import json,os,sys,datetime as dt,copy
DB=sys.argv[1]; OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
BM=json.load(open('/tmp/stk/bud_mon.json'))
W0=dt.date(2026,12,7); W=[(W0+dt.timedelta(7*i)).isoformat() for i in range(56)]
F27='2027-01-04'
def sh(w,k): return (dt.date.fromisoformat(w)-dt.timedelta(7*k)).isoformat()
R={b:[BM[b]['a26'][m]/BM[b]['bu'][m] for m in range(12)] for b in BM}
pct={b:{k:-sum(BM[b][k+'_bu'])/sum(BM[b]['bu']) for k in ('cogs','mkt','ful')} for b in BM}
print(json.dumps(pct,indent=0)); print({b:round(sum(BM[b]['a26'])/sum(BM[b]['bu']),3) for b in BM})
def r(b,s):
  if s<'2027-01-01': return 1.0
  return R[b][int(s[5:7])-1]
I=lambda i:json.load(open(f'{DB}/items/{i}.json'))
SALES={'adj-bud27-tut-dtc-w50':('TUT',0,1.152,'dtc'),'adj-bud27-tut-b2b-w50':('TUT',6,1.15,'b2b'),
 'adj-bud27-ilt-dtc-w50':('ILT',0,1.075,'dtc'),'adj-bud27-ilt-b2b-w50':('ILT',4,1.1,'b2b'),
 'adj-bud27-smo-dtc-w50':('SMO',0,0.975,'dtc'),'adj-bud27-smo-b2b-w50':('SMO',4,1.0,'b2b'),'adj-bud27-smo-amz-w50':('SMO',2,0.616,'amz')}
out=[]; dnet={b:{} for b in BM}; amzcash={}
def mk(parent,suffix,pay,label,note,split=None):
  it=copy.deepcopy(parent)
  for k in ('budget','replaced','set','rule','eline','mode','val','lc','w','purchases','financed','from'): it.pop(k,None)
  it['id']=f"adj-flat27-{suffix}-w50"; it['gscen']='flat'; it['by']='Claude'; it['ccy']='USD'; it['fx']=1
  it['pay']={w:round(v,3) for w,v in sorted(pay.items()) if abs(v)>=0.0005}; it['lcpay']=dict(it['pay'])
  it['label']=label; it['note']=note
  if split is not None: it['split']=split
  out.append(it); return it
for iid,(b,lag,mult,ch) in SALES.items():
  p=I(iid); pay={}
  for w in W:
    if w<F27: continue
    bud=p['budget'].get(w,0); rep=p['replaced'].get(w,0); cur=p['pay'].get(w,0)
    d=bud*r(b,sh(w,lag))-rep-cur
    if abs(d)<1e-6: continue
    pay[w]=d; s=sh(w,lag)
    dnet[b][s]=dnet[b].get(s,0)+d/mult
    if ch=='amz': amzcash[w]=amzcash.get(w,0)+d
  ent={'TUT':'Tutti Bambini','ILT':'Il Tutto','SMO':'Snuggle Me'}[b]
  mk(p,iid[10:-4],pay,f"{ent} · 2027 sales flat on 2026 ({ch.upper()}), no-growth view",
     f"No-growth view only (Joanna 8 Dec, card 'Ventas 2027 = 2026 (flat)'): 2027 {ch.upper()} sales at the 2026 level instead of the FY27 budget. Budget cash of each week × (2026 net revenue ÷ 2027 budget net revenue) of the brand in the month of the sale (Budget 2027 file, monthly a26 vs budget), same payment terms. Goes into the same lines as the budget line.")
# variable costs on the net sales change
for b,ent in (('TUT','Tutti Bambini'),('ILT','Il Tutto'),('SMO','Snuggle Me')):
  mkt={};log={};stk={}
  for s,dn in dnet[b].items():
    w=max(s,F27)
    mkt[w]=mkt.get(w,0)-pct[b]['mkt']*dn; log[w]=log.get(w,0)-pct[b]['ful']*dn
    if True:
      ws=max(sh(s,8),F27); stk[ws]=stk.get(ws,0)-pct[b]['cogs']*dn
  pm=I(f'adj-bud27-{b.lower()}-mkt-w50'); pl=I(f'adj-bud27-{b.lower()}-log-w50')
  mk(pm,f'{b.lower()}-mkt',mkt,f"{ent} · marketing on the 2027 flat sales, no-growth view",f"No-growth view only: marketing moves with the sales change of the flat view × budget marketing % of net revenue of the brand ({pct[b]['mkt']*100:.1f}%), week of the sale.")
  mk(pl,f'{b.lower()}-log',log,f"{ent} · fulfilment on the 2027 flat sales, no-growth view",f"No-growth view only: fulfilment moves with the sales change of the flat view × budget fulfilment % of net revenue of the brand ({pct[b]['ful']*100:.1f}%), week of the sale.")

  if b in ('TUT','ILT'):
    ps=I(f'adj-{b.lower()}-newpos-2027-w50')
    mk(ps,f'{b.lower()}-stock',stk,f"{ent} · stock purchases on the 2027 flat sales, no-growth view",f"No-growth view only (Joanna 8 Dec: trade payments must also fall without growth): {ent} buys less stock: sales change × budget COGS % of net revenue ({pct[b]['cogs']*100:.1f}%), paid 8 weeks before the sale. Into the same New POs line.")
  if b=='SMO':
    ps=I('adj-bud27-smo-stock-w50')
    mk(ps,'smo-stock',stk,"Snuggle Me · stock purchases on the 2027 flat sales, no-growth view",f"No-growth view only: SMO buys less stock: sales change × budget COGS % ({pct[b]['cogs']*100:.1f}%), 8 weeks before the sale. Same rule for TUT and ILT.")
# Tutti Amazon US/EU payouts and PPC (budget-based items): scale to 2026 with the Tutti ratio
for iid in ['adj-bob-tutti-amz-us-w50','adj-onc-tutti-amz-eu-w50','adj-tut-tutti-amz-us-w50','adj-tut-tutti-amz-eu-w50','adj-bob-tutti-ppc-us-w50','adj-onc-tutti-ppc-eu-w50','adj-tut-tutti-ppc-us-w50','adj-tut-tutti-ppc-eu-w50']:
  p=I(iid); lag=2 if '-amz-' in iid else 0
  pay={w:v*(r('TUT',sh(w,lag))-1) for w,v in p['pay'].items() if w>=F27}
  mk(p,iid[4:-4],pay,p['label'].split(' · ')[0]+" · "+("Tutti Amazon payouts" if '-amz-' in iid else "Tutti Amazon PPC")+" at the 2026 level, no-growth view",
     "No-growth view only: the budget-based Tutti Amazon US/EU line scaled to 2026 (Tutti 2026 net revenue ÷ 2027 budget, month of the sale).")
for it in out: json.dump(it,open(f"{OUT}/{it['id']}.json",'w'))
tot={}
for it in out: tot[it['e']]=tot.get(it['e'],0)+sum(it['pay'].values()); print(it['id'],it.get('scen'),round(sum(it['pay'].values())))
print({k:round(v) for k,v in tot.items()})
