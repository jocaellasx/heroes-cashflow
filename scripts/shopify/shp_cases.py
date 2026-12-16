"""16 Dec (Joanna: 'las devoluciones de shopify ... se tienen que recalcular'):
ILT Shopify loan repaid at 17.5% of ILT D2C collections OF EACH CASE (after the 1.6 ILT budget cut);
SMO Shopify Capital 1 repayment scaled by case D2C / Base D2C (Downside, Upside).
Inputs: case outputs with weekly D2C lines (hook pub_hook_lines), db dir. Output: changed item JSONs into OUT."""
import json,sys,os,copy
CASEDIR,DB,OUT=sys.argv[1:4]
os.makedirs(OUT,exist_ok=True)
def line(c,e,lab_re):
  import re
  d=json.load(open(f'{CASEDIR}/case_{c}.json'))['weekly'];W=d['weeks'];tot=[0]*len(W)
  for k,ls in d['entities'][e]['lines_2027'].items():
    for l in ls:
      if len(l)>2 and l[2] and re.search(lab_re,l[0]):tot=[a+b for a,b in zip(tot,l[2])]
  return W,tot
def apply(it,rcv):
  sh=it['shp'];sh['rcv']=rcv;lc={rcv:+sh['aud']};owed=sh['aud']+sh['fee']
  for w in sorted(sh['d2c']):
    if w<=rcv or owed<=1e-6:continue
    r=min(owed,sh['pct']*sh['d2c'][w])
    if r>0: lc[w]=-round(r*1000)/1000;owed-=r
  it['lcpay']=lc;fx=float(it['fx']);it['pay']={w:round(v*fx*1000)/1000 for w,v in lc.items()};return it,owed
base=json.load(open(f'{DB}/items/fund-shopify-ilt-w51.json'));fx=float(base['fx'])
res={}
for c,idd,hs in [('Base_NexxusOff','fund-shopify-ilt-w51','nodown'),('Downside','fund-shopify-ilt-down-w51','down')]:
  W,v=line(c,'ILT',r'^Collections D2C$')
  it=copy.deepcopy(base);it['id']=idd;it['hscen']=hs
  it.setdefault('disabled',{})
  if idd=='fund-shopify-ilt-w51': it['disabled']['shp16']={'d2c':base['shp']['d2c'],'pay':base['pay'],'lcpay':base.get('lcpay')}
  it['shp']['d2c']={w:round(x/fx,3) for w,x in zip(W,v) if w>='2027-01-04'}
  it,owed=apply(it,base['shp']['rcv'])
  it['note']=(base.get('note') or '')+f" | 16 Dec (Joanna): repayments recalculated at 17.5% of ILT D2C of the {'Downside' if hs=='down' else 'Base/Upside'} case after the ILT budget cut (one item per case)."
  if hs=='down': it.pop('disabled',None)
  res[idd]=(sum(it['pay'].values()),owed)
  json.dump(it,open(f'{OUT}/{idd}.json','w'))
# SMO Shopify Capital 1: delta item per case = her line x (case D2C / Base D2C - 1)
Wb,b=line('Base_NexxusOff','SMO',r'Organic|Evergreen')
_,rep=line('Base_NexxusOff','SMO',r'^Shopify Capital 1 Repayment$')
for c,idd,hs in [('Downside','adj-smo-shopcap-down-w51','down'),('Upside_NexxusOff','adj-smo-shopcap-up-w51','up')]:
  _,v=line(c,'SMO',r'Organic|Evergreen')
  pay={}
  for w,bb,vv,r in zip(Wb,b,v,rep):
    if w>='2027-01-04' and bb>0 and r:
      d=r*(vv/bb-1)
      if abs(d)>0.0005: pay[w]=round(d,3)
  it={'id':idd,'week':'2026-12-14','kind':'adj','e':'SMO','ccy':'USD','fx':'1','by':'Claude','scen':'nosale' if hs=='down' else 'sale','hscen':hs,
      'label':f"Snuggle Me · Shopify Capital 1 repayment follows the {'Downside' if hs=='down' else 'Upside'} D2C sales",
      'note':"16 Dec (Joanna: devoluciones de Shopify se tienen que recalcular): her repayment line × (case D2C ÷ Base D2C − 1), week by week; the loan balance not repaid in 2027 is paid after Dec 2027.",
      'sec':'pos','pay':pay,'split':[{'el':'Shopify Capital 1 Repayment','oc':0,'cl':'pos','v':pay}]}
  json.dump(it,open(f'{OUT}/{idd}.json','w'));res[idd]=(sum(pay.values()),None)
print(json.dumps(res,indent=1))
