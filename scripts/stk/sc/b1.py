import json,os,copy
D='db/items'; OUT='out'
def I(i): return json.load(open(f'{D}/{i}.json'))
def W(it): json.dump(it,open(f'{D}/{it["id"]}.json','w'),ensure_ascii=False); json.dump(it,open(f'{OUT}/{it["id"]}.json','w'),ensure_ascii=False)
SH={'ONC':0.40483486861118023,'BOB':0.35027685777355144,'KGP':0.24488827361526838}
ENTN={'ONC':'Onco Group','BOB':'Boba','KGP':'KG Physio'}
BASE=[('2027-02-01',2500),('2027-03-01',3000),('2027-03-29',3250)]
UP=[('2027-01-04',2500),('2027-02-01',3000),('2027-03-01',3250)]
NOTE_B="10 Dec (Crayhill liquidity cases, Joanna/Duncan): BASE case Nexxus schedule 2.5M 1 Feb, 3M 1 Mar, 3.25M 1 Apr (week of 29 Mar), 0.5M holdback after 1 year (Feb 2028, outside the horizon). Total 9.25M split by entity as in the Nexxus tab."
NOTE_U="10 Dec (Crayhill liquidity cases): UPSIDE case Nexxus schedule 2.5M 7 Jan (week of 4 Jan), 3M 1 Feb, 3.25M 1 Mar, 0.5M holdback after 1 year (Jan 2028, outside the horizon). Total 9.25M split by entity as in the Nexxus tab."
for e,pid,hid in (('ONC','w50-exc-20','w50-exc-21'),('BOB','w50-exc-22','w50-exc-23'),('KGP','w50-exc-24','w50-exc-25')):
  p=I(pid); p.setdefault('disabled',{})['pay_before_10dec']=p['pay']
  p['pay']={w:round(a*SH[e],3) for w,a in BASE}; p['hscen']='base'
  p['nxt']['pays']=[{'amt':a,'w':w} for w,a in BASE]; p['nxt']['hbW']='2028-01-31'
  p['label']=f"Nexxus proceeds, {ENTN[e]}: 3 payments (Base case)"; p['note']=p.get('note','')+' | '+NOTE_B; W(p)
  h=I(hid); h.setdefault('disabled',{})['pay_before_10dec']=h['pay']; h['pay']={}; h['nxt']['hbW']='2028-01-31'
  h['label']=f"Nexxus holdback 0.5M, after 1 year (2028, outside the horizon), {ENTN[e]}"; h['note']=h.get('note','')+' | '+NOTE_B; W(h)
  u={'id':f'w50-exc-up-{e.lower()}','week':'2026-12-07','kind':'exc','cat':'Nexxus proceeds','e':e,'by':'Claude','hscen':'up','scen':'sale',
     'label':f"Nexxus proceeds, {ENTN[e]}: 3 payments (Upside case)",'pay':{w:round(a*SH[e],3) for w,a in UP},'note':NOTE_U}
  W(u)
# neutralise Nexxus-linked sweeps of the old schedule (rebuilt per case)
kill=[f'ic-swk-{e}-{d}' for e in ('onc','bob','kgp') for d in ('2027-01-11','2027-02-01','2027-02-22')]+[f'ic-hb-{e}-2027-12-27' for e in ('onc','bob','kgp')]+['ic-close-kgp-2027-05-17']
kill+=[f[:-5] for f in os.listdir(D) if f.startswith(('ic-mesw-onc-2027','ic-mesw-kgp-2027','ic-mesw-bob-2027')) and f.endswith('-sale-w50.json')]
for k in kill:
  it=I(k)
  if not it.get('pay'): continue
  it.setdefault('disabled',{})['pay']=it['pay']; it['pay']={}; it['label']=it['label']+' (replaced 10 Dec by the Base/Upside case sweeps)'; W(it)
# refi
W({'id':'fund-refi-base-w50','week':'2026-12-07','kind':'fund','cat':'Bank loan','e':'HTL','by':'Claude','scen':'sale','paid':False,
   'label':'Refinancing, cash proceeds 25M (Base and Upside)','pay':{'2027-03-29':25000},
   'note':'10 Dec (Crayhill cases): refi 1 April 2027, 25M cash proceeds. Terms (lender, fees, interest, repayments, what it refinances) not yet known: cash in only.'})
W({'id':'fund-refi-down-w50','week':'2026-12-07','kind':'fund','cat':'Bank loan','e':'HTL','by':'Claude','scen':'nosale','hscen':'harvest','paid':False,
   'label':'Refinancing, cash proceeds 20M (Downside)','pay':{'2027-04-26':20000},
   'note':'10 Dec (Crayhill cases): Downside refi 1 May 2027 (week of 26 Apr), 20M cash proceeds. Terms not yet known: cash in only.'})
# downside: TUT and SMO sales at 2026 level (from the no-growth items), Tutti Amazon US/EU too
src=['tut-b2b','tut-dtc','tut-log','tut-mkt','tut-stock','smo-amz','smo-b2b','smo-dtc','smo-log','smo-mkt','smo-stock','bob-tutti-amz-us','bob-tutti-ppc-us','onc-tutti-amz-eu','onc-tutti-ppc-eu']
for s in src:
  p=I(f'adj-flat27-{s}-w50'); n=copy.deepcopy(p); n.pop('gscen',None); n.pop('updatedAt',None)
  n['id']=f'adj-dn27-{s}-w50'; n['scen']='nosale'; n['hscen']='harvest'; n['by']='Claude'
  n['label']=n['label'].replace('no-growth view','Downside').replace('No-growth view','Downside')
  n['note']='10 Dec (Crayhill Downside): TB and SMO 2027 sales at the 2026 level instead of the FY27 budget (copy of the old no-growth item '+p['id']+'). | '+n.get('note','')
  W(n)
v=I('adj-bud27-tut-vat-w50'); n=copy.deepcopy(v); n.pop('gscen',None); n.pop('updatedAt',None); n['id']='adj-dn27-tut-vat-w50'; n['scen']='nosale'; n['hscen']='harvest'
n['pay']={w:-x for w,x in v['pay'].items()}; n['lcpay']=dict(n['pay'])
for sp in n.get('split') or []:
  if 'v' in sp: sp['v']={w:-x for w,x in sp['v'].items()}
n['label']='Tutti Bambini · UK VAT back to the 2026 sales level (Downside)'; n['note']='10 Dec (Crayhill Downside): sales at the 2026 level, so the extra VAT on budget growth (adj-bud27-tut-vat-w50) is reversed.'
W(n)
print(len(os.listdir(OUT)))
