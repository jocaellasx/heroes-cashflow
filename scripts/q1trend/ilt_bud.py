# Joanna 17 Dec 09:51: "IL tutto Q1 me lo pones al nivel del budget en el base y el upside y solo mueves 300k al resto del año de baby bunting"
# Base/Upside (hscen nodown): ILT collections 4 Jan-29 Mar 2027 = FY27 budget Jan-Mar net revenue x cash/revenue ratio 1.004 - Baby Bunting move already in the case (adj-ilt-bbmove-w51).
# Gap goes on the Jan-Feb weeks (4 Jan-22 Feb, Joanna's 13-week forecast); March already follows the budget. Fulfilment and marketing scaled by the same factor (variable costs). Purchases unchanged (placed POs).
import json,shutil,sys,os
R=os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
casedir,src,dst=sys.argv[1],sys.argv[2],sys.argv[3]
a=os.path.realpath(dst);root=os.path.realpath(R+'/data')
if not a.startswith(root+os.sep) or 'candidate' not in os.path.basename(a): raise SystemExit('refusing '+dst)
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src,dst)
eb=json.load(open(R+'/inputs/ebe/ebe27.json'))
d=json.load(open(casedir+'/case_Base_NexxusOff.json'))['weekly'];w=d['weeks'];B=d['entities']['ILT']['blocks']
K=1.004;bb=float(os.environ.get("BBUSD","196.056"))
q1=[x for x in w if '2027-01-04'<=x<='2027-03-29'];jf=[x for x in w if '2027-01-04'<=x<='2027-02-22']
cur=sum(B['cobros'][w.index(x)] for x in q1);tgt=sum(eb['ILT']['rev'][:3])*K-bb
jfc=sum(B['cobros'][w.index(x)] for x in jf);f=1+(tgt-cur)/jfc
SPL={'cobros':[{"el":"Collections D2C","oc":0,"cl":"d2c-collections","sh":0.6},{"el":"B2B - Forecast AR","oc":0,"cl":"b2b-collections","sh":0.4}],'log':[{"el":"CRL Pick & Pack","oc":0,"cl":"ilt-fulfilment","sh":1}],'mkt':[{"el":"SEM Media Costs","oc":0,"cl":"marketing-d2c","sh":1}]}
note=(f"Joanna 17 Dec 09:51 ('IL tutto Q1 me lo pones al nivel del budget en el base y el upside y solo mueves 300k al resto del año de baby bunting'): Base and Upside, Il Tutto Q1 2027 collections "
      f"(4 Jan-29 Mar) = FY27 budget Jan-Mar net revenue {sum(eb['ILT']['rev'][:3]):.0f} USD k x cash/revenue {K} - Baby Bunting moved ({bb:.0f} USD k) = {tgt:.0f}, was {cur:.0f}. "
      f"Gap {tgt-cur:.0f} on the Jan-Feb weeks (her 13-week forecast) = factor {f:.3f}; March already on budget. Fulfilment and marketing scaled by the same factor. Purchases unchanged (placed POs); GST on the extra sales not added to the BAS (~10%).")
out=[];summ={'cur':round(cur),'tgt':round(tgt),'f':round(f,4)}
for sec in ('cobros','log','mkt'):
  pay={x:round((f-1)*B[sec][w.index(x)],3) for x in jf if abs(B[sec][w.index(x)])>1e-9}
  it={"by":"Claude","ccy":"USD","e":"ILT","fx":1,"id":f"adj-ilt-q1bud-{sec}-w51","kind":"adj","hscen":"nodown","scen":"both",
      "label":f"Il Tutto · Q1 2027 at FY27 budget, Base/Upside ({sec})","line":"q1bud-ilt","nline":f"Il Tutto · Q1 2027 at budget ({sec})",
      "note":note,"pay":pay,"lcpay":dict(pay),"sec":sec,"split":SPL[sec],"week":"2026-12-14"}
  json.dump(it,open(f'{dst}/items/{it["id"]}.json','w'),ensure_ascii=False);out.append({"path":"items/"+it["id"],"data":it,"base":None})
  summ[sec]=round(sum(pay.values()),1)
json.dump(out,open(R+'/page/load_w51_q1bud.json','w'),ensure_ascii=False)
print(json.dumps(summ))
