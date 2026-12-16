# Joanna 16 Dec: Downside Q1 2027 (4 Jan-29 Mar) = Q1 2026 actual x (Jul-Oct 2026 / Jul-Oct 2025) revenue (Portfolio Dashboard actuals, GBP);
# + Baby Bunting 300k AUD moved from Q1 to Apr-Dec 2027 (Richard), all cases.
import json,shutil,sys,os
R=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
src,dst=sys.argv[1],sys.argv[2]
def _safe_dst(dst):
  # only ever (re)creates a NEW candidate copy under data/; refuses anything else (never the live db, never outside the repo)
  a=os.path.realpath(dst);root=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','data'))
  if not a.startswith(root+os.sep) or not os.path.basename(a).startswith('wk') or 'candidate' not in os.path.basename(a):
    raise SystemExit('refusing to write '+dst+': destination must be data/wk*candidate*_db')
_safe_dst(dst)
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src,dst)
eb=json.load(open(os.environ.get('EBE27',R+'/inputs/ebe/ebe27.json')))
d=json.load(open(R+'/baseline/wk51_candidate7_no3pl/case_Downside.json'))
w=d['weekly']['weeks'];E=d['weekly']['entities']
rows={r['k']:r['v'] for r in d['ebitda_to_cash']['rows']};cols=d['ebitda_to_cash']['ents']
q1=[x for x in w if '2027-01-04'<=x<='2027-03-29'];iy=[i for i,x in enumerate(w) if x.startswith('2027')]
A={'TUT':6816.0,'ILT':3392.0,'SMO':2727.0}  # SMO: Joanna 16 Dec 14:53 'déjalo como la tendencia de 2026 en octubre' (2025 drop exaggerated by the lounger loss) = Jul-Oct 2026 actual monthly average x 3  # GBP k, Q1-26 actual x YoY Jul-Oct (backtest/data/pd2026)
FX=1.2935
SPL={'TUT':{'cobros':[{"el":"Tutti.com","oc":0,"cl":"d2c-collections","sh":1}],'log':[{"cl":"tut-fulfilment","el":"Fulfilment","oc":0,"sh":1}],'mkt':[{"el":"Marketing - Meta","oc":0,"cl":"marketing-d2c","sh":1}]},
     'ILT':{'cobros':[{"el":"Collections D2C","oc":0,"cl":"d2c-collections","sh":1}],'log':[{"el":"CRL Pick & Pack","oc":0,"cl":"ilt-fulfilment","sh":1}],'mkt':[{"el":"SEM Media Costs","oc":0,"cl":"marketing-d2c","sh":1}]},
     'SMO':{'cobros':[{"cl":"amz-collections","el":"Snuggle Me Organic","oc":0,"sh":1}],'log':[{"el":"FEDEX003 FedEx Corporation","oc":0,"cl":"smo-fulfilment","sh":1}],'mkt':[{"el":"Amazon PPC - USD","oc":0,"cl":"marketing-amz","sh":1}]}}
NAME={'TUT':'Tutti Bambini','ILT':'Il Tutto','SMO':'Snuggle Me'}
out=[]
def item(id_,e,sec,pay,label,note,line,hscen=None,scen='nosale'):
  it={"by":"Claude","ccy":"USD","e":e,"fx":1,"id":id_,"kind":"adj","label":label,"line":line,"nline":label,"note":note,
      "pay":pay,"lcpay":dict(pay),"scen":scen,"sec":sec,"split":SPL[e][sec] if e in SPL else None,"week":"2026-12-14"}
  if hscen: it["hscen"]=hscen
  json.dump(it,open(f'{dst}/items/{id_}.json','w'),ensure_ascii=False); out.append(it)
summ={}
for e,a in A.items():
  j=cols.index(e); B=E[e]['blocks']
  rev=sum(eb[e]['rev'])*(1+rows['fx'][j]/rows['eb0'][j])+rows['u.rev'][j]
  k=sum(B['cobros'][i] for i in iy)/rev
  qc=sum(B['cobros'][w.index(x)] for x in q1); tgt=a*FX*k; f=tgt/qc
  summ[e]=dict(k=round(k,3),q1=round(qc,1),target=round(tgt,1),f=round(f,4))
  note=(("SMO: Joanna 16 Dec 14:53, 2026 trend as of October, not vs 2025 (lounger loss distorts 2025): Q1 2027 = Jul-Oct 2026 actual average 909k GBP/month x 3. " if e=='SMO' else "")+f"Joanna 16 Dec ('el primer trimestre no es budget… tiene que seguir el trend de 2026, y el trend no puede ser el forecast'; card: Q1 2026 x tendencia jul-oct). "
        f"Q1 2027 net revenue = Q1 2026 actual x (Jul-Oct 2026 / Jul-Oct 2025 actual), Portfolio Dashboard GBP = {a:.0f}k GBP; x {FX} x cash/revenue ratio of this case FY27 ({k:.3f}) = {tgt:.0f} USD k "
        f"vs {qc:.0f} before -> factor {f:.3f} on every week 4 Jan-29 Mar 2027 (collections; fulfilment and marketing scaled by the same factor as variable costs). Purchases unchanged (placed POs).")
  for sec in ('cobros','log','mkt'):
    pay={x:round((f-1)*B[sec][w.index(x)],3) for x in q1 if abs(B[sec][w.index(x)])>1e-9}
    item(f'adj-dn27-{e.lower()}-q1trend-{sec}-w51',e,sec,pay,f"{NAME[e]} · Q1 2027 at the real 2026 trend ({sec}, Downside)",note,f'q1trend-{e.lower()}',hscen='down')
  summ[e].update({sec:round(sum(v for v in out[-3+i]['pay'].values()),1) for i,sec in enumerate(('cobros','log','mkt'))})
# Baby Bunting move
ed=json.load(open(f'{src}/entdetail/2026-12-14.json'))['entities']['ILT']
bb=[l for l in ed['lines']['cobros'] if l['label']=='B2B- Baby Bunting Forecast'][0]['v']
ew=ed.get('weeks') or w[:len(bb)]
amt=300*0.65352
qv={x:bb[i] for i,x in enumerate(ew) if '2027-01-04'<=x<='2027-03-29' and bb[i]>0}
lv={x:bb[i] for i,x in enumerate(ew) if '2027-04-05'<=x<='2027-12-27' and bb[i]>0}
pay={x:round(-amt*v/sum(qv.values()),3) for x,v in qv.items()}
for x,v in lv.items(): pay[x]=round(pay.get(x,0)+amt*v/sum(lv.values()),3)
SPL['ILT']['bb']=[{"el":"B2B- Baby Bunting Forecast","oc":0,"cl":"b2b-collections","sh":1}]
it={"by":"Claude","ccy":"USD","e":"ILT","fx":1,"id":"adj-ilt-bbmove-w51","kind":"adj","label":"Il Tutto · Baby Bunting 300k AUD moved from Q1 to Apr-Dec 2027 (Richard)","line":"ilt-bbmove","nline":"Baby Bunting moved from Q1","note":"Joanna 16 Dec: Richard says ~300k of Baby Bunting moves from Q1 to later in the year. Read as 300k AUD (=196 USD k at 0.65352); taken pro rata from the Baby Bunting forecast weeks Jan-Mar 2027 and added pro rata to its Apr-Dec weeks. All cases.","pay":pay,"lcpay":dict(pay),"scen":"both","sec":"cobros","split":SPL['ILT']['bb'],"week":"2026-12-14"}
json.dump(it,open(f'{dst}/items/adj-ilt-bbmove-w51.json','w'),ensure_ascii=False); out.append(it)
summ['BB']={'q1':round(sum(v for x,v in pay.items() if x<'2027-04-05'),1),'later':round(sum(v for x,v in pay.items() if x>='2027-04-05'),1),'weeks_q1':len(qv),'weeks_later':len(lv)}
json.dump(out,open(R+'/packs/q1trend_items.json','w'),ensure_ascii=False,indent=0)
print(json.dumps(summ,indent=1))
