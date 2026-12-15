# Rebuild the reversal items of her model intercompany sweeps for WK51 (Joanna 8 Dec rule), per view
import json,collections
W=json.load(open('/tmp/w51/sim51/weeks/2026-12-14.json'))['weeks']
NM={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba','SMO':'Snuggle Me (HUS)','ILT':'Il Tutto (HAP)','TUT':'Tutti Bambini'}
its=json.load(open('/tmp/w51/s/items51.json'))
old=[i for i in its if i['kind']=='ic' and str(i.get('ovr','')).startswith('sw|')]
its=[i for i in its if i not in old]
new=[]
for view,f in (('sale','/tmp/w51/out/sale/entdetail.json'),('nosale','/tmp/w51/out/nos/entdetail.json')):
  ed=json.load(open(f))['entities'];res=collections.defaultdict(float)
  for e,d in ed.items():
    if e=='HTL': continue
    for j,v in enumerate(d['cats'].get('ic',[])):
      if abs(v)<0.5: continue
      fr,to=(e,'HTL') if v<0 else ('HTL',e);iso=W[j]
      new.append({"id":f"ic-ovr-{e.lower()}-{'htl' if v<0 else 'in'}-{iso.replace('-','')}-{view}-w51","week":"2026-12-14","kind":"ic","from":to,"to":fr,"e":to,"ccy":"USD","lc":round(abs(v),3),"fx":1,
        "pay":{iso:round(abs(v),3)},"ovr":f"sw|{fr}|{to}|{iso}","label":f"Forecast sweep removed: {NM.get(fr,fr)} → {NM.get(to,to)}, week of {iso}",
        "note":"Joanna 8 Dec: her model intercompany sweeps are ignored; month-end sweeps are modelled by Claude (keep entity minimum, TUT never sweeps). Rebuilt on the WK51 model.","by":"Claude","scen":view})
  # check HTL mirror
  h=ed['HTL']['cats'].get('ic',[0]*len(W));s=[sum(ed[e]['cats'].get('ic',[0]*len(W))[j] for e in ed if e!='HTL') for j in range(len(W))]
  print(view,'HTL+others max',round(max(abs(h[j]+s[j]) for j in range(len(W))),2),'items',sum(1 for x in new if x['scen']==view),'total',round(sum(x['lc'] for x in new if x['scen']==view)))
its+=new
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
print('removed',len(old),'added',len(new))
