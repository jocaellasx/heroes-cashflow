"""16 Dec 15:10 (Joanna: 'cuando añado el shopify loan se descuenta de cobros futuros de dtc... ahora el descuento es el 22.5% de los cobros no el 17.5%'):
ILT Shopify loan repaid at 22.5% of ILT D2C collections INCL. GST (Collections D2C x 1.1) of each case, from the week after receipt.
Args: CASEDIR (run with weekly lines hook) SRC_DB DST_DB"""
import json,sys,os,shutil,copy
CASEDIR,SRC,DST=sys.argv[1:4]
def _safe_dst(dst):
  # only ever (re)creates a NEW candidate copy under data/; refuses anything else (never the live db, never outside the repo)
  a=os.path.realpath(dst);root=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','data'))
  if not a.startswith(root+os.sep) or not os.path.basename(a).startswith('wk') or 'candidate' not in os.path.basename(a):
    raise SystemExit('refusing to write '+dst+': destination must be data/wk*candidate*_db')
_safe_dst(DST)
if os.path.exists(DST): shutil.rmtree(DST)
shutil.copytree(SRC,DST)
def d2c(c):
  d=json.load(open(f'{CASEDIR}/case_{c}.json'))['weekly'];W=d['weeks']
  l=[x for x in d['entities']['ILT']['lines_2027']['cobros'] if x[0]=='Collections D2C'][0][2]
  return W,l
def apply(it):
  sh=it['shp'];rcv=sh['rcv'];lc={rcv:+sh['aud']};owed=sh['aud']+sh['fee']
  for w in sorted(sh['d2c']):
    if w<=rcv or owed<=1e-6:continue
    r=min(owed,sh['pct']*sh['d2c'][w])
    if r>0: lc[w]=-round(r*1000)/1000;owed-=r
  it['lcpay']=lc;fx=float(it['fx']);it['pay']={w:round(v*fx*1000)/1000 for w,v in lc.items()};return owed
res={}
for c,idd in [('Base_NexxusOff','fund-shopify-ilt-w51'),('Downside','fund-shopify-ilt-down-w51')]:
  p=f'{DST}/items/{idd}.json';it=json.load(open(p));fx=float(it['fx'])
  it.setdefault('disabled',{})['shp225']={'pct':it['shp']['pct'],'d2c':it['shp']['d2c'],'pay':it['pay'],'lcpay':it.get('lcpay')}
  W,v=d2c(c)
  it['shp']['pct']=0.225
  it['shp']['d2c']={w:round(x*1.1/fx,3) for w,x in zip(W,v) if w>='2027-01-04'}
  owed=apply(it)
  it['label']=f"Shopify loan Il Tutto, AUD 3M (week of 4 Jan 2027) + AUD 222k fixed fee, repaid at 22.5% of D2C collections incl. GST"
  it['note']=(it.get('note') or '')+" | 16 Dec 15:10 (Joanna: 'ahora el descuento es el 22.5% de los cobros no el 17.5%'): Shopify keeps 22.5% of iL Tutto D2C collections INCL. GST (Collections D2C x 1.1) of this case, every week from the week after the loan is received, until AUD 3,222k is repaid; recalculated on the model of 16 Dec (Q1 at 2026 trend)."
  json.dump(it,open(p,'w'),ensure_ascii=False)
  rp=[(w,x) for w,x in it['pay'].items() if x<0]
  res[idd]=dict(repaid_usd=round(-sum(x for w,x in rp),1),weeks=len(rp),last=max(w for w,x in rp),owed_aud=round(owed,1),
                old_repaid=round(-sum(x for x in it['disabled']['shp225']['pay'].values() if x<0),1),old_last=max(w for w,x in it['disabled']['shp225']['pay'].items() if x<0))
print(json.dumps(res,indent=1))
