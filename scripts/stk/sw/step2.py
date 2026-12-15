import json,math
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db'
a=json.load(open('/tmp/stk/aud.json'));W=a['sale_budget']['W']
ME=[i for i in range(56) if i==55 or W[i+1][:7]!=W[i][:7]]
MIN={'ILT':200,'SMO':250,'ONC':200,'KGP':200,'BOB':200}
FX={'ILT':('AUD',0.6584)}
NM={'SMO':'Snuggle Me (HUS)','ONC':'Onco','KGP':'KG Physio','BOB':'Boba','ILT':'Il Tutto (HAP)'}
def plan(y,mn,fx):
    y=list(y);pays={}
    for i in ME:
        x=min(y[i:])-mn
        lc=math.floor(x/fx/10)*10 if x>0 else 0
        if lc>=10:
            usd=round(lc*fx,3);pays[W[i]]=(lc,usd)
            for j in range(i,56): y[j]-=usd
    return pays,y
items=[];summ={}
for vw,ents,scen in [('sale_budget',['ILT','SMO'],None),('nosale_budget',['ONC','KGP','BOB'],'nosale')]:
    for E in ents:
        ccy,fx=FX.get(E,('USD',1))
        p,y=plan(a[vw]['ent'][E]['eop'],MIN[E],fx)
        summ[(vw,E)]=(p,round(min(y)),round(y[-1]))
        for iso,(lc,usd) in p.items():
            sid=f"ic-mesw-{E.lower()}-{iso}-w50"
            it={'id':sid,'week':'2026-12-07','kind':'ic','from':E,'to':'HTL','e':E,'ccy':ccy,'fx':fx,'lc':lc,'pay':{iso:usd},'src':'mesw','label':f"{NM[E]} → HTL month-end sweep, {ccy} {lc:,.0f}k",'note':f"Joanna 8 Dec: month-end sweeps from every entity except TUT, only what keeps the entity at or above its minimum ({MIN[E]}k USD) in every later week. Recalculate at each roll-forward.",'by':'Claude'}
            if scen: it['scen']=scen
            items.append(it)
# check ILT/SMO same in both views
for E in ['ILT','SMO']:
    p2,_=plan(a['nosale_budget']['ent'][E]['eop'],MIN[E],FX.get(E,('USD',1))[1]); print(E,'same both views',p2==summ[('sale_budget',E)][0])
for k,(p,m,e) in summ.items(): print(k,{w:v[0] for w,v in p.items()},'min after',m,'end',e,'total',round(sum(v[1] for v in p.values())))
for it in items: json.dump(it,open(f"{D}/items/{it['id']}.json",'w'))
json.dump(items,open('/tmp/stk/sw/step2_items.json','w'));print(len(items))
