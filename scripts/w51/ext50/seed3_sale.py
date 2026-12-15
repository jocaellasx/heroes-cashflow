import json,re
E=json.load(open('wk50/ext/sale/ent.json')); W=json.load(open('wk50/ext/sale/wk50.json')); X=json.load(open('wk50/ext/sale/exctax.json'))
weeks=W['weeks']; N=56
def g(d,*names):
  for n in names:
    for gr in d['groups']:
      if gr['label']==n: return gr['v'][:N]
  return None
add=lambda a,b:[x+y for x,y in zip(a,b)]
sub=lambda a,b:[x-y for x,y in zip(a,b)]
Z=[0.0]*N
AGG={'Total Collections','Total Direct Sales Collections','Total D2C Sales','Collections D2C','Total Opex','Total Payments','OpFCF','Total FCF','Total Cash Flow','Amazon Lending Closing Balance','Shopify Loan Closing Balance','Paid Search Total'}
def cat(l):
  if l in AGG: return None
  if re.search(r'Marketing',l): return 'mkt'
  if re.search(r'Trade Payments',l): return 'pos'
  if re.search(r'Fulfil|3PL|Office / Warehouse',l): return 'log'
  if re.search(r'Interest',l): return 'int'
  if re.search(r'Tax|VAT',l): return 'tax'
  if re.search(r'Payroll|Software|Systems|Professional|Insurance|Other Opex|Office & T&E',l): return 'opex'
  if re.search(r'Collection|Sales|Nationals|Independents|Export',l): return 'cobros'
  if re.search(r'Upstream|Downstream',l): return 'ic'
  return None
r=lambda a:[round(x,2) for x in a]
out={}
for e,d in E.items():
  flow=sub(d['eop'][:N],d['bop'][:N])
  c={}
  c['cobros']=g(d,'Total Collections') or Z
  c['mkt']=g(d,'Total Marketing') or Z
  c['pos']=g(d,'Net Trade Payments','Total Trade Payments') or Z
  c['log']=Z
  for gr in d['groups']:
    if cat(gr['label'])=='log': c['log']=add(c['log'],gr['v'][:N])
  c['opex']=g(d,'Total Opex') or Z
  c['int']=g(d,'Total Interest') or Z
  c['tax']=g(d,'Total Tax','Total VAT') or Z
  op=g(d,'OpFCF'); fcf=g(d,'Total FCF')
  s=Z
  for k in c: s=add(s,c[k])
  c['oth']=sub(op,s)
  c['one']=sub(fcf,op)
  c['ic']=sub(flow,fcf)
  cf=W['forecast']['entities'][e]['flow']
  tot=Z
  for k in c: tot=add(tot,c[k])
  print(e,'chk',round(max(abs(a-b) for a,b in zip(tot,cf)),2),{k:round(sum(v[:13])) for k,v in c.items()})
  lines={}
  for gr in d['groups']:
    k=cat(gr['label'])
    if not k: continue
    src=gr.get('lines') or []
    if not src: src=[{'label':gr['label'],'v':gr['v']}]
    for l in src:
      v=l['v'][:N]
      if max(abs(x) for x in v)<0.5: continue
      lines.setdefault(k,[]).append({'label':l['label'],'v':r(v)})
  for k in lines:
    if k not in c: continue
    res=sub(c[k],[sum(l['v'][i] for l in lines[k]) for i in range(N)])
    if k=='cobros' and max(abs(x) for x in res)>=0.5:
      for gr in d['groups']:
        if gr['label']=='Total D2C Sales' and gr.get('lines'):
          for l in gr['lines']: lines[k].append({'label':l['label'],'v':r(l['v'][:N])})
      res=sub(c[k],[sum(l['v'][i] for l in lines[k]) for i in range(N)])
    if max(abs(x) for x in res)>=0.5: lines[k].append({'label':'Other (not split in the model)','v':r(res)})
  out[e]={'cats':{k:r(v) for k,v in c.items()},'lines':lines,'ccy':d.get('ccy'),'fx':d.get('fx')}
json.dump({'weekId':'2026-12-07','entities':out},open('wk50/ext/sale/entdetail.json','w'),separators=(',',':'))
# items
items=[];base={'exc':[],'tax':[]}
for kind,arr in (('exc',X['exc']),('tax',X['tax'])):
  for i,it in enumerate(arr):
    pay={weeks[k]:round(v,3) for k,v in enumerate(it['v'][:N]) if abs(v)>=0.0005}
    o={'id':f'{kind}-{i+1:02d}','week':'2026-12-07','kind':kind,'label':it['label'],'cat':it.get('cat') or ('Impuestos' if kind=='tax' else 'Other'),'e':it['e'],'pay':pay}
    if kind=='tax': o['paid']=bool(it.get('tick'))
    base[kind].append(o); items.append(o)
json.dump(base,open('wk50/ext/sale/base.json','w'),separators=(',',':'))
json.dump(items,open('wk50/ext/sale/items.json','w'),separators=(',',':'))
import os;print(os.path.getsize('wk50/ext/sale/entdetail.json'),len(items))
print([ (i['label'],i['e'],i.get('paid')) for i in base['tax']])
