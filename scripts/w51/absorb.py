# adj-bud27-tut-b2b replaces the model B2B forecast with the FY27 budget (v = budget - model). Keep final = budget when the model line moved.
import json,collections
o=json.load(open('/tmp/ffa/sim3/entdetail/2026-12-07.json'))['entities']['TUT']['lines']['cobros']
n=json.load(open('/tmp/w51/out/sale/entdetail.json'))['entities']['TUT']['lines']['cobros']
Wo=json.load(open('/tmp/ffa/sim3/weeks/2026-12-07.json'))['weeks'];Wn=json.load(open('/tmp/w51/sim51/weeks/2026-12-14.json'))['weeks']
fx=1.2991
def find(ls,lab,oc):
  k=0
  for l in ls:
    if l['label']==lab:
      if k==oc: return l
      k+=1
its=json.load(open('/tmp/w51/s/items51.json'));by={i['id']:i for i in its}
setw=collections.defaultdict(set)
for i in its:
  if i['id'].startswith('eset-tut-cobros'): setw[i['eline']['label']]|=set(i.get('set') or {})
x=by['adj-bud27-tut-b2b-w51'];tot=0;rep=[]
for p in x['split']:
  lo=find(o,p['el'],p.get('oc',0));ln=find(n,p['el'],p.get('oc',0))
  if lo is None or ln is None: rep.append(('MISSING',p['el']));continue
  d=0
  for w in list(p['v']):
    if w in setw[p['el']] or w not in Wn: continue
    dv=(lo['v'][Wo.index(w)]-ln['v'][Wn.index(w)])  # entdetail lines are USD k
    if abs(dv)>1e-6: p['v'][w]=round(p['v'][w]+dv,3);d+=dv
  if abs(d)>1: rep.append((p['el'][:40],round(d,1)))
  tot+=d
x['pay']={}
for p in x['split']:
  for w,v in p['v'].items(): x['pay'][w]=round(x['pay'].get(w,0)+v,3)
x['note']=x['note']+' | WK51 (14 Dec): parts re-based on the WK51 model forecast so each line still lands on the budget (model moved with the 14 Dec Open AR).'
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
print(rep,'total',round(tot,1))
