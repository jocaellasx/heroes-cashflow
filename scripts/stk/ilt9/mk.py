import json,copy
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db/items/'
a=json.load(open('/tmp/stk/aud_pre_ilt9.json'))['sale_budget'];W=a['W'];L=a['ent']['ILT']['lines']
y27=[i for i,w in enumerate(W) if w>='2027-01-04']
def line(c,lab,oc=0):
  hits=[v for l,v in L[c] if l==lab];return hits[oc]
def tot(v):return sum(v[i] for i in y27)
CL={'Payroll':'payroll','Superannuation':'payroll','Office - Brisbane':'office','Lawry Builds Pty':'other-opex','Tiaic Trust':'other-opex','Other Opex':'other-opex'}
def parts(c,labs,factor,clf):
  out=[]
  for lab in labs:
    v=line(c,lab);vv={W[i]:round(v[i]*factor,3) for i in y27 if abs(v[i]*factor)>=0.0005}
    out.append({'el':lab,'oc':0,'cl':clf(lab),'v':vv})
  return out
# overheads (USD k, budget FY27 HAP vs cash 2027)
sal=['Payroll','Superannuation']; f_sal=177/(-sum(tot(line('opex',l)) for l in sal))
occ=['Lawry Builds Pty','Tiaic Trust','Office - Brisbane']; f_occ=(603-(-sum(tot(line('opex',l)) for l in occ)))/(-sum(tot(line('opex',l)) for l in occ))
oth=['Other Opex']; f_oth=88/(-tot(line('opex','Other Opex')))
P=parts('opex',sal,f_sal,CL.get)+parts('opex',occ,f_occ,CL.get)+parts('opex',oth,f_oth,CL.get)
print('factors',round(f_sal,3),round(f_occ,3),round(f_oth,3))
def mkpay(P):
  p={}
  for x in P:
    for w,v in x['v'].items(): p[w]=round(p.get(w,0)+v,3)
  return p
ov={'id':'adj-ilt-bud27-ovh-w50','week':'2026-12-07','kind':'adj','by':'Claude','e':'ILT','sec':'opex','line':'ilt-bud27-ovh','nline':'Overheads to FY27 budget','label':'Il Tutto (HAP) · overheads up to the FY27 budget, same timing as each line','ccy':'USD','fx':1,'scen':'both','split':P,'pay':mkpay(P),
 'note':"Joanna 9 Dec: ILT overheads were below the FY27 budget (HAP entity, USD k 2027): salaries 1,484 vs payroll+super+VAs 1,307 (+177 on Payroll and Superannuation); 3PL & warehouse 500 + office 103 vs Lawry Builds + Tiaic Trust + Office Brisbane 255 (+348); insurance 60 + professional 22 + audit 6 with no line (+88 on Other Opex). Each line scaled in the same weeks it already pays ('mismo timing que el cashflow'). Redo each roll-forward."}
ov['lcpay']=dict(ov['pay'])
# marketing
mk=[l for l,_ in L['mkt'] if l!='GST']
base=-sum(tot(line('mkt',l)) for l in mk); f_mk=150/base
PM=[]
for lab in mk:
  v=line('mkt',lab);PM.append({'el':lab,'oc':0,'cl':'marketing-other' if lab.startswith('Other') else 'marketing-d2c','v':{W[i]:round(v[i]*f_mk,3) for i in y27 if abs(v[i]*f_mk)>=0.0005}})
mi={'id':'adj-ilt-bud27-mkt-top-w50','week':'2026-12-07','kind':'adj','by':'Claude','e':'ILT','sec':'mkt','line':'ilt-bud27-mkt-top','nline':'Marketing to FY27 budget','label':'Il Tutto (HAP) · marketing up to the FY27 budget, same timing as each line','ccy':'USD','fx':1,'scen':'both','split':PM,'pay':mkpay(PM),
 'note':"Joanna 9 Dec 'metámosle más marketing': ILT 2027 marketing cash (ex GST) %d vs FY27 budget HAP marketing 1,712 + other marketing 76 → +150 spread over every marketing line in the weeks it already pays. Redo each roll-forward."%round(base)}
mi['lcpay']=dict(mi['pay'])
print('mkt base',round(base),'f',round(f_mk,4))
# POs rephase Apr-Dec
it=json.load(open(D+'adj-ilt-newpos-2027-w50.json'))
cogs=[651,867,882,890,821,1189,1111,925,814,857,1077,1221]
C=lambda m:cogs[(m-1)%12]
wt={m:0.3*C(m+4)+0.7*C(m+2) for m in range(1,13)}
lb=line('pos','Live POs - Balance');fd=line('pos','Live POs - Freight & Duty')
mon=lambda w:int(w[5:7])
stock={};itm={}
for i in y27:
  m=mon(W[i]);stock[m]=stock.get(m,0)-lb[i]-fd[i]
for w,v in it['pay'].items():
  if w>='2027-01-04':itm[mon(w)]=itm.get(mon(w),0)-v
model={m:stock[m]-itm.get(m,0) for m in stock}
R=range(4,13);T=sum(stock[m] for m in R);IT=sum(itm.get(m,0) for m in R)
ws=sum(wt[m] for m in R);tgt={m:T*wt[m]/ws for m in R}
raw={m:max(0,tgt[m]-model[m]) for m in R};sc=IT/sum(raw.values());new={m:raw[m]*sc for m in R}
print('month old new stock_old stock_new')
for m in R:print(m,round(itm.get(m,0)),round(new[m]),round(stock[m]),round(model[m]+new[m]))
pay=dict(it['pay'])
for m in R:
  wk=[w for w in pay if w>='2027-01-04' and mon(w)==m];old=sum(-pay[w] for w in wk)
  for w in wk: pay[w]=round(pay[w]*new[m]/old,3) if old else 0
it2=copy.deepcopy(it);it2['pay']=pay;it2['lcpay']=dict(pay)
it2['note']=it['note']+" | 9 Dec (Joanna 'corrige eso', timing): Apr–Dec 2027 rephased, same total, so stock paid each month follows the FY27 budget cost of sales: 30% four months and 70% two months before the sale (peaks before June EOFY and before Black Friday/Christmas); Jan–Mar (placed POs) unchanged."
json.dump([ov,mi,it2],open('/tmp/stk/ilt9/items.json','w'))
for x in (ov,mi,it2): json.dump(x,open(D+x['id']+'.json','w'))
print('ovh',round(sum(ov['pay'].values())),'mkt',round(sum(mi['pay'].values())),'pos tot old',round(sum(it['pay'].values())),'new',round(sum(pay.values())))
