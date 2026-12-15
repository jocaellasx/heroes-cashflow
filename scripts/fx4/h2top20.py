import json,collections,datetime as dt
I='sim/items/'
X=json.load(open('f_.json'))['harvest_budget'];W=X['W']
H2=[w for w in W if w>='2027-07-05']
S={'ONC':.39,'KGP':.66,'BOB':.56}
SV={'ONC':[.67,.64,.59,.57,.54,.53],'KGP':[.82,.79,.76,.75,.74,.73],'BOB':[.80,.77,.71,.70,.68,.67]}
fm=lambda e,w:SV[e][int(w[5:7])-7]
TUT={'ONC':['adj-onc-tutti-amz-eu-w51','adj-dn27-onc-tutti-amz-eu-w51','adj-onc-tutti-ppc-eu-w51','adj-dn27-onc-tutti-ppc-eu-w51','adj-onc-ic-tut-stock-eu-w51'],
     'KGP':[],'BOB':['adj-bob-tutti-amz-us-w51','adj-dn27-bob-tutti-amz-us-w51','adj-bob-tutti-ppc-us-w51','adj-dn27-bob-tutti-ppc-us-w51','adj-bob-ic-tut-stock-us-w51']}
CL={'New POs - Balance':'new-pos-balance','New POs - Freight & Duty':'new-pos-freight-duty'}
def occ(L):
    c=collections.Counter();r=[]
    for l in L: r.append((l[0],c[l[0]],l[1]));c[l[0]]+=1
    return r
out={}
NOTE=("15 Dec (Joanna: 'Q1 las POs que ya tenemos, Q2 tenemos stock así que seguimos vendiendo todos los SKUs, a partir de H2 compramos solo el top 20 SKUs y vendemos solo el top 20'): "
 "Downside (and Base/Upside with Nexxus off), from the week of 5 Jul 2027 Onco/KG Physio/Boba Amazon-brand sales, PPC, logistics and purchases (New POs balance + freight & duty, Flexport drawdowns and their repayments +12 weeks) "
 "are bought only for the top 20 SKUs (share of demand at cost from the NetSuite stock ledger: ONC 39%, KGP 66%, BOB 56%); sales, PPC and logistics = top 20 SKUs plus the other SKUs only while their own stock (31 Oct stock + placed POs) lasts, SKU by SKU at their 14-month pace (/tmp/amz20/a.py): share of demand served Jul→Dec ONC 67→53%, KGP 82→73%, BOB 80→67%. Tutti Amazon EU/US (sold by Onco/Boba), its PPC and its stock purchases are not touched; B2B lines not touched. "
 "The other SKUs' stock left at end-June is not sold in H2.")
for e,s in S.items():
    E=X['ent'][e];lo=e.lower()
    tut=collections.defaultdict(float)
    for iid in TUT[e]:
        d=json.load(open(I+iid+'.json'))
        for sp in d['split']:
            vv=sp['v'] if 'v' in sp else {w:x*sp.get('sh',1) for w,x in d['pay'].items()}
            for w,v in vv.items(): tut[(sp['el'],sp['oc'],w)]+=v
    def els(t): return {(s_['el'],s_['oc']):s_['cl'] for s_ in json.load(open(I+f'adj-dn27-{lo}-amz25-{t}-w51.json'))['split']}
    items={}
    for t,cat in [('cobros','cobros'),('mkt','mkt'),('log','log')]:
        ok=els(t);sp=[];pay={}
        for n,o,v in occ(E['lines'][cat]):
            if (n,o) not in ok and not (t=='mkt' and n=='D2C Marketing'): continue
            cl=ok.get((n,o),'d2c-marketing')
            vv={}
            for w in H2:
                x=(v[W.index(w)]-tut.get((n,o,w),0))*(fm(e,w)-1)
                if abs(x)>=0.0005: vv[w]=round(x,3)
            if vv:
                sp.append({'el':n,'oc':o,'cl':cl,'v':vv})
                for w,a in vv.items(): pay[w]=round(pay.get(w,0)+a,3)
        items[t]=(sp,pay)
    sp=[];pay={}
    for n,o,v in occ(E['lines']['pos']):
        if n in CL:
            vv={w:round((v[W.index(w)]-tut.get((n,o,w),0))*(s-1),3) for w in H2}
            vv={w:a for w,a in vv.items() if abs(a)>=0.0005}
            if vv: sp.append({'el':n,'oc':o,'cl':CL[n],'v':vv})
        if n=='FXPC Drawdown':
            dv={w:round(v[W.index(w)]*(s-1),3) for w in H2 if abs(v[W.index(w)])>0.01}
            rv={}
            for w,a in dv.items():
                r=(dt.date.fromisoformat(w)+dt.timedelta(days=84)).isoformat()
                if r in W: rv[r]=round(rv.get(r,0)-a,3)
            if dv: sp.append({'el':'FXPC Drawdown','oc':0,'cl':'pos','v':dv})
            if rv: sp.append({'el':'FXPC Repayment','oc':0,'cl':'pos','v':rv})
    for x in sp:
        for w,a in x['v'].items(): pay[w]=round(pay.get(w,0)+a,3)
    items['pos']=(sp,pay)
    base=json.load(open(I+f'adj-dn27-{lo}-amz25-cobros-w51.json'))
    LAB={'cobros':'H2 2027 Amazon sales: top 20 SKUs + the rest only while their stock lasts','mkt':'H2 2027 PPC follows the top-20-SKU sales','log':'H2 2027 logistics follow the top-20-SKU sales','pos':'H2 2027 purchases only for the top 20 SKUs'}
    SEC={'cobros':'cobros','mkt':'mkt','log':'log','pos':'pos'}
    out[e]={}
    for t,(sp,pay) in items.items():
        it={k:base[k] for k in ('week','kind','e','ccy','fx','scen','hscen')}
        it.update(id=f'adj-h2top20-{lo}-{t}-w51',by='Claude',sec=SEC[t],line='h2top20',nline='Amazon top 20 SKUs H2 2027',label=f'{e} · {LAB[t]}',split=sp,pay=pay,note=NOTE)
        json.dump(it,open(I+it['id']+'.json','w'),indent=1);out[e][t]=round(sum(pay.values()))
print(json.dumps(out))
