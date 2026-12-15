import json,datetime as dt
cob={'ONC':12598,'KGP':7930,'BOB':6894}; pos={'ONC':2862,'KGP':1990,'BOB':2293}
ratio={'ONC':0.62,'KGP':0.61,'BOB':0.56}; cover={'ONC':6.4,'KGP':7.7,'BOB':8.6}; fd={'ONC':0.23,'KGP':0.32,'BOB':0.32}
names={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'}
def mon(y,m):
  d=dt.date(y,m,1)
  while d.weekday()!=0: d+=dt.timedelta(1)
  return d
items=[];summ={}
for e in cob:
  mc=ratio[e]*cob[e]/12; rel=(cover[e]-4)*mc; target=12*mc-rel; extra=target-pos[e]
  po=extra/(1+fd[e]); per=po/9
  p={};f={}
  for m in range(2,11):
    o=mon(2027,m); b=o+dt.timedelta(weeks=8); a=b+dt.timedelta(weeks=4)
    for d,v,t in ((o,-0.3*per,p),(b,-0.7*per,p),(a,-fd[e]*per,f)):
      k=d.isoformat(); t[k]=round(t.get(k,0)+v,3)
  summ[e]=dict(monthlyCOGS=round(mc),release=round(rel),target=round(target),existing=pos[e],extra=round(extra),po=round(po),fd=round(sum(f.values())))
  base=f"Joanna 8 Dec: 'en el escenario sin venta tienes que alargar las POs, depósitos y freight nuevos'. Her model only planned New POs while a sale was expected, so in no-sale 2027 {names[e]} bought {pos[e]/1000:.1f}M against a cost of sales of {12*mc/1000:.1f}M. Cost of sales 2027 = {int(ratio[e]*100)}% of the dashboard 2027 collections (NetSuite P&L Jan-Oct 2026: COGS / (gross revenue - discounts - FBA)). Stock cover {cover[e]} months at Nov 2026 (stock ledger) run down to 4 months during 2027 (release {rel/1000:.1f}M). Target 2027 purchases {target/1000:.1f}M - already in the model {pos[e]/1000:.1f}M = extra {extra/1000:.2f}M. Orders placed monthly Feb-Oct 2027 (equal), 30% deposit at order, 70% balance 8 weeks later, freight & duty {int(fd[e]*100)}% of PO value 4 weeks after the balance (ratio from her Live POs). No Flexport financing (line withdrawn). No-sale view only."
  sp={'id':f'adj-nos27-{e.lower()}-newpos-w50','week':'2026-12-07','kind':'adj','by':'Claude','e':e,'sec':'pos','line':f'nos27-{e.lower()}-newpos','nline':'New POs 2027 (no sale)','label':f'{names[e]} · New POs 2027 if there is no sale (deposit and balance)','ccy':'USD','fx':1,'scen':'nosale','pay':p,'lcpay':p,'note':base,'split':[{'el':'New POs - Balance','oc':0,'cl':'new-pos-balance','sh':1}]}
  sf={'id':f'adj-nos27-{e.lower()}-newpos-fd-w50','week':'2026-12-07','kind':'adj','by':'Claude','e':e,'sec':'pos','line':f'nos27-{e.lower()}-newpos-fd','nline':'New POs 2027 freight & duty (no sale)','label':f'{names[e]} · New POs 2027 if there is no sale (freight & duty)','ccy':'USD','fx':1,'scen':'nosale','pay':f,'lcpay':f,'note':base,'split':[{'el':'New POs - Freight & Duty','oc':0,'cl':'new-pos-freight-duty','sh':1}]}
  items+=[sp,sf]
json.dump(items,open('items.json','w'),indent=0)
print(json.dumps(summ,indent=0))
