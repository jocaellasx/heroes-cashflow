import json,glob,os
D='/tmp/stk/sc/sim/items';ops=[]
def I(i): return json.load(open(f'{D}/{i}.json'))
def W(it): json.dump(it,open(f'{D}/{it["id"]}.json','w'),ensure_ascii=False)
ver=json.load(open('/tmp/stk/sc/ver.json')) if os.path.exists('/tmp/stk/sc/ver.json') else {}
# 1 retag
ids=[os.path.basename(f)[:-5] for f in glob.glob(D+'/adj-dn27-*.json')]+['fund-refi-down-w50']+[os.path.basename(f)[:-5] for f in glob.glob(D+'/ic-mesw-*-dn-w50.json')]
for i in ids:
    it=I(i); assert it.get('hscen')=='harvest',i; it['hscen']='down'; W(it); ops.append({'op':'update','path':'items/'+i,'data':{'hscen':'down'},'_id':i})
# 2 bonus
it=I('w50-exc-14'); it['scen']='sale'; it['hscen']='base'; W(it)
ops.append({'op':'update','path':'items/w50-exc-14','data':{'scen':'sale','hscen':'base','note':'10 Dec (Joanna): retention bonus linked to the sale. Base: paid 22 Feb 2027. Upside: moved to June (w50-exc-14-up). Downside and Amazon bleed-down: no sale, not paid.'},'_id':'w50-exc-14'})
new=[{'id':'w50-exc-14-up','week':'2026-12-07','kind':'exc','cat':'Other','e':'HTL','by':'Claude','scen':'sale','hscen':'up','label':'Performance Bonus HTL 2 (retention, sale) · June (Upside)','pay':{'2027-05-31':-996},
 'note':'10 Dec (Joanna): in the Upside case the sale retention bonuses are paid in June 2027 (after the GoGlobal deal), not 22 Feb.'}]
for k,lab,amt in (('legal','legal costs',700),('dd','due diligence',200),('succ','success fees',1000)):
    new.append({'id':f'w50-exc-gg-{k}','week':'2026-12-07','kind':'exc','cat':'Sanlucar fees','e':'HTL','by':'Claude','scen':'sale','hscen':'up','label':f'GoGlobal deal: {lab}','pay':{'2027-04-26':-amt},
      'note':'10 Dec (Joanna, Crayhill Upside): GoGlobal deal on 1 May 2027 (buys HTL, ILT and SMO). Costs only: legal 700k, due diligence 200k, success fees 1M, paid at closing (week of 26 Apr). Proceeds go to the shareholders, not into this cashflow.'})
for it in new: W(it); ops.append({'op':'set','path':'items/'+it['id'],'data':it,'_id':it['id']})
json.dump(ops,open('/tmp/stk/sc/opsC.json','w'),ensure_ascii=False);print(len(ops))
