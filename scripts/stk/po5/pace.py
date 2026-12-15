import json,collections
F={'ONC':{'05':191,'06':264,'07':405,'08':669,'09':361,'10':485,'11':416,'12':332},
   'KGP':{'05':433,'06':457,'07':216,'08':455,'09':330,'10':263,'11':292,'12':354},
   'BOB':{'05':76,'06':129,'07':276,'08':84,'09':98,'10':201,'11':44,'12':55}}
a=json.load(open('/tmp/stk/aud.json'));n=a['nosale_budget'];W=n['W']
names={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'};items=[]
S='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
for e in F:
  cur=collections.defaultdict(float)
  for l,arr in n['ent'][e]['lines']['pos']:
    if 'POs' in l and 'Freight' not in l:
      for w,x in zip(W,arr): cur[w[:7]]-=(x or 0)
  v={};tot=0
  for mm,t in F[e].items():
    m='2027-'+mm; gap=t-cur[m]
    if gap<=0: continue
    ws=[w for w in W if w[:7]==m]
    for w in ws: v[w]=round(-gap/len(ws),3)
    tot+=gap
  print(e,{m:round(cur['2027-'+m]) for m in F[e]},'add',round(tot))
  it={"by":"Claude","ccy":"USD","e":e,"fx":1,"id":f"adj-nos27-{e.lower()}-pace26-w50","kind":"adj","sec":"pos","scen":"nosale","week":"2026-12-07",
   "label":f"{names[e]} · no sale: May–Dec 2027 purchases at the 2026 pace (same month 2026, Fox Finance)","line":f"{e.lower()}-pace26","nline":"Purchases at 2026 pace",
   "note":"Joanna 9 Dec 'métele lo mismo que 2026': in the no-sale view, product PO payments (deposit + balance, excl. freight & duty) May–Dec 2027 topped up to what the entity paid in the same month of 2026 (Fox Finance deposits+balances by paid/due date, USD). Months already above 2026 left as they are. Spread evenly over the weeks of each month, booked on New POs - Balance. Stock ledger (31 Oct) shows only ~31% of stock with <=6 months cover, so the fast movers must be re-bought.",
   "pay":v,"split":[{"cl":"new-pos-balance","el":"New POs - Balance","oc":0,"v":v}]}
  items.append(it); json.dump(it,open(S+it['id']+'.json','w'))
json.dump(items,open('/tmp/stk/po5/pace_items.json','w'))
