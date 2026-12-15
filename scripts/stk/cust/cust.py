import json,os,sys,datetime as dt,openpyxl,collections
DB=sys.argv[1]; BX='/tmp/bcust/b2b.xlsx'
W0=dt.date(2026,12,7); NW=56; W=[(W0+dt.timedelta(7*i)).isoformat() for i in range(NW)]
ED=json.load(open(f'{DB}/entdetail/2026-12-07.json'))['entities']['TUT']['lines']['cobros']
items=[json.load(open(f'{DB}/items/'+f)) for f in os.listdir(f'{DB}/items')]
L=[list(l['v'])+[0]*(NW-len(l['v'])) for l in ED]
for it in items:
  el=it.get('eline')
  if it.get('week')!='2026-12-07' or it.get('e')!='TUT' or not el or el.get('cat')!='cobros': continue
  if it.get('mode')=='set':
    for w,v in (it.get('set') or {}).items():
      if w in W: L[el['idx']][W.index(w)]=v
labs=[l['label'] for l in ED]
TERMS={'ARGOS':13,'COSTC':13,'DUNEL':8,'SHOPD':8,'ASDAS':8,'HALFO':8,'NEXTP':6,'BOOTS':6,'ROBER':5,'WAYFA':1,'TESCO':1}
lt=lambda lab:TERMS.get(lab[:5],4)
scope=list(range(8,len(labs)))
MAP={'TUT - Retail Key Independents':28,'TUT - Boots':13,'TUT - Smyths Toys':8,'TUT - Retail Independents':32,'TUT - John Lewis':18,
 'TUT - Export ROW':10,'TUT - Wayfair (UK)':22,'TUT - Dunelm':15,'TUT - Shop Direct (Very)':16,'TUT - Export AU - BBU':10,'TUT - Argos':12,
 'TUT - Costco':17,'TUT - Next':19,'TUT - Export EU':11,'TUT - Export US':9,'TUT - Asda':14,'TUT - Ebebek':10,'TUT - Export AU':10,'TUT - Robert Dyas':20}
FXG=1.2991/1.342630597
BT={'Argos':13,'Costco':13,'Dunelm':8,'Shop Direct':8,'Asda':8,'Next':6,'Boots':6,'Robert Dyas':5,'Wayfair':1}
def bterm(n):
  for k,v in BT.items():
    if k in n: return v
  return 4
ws=openpyxl.load_workbook(BX,data_only=True)['Semanal USD']
bw=[d.date().isoformat() for d in list(ws.iter_rows(min_row=4,max_row=4,values_only=True))[0][8:] if d]
bud=collections.defaultdict(lambda:[0.0]*NW); sale=collections.defaultdict(lambda:[0.0]*NW)  # sale: by line, at the sale week (for flat ratio)
for r in ws.iter_rows(min_row=5,values_only=True):
  if not isinstance(r[0],int): continue
  rid,brand,ch,grp,cli,reg,ent=r[:7]
  if ch!='B2B' or 'XIAMEN' in ent: continue
  gbp=ent.startswith('TUTTI FRUTTI')
  if brand=='Tutti Bambini':
    if ent.startswith('HEROES AUSTRALIA'): continue
    ix=MAP[cli]
  elif brand=='iL Tutto' and gbp: ix=32
  else: continue
  print('row',rid,cli,ent[:20],reg)
  vals=[float(x or 0) for x in r[8:8+len(bw)]]; vals[0]=0
  lag=bterm(cli); mult=1.0 if (reg in ('ROW','EU','US') or 'Ebebek' in cli) else (1.1 if reg=='AU' else 1.2)
  assert lag==lt(labs[ix]) or ix==10, (cli,lag,labs[ix])
  for j,v in enumerate(vals):
    i=W.index(bw[j])+lag
    if i<NW: bud[ix][i]+=v*mult*(FXG if gbp else 1)/1000; sale[ix][i]+=(v*mult*FXG/1000, W.index(bw[j]))[0]*0  # placeholder
    if i<NW: sale[(ix,i)]  # noop
json.dump({'W':W,'labs':labs,'L':L,'bud':{k:v for k,v in bud.items() if isinstance(k,int)}},open('/tmp/stk/cust/bud.json','w'))
sw=W.index('2027-01-04'); delta={}
for ix in scope:
  d=[0.0]*NW
  for i in range(sw+lt(labs[ix]),NW): d[i]=bud[ix][i]-L[ix][i] if isinstance(bud.get(ix),list) else -L[ix][i]
  delta[ix]=d
tot=[sum(delta[ix][i] for ix in scope) for i in range(NW)]
it=json.load(open(f'{DB}/items/adj-bud27-tut-b2b-w50.json'))
cur=[float(it['pay'].get(w,0)) for w in W]
print('max diff vs current item',max(abs(a-b) for a,b in zip(tot,cur)), 'sum new',round(sum(tot)),'sum cur',round(sum(cur)))
for ix in scope:
  s=sum(delta[ix][i] for i in range(NW))
  print(ix,labs[ix][:35],'model27',round(sum(L[ix][sw:])),'budget',round(sum(bud[ix]) if ix in bud else 0),'delta',round(s))
json.dump({'delta':{str(k):v for k,v in delta.items()}},open('/tmp/stk/cust/delta.json','w'))
