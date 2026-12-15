import json,glob,collections
H=json.load(open('/tmp/up21/her.json'))
B=json.load(open('/tmp/q7/prev/f_.json'))['harvest_budget'];W=B['W']
I='/tmp/q11/sim/items/'
W0='2026-12-28'
def vis(x):
  s=x.get('scen','both');h=x.get('hscen')
  return s in('both','nosale') and (not h or h=='down') and not x.get('lever') and not x.get('gscen') and x.get('week')=='2026-12-14' and x.get('leverOff')!='__'
# Tutti parts sitting on rows (el,oc) per entity/section
tut=collections.defaultdict(collections.Counter)
for f in glob.glob(I+'*.json'):
  x=json.load(open(f))
  if x.get('line') in('onc-tutti-amz-eu','bob-tutti-amz-us','onc-tutti-ppc-eu','bob-tutti-ppc-us','onc-ic-tut-stock-eu','bob-ic-tut-stock-us') and vis(x):
    for s in x['split']:
      for w,v in (s.get('v') or {}).items(): tut[(x['e'],x['sec'],s['el'],int(s.get('oc',0)))][w]+=v
    if not any(s.get('v') for s in x['split']):
      s=x['split'][0]
      for w,v in x['pay'].items(): tut[(x['e'],x['sec'],s['el'],int(s.get('oc',0)))][w]+=v
NEUT={'cobros':None,'mkt':None,'pos':lambda l:not l.startswith('FXPC'),'log':lambda l:l in ('Other','Other 3PL / Warehousing') or l.startswith('ZIEGL')}
def clf(sec,l):
  if sec=='cobros':
    if l in('Collections D2C','(-) Returns'): return 'd2c-collections'
    if l in('B2B - Forecast AR','BOOTS001 The Boots Company Ltd','KANGU001 Kangura','TARGE001 Target.com','WALMA002 Wal Mart Stores, Inc.','BABYL001 Babylist',"KOHLS002 Kohl's Dropship",'Other AR','Other (not split in the model)'): return 'b2b-collections'
    return 'amz-collections'
  if sec=='mkt': return 'marketing-amz' if 'PPC' in l else 'marketing-d2c'
  if sec=='log': return 'logistics'
  return {'Live POs - Deposit':'live-pos-deposit','Live POs - Balance':'live-pos-balance','Live POs - Freight & Duty':'live-pos-freight','Closed POs - Freight & Duty':'closed-pos-freight-duty','New POs - Deposit':'new-pos-deposit','New POs - Deposit Uplift':'new-pos-deposit','New POs - Balance':'new-pos-balance','New POs - Balance Uplift':'new-pos-balance','New POs - Freight & Duty':'new-pos-freight-duty'}.get(l,'other')
MAP={'ONC':{'Amazon receipts (net of Amazon fees)':('cobros','Onco'),'Opening receivables collected':('cobros','Onco'),'DTC receipts':('cobros','Collections D2C'),'B2B receipts':('cobros','B2B - Forecast AR'),'Amazon PPC':('mkt','Amazon PPC - USD'),'DTC marketing':('mkt','D2C Marketing'),'B2B marketing':('mkt','D2C Marketing'),'DTC & B2B fulfilment and commissions':('log','Other')},
     'KGP':{'Amazon receipts (net of Amazon fees)':('cobros','KG Physio'),'Opening receivables collected':('cobros','KG Physio'),'Amazon PPC':('mkt','Amazon PPC - USD')},
     'BOB':{'Amazon receipts (net of Amazon fees)':('cobros','Boba'),'Opening receivables collected':('cobros','Boba'),'DTC receipts':('cobros','Other (not split in the model)'),'B2B receipts':('cobros','Other AR'),'Amazon PPC':('mkt','Amazon PPC - USD'),'DTC marketing':('mkt','D2C Marketing'),'B2B marketing':('mkt','D2C Marketing'),'DTC & B2B fulfilment and commissions':('log','Other 3PL / Warehousing')}}
for k in ['Live POs - Balance','Live POs - Freight & Duty','New POs - Deposit','New POs - Balance','New POs - Freight & Duty']:
  for e in MAP: MAP[e][k]=('pos',k)
NOTE=("15 Dec (Joanna: 'el downside me gustaría que siguiera esta assumption… el cashflow es por legal entity'): Downside, and Base/Upside without the Nexxus sale, Onco/KG Physio/Boba "
 "from the week of 28 Dec 2026 = Joanna's file 'Amazon brands Top 20 SKUs weekly cash for cashflow' (all brands of the entity except Tutti; receipts net of Amazon fees, DSO Amazon 14/DTC 3/B2B 50 days, opening receivables collected in Jan). "
 "The entity's own collections, PPC and D2C marketing, PO payments (Live/Closed/New POs, deposits, balances, freight & duty) and D2C/B2B fulfilment are replaced by the file; Tutti Amazon EU/US (collections, PPC, stock) and Flexport rows stay. 15 Dec 16:25 Joanna: 'en este cashflow 3pl iba por separado y pc3 fulfillment de amazon se deduce del payout' → the entity's 3PL rows (AMZ Prep, Hive, Ziegler, Yunige, J+R, Jairus, ATC) stay from the model; only the 'Other' / 'Other 3PL / Warehousing' row takes her D2C/B2B fulfilment line; Ziegler (road freight + import duties, NetSuite 500162/500156) is taken out as it is already in the POs' Freight & Duty. Opex, VAT and interest stay from the model. /tmp/q7s/herdn.py")
tot={}
for e in ['ONC','KGP','BOB']:
  L=B['ent'][e]['lines']
  for sec in ['cobros','mkt','pos','log']:
    rows=collections.defaultdict(dict); occ=collections.Counter()
    for l,v in L[sec]:
      oc=occ[l]; occ[l]+=1
      sel=NEUT[sec]
      if sel and not sel(l): continue
      for j,w in enumerate(W):
        if w<W0: continue
        x=v[j]-tut[(e,sec,l,oc)].get(w,0)
        if abs(x)>=0.0005: rows[(l,oc)][w]=rows[(l,oc)].get(w,0)-x
    for k,(s2,l) in MAP[e].items():
      if s2!=sec: continue
      for w,x in H[e][k].items():
        if abs(x)>=0.0005: rows[(l,0)][w]=rows[(l,0)].get(w,0)+x
    sp=[];pay=collections.Counter()
    for (l,oc),d in rows.items():
      d={w:round(x,3) for w,x in d.items() if abs(x)>=0.0005}
      if d: sp.append({'el':l,'oc':oc,'cl':clf(sec,l),'v':d})
      for w,x in d.items(): pay[w]+=x
    it={'week':'2026-12-14','kind':'adj','e':e,'ccy':'USD','fx':1,'scen':'nosale','hscen':'down','id':f'adj-herdn-{e.lower()}-{sec}-w51','by':'Claude','sec':sec,'line':'herdn','nline':"Joanna's Amazon brands file (top 20 SKUs)",'label':f"{e} · Downside / no sale: own brands from Joanna's top-20 SKUs weekly cash file",'split':sp,'pay':{w:round(x,3) for w,x in sorted(pay.items())},'note':NOTE}
    json.dump(it,open(I+it['id']+'.json','w')); tot[(e,sec)]=round(sum(pay.values()))
print(tot, sum(tot.values()))
