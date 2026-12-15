import json,collections,datetime as dt
I='/tmp/t20/sim/items/'
X=json.load(open('/tmp/t20/e1.json'))['harvest_budget'];W=X['W']
H2=[w for w in W if w>='2027-07-05']
K={'ONC':.39,'KGP':.435,'BOB':.58}
TOP={'ONC':.39,'KGP':.66,'BOB':.56}
SV={'ONC':[.82,.79,.75,.72,.68,.66],'KGP':[.89,.86,.83,.80,.79,.77],'BOB':[.86,.85,.84,.82,.79,.78]}
fm=lambda e,w:SV[e][int(w[5:7])-7]
TUT={'ONC':['adj-onc-tutti-amz-eu-w51','adj-dn27-onc-tutti-amz-eu-w51','adj-onc-tutti-ppc-eu-w51','adj-dn27-onc-tutti-ppc-eu-w51','adj-onc-ic-tut-stock-eu-w51'],
     'KGP':[],'BOB':['adj-bob-tutti-amz-us-w51','adj-dn27-bob-tutti-amz-us-w51','adj-bob-tutti-ppc-us-w51','adj-dn27-bob-tutti-ppc-us-w51','adj-bob-ic-tut-stock-us-w51']}
CL={'New POs - Balance':'new-pos-balance','New POs - Freight & Duty':'new-pos-freight-duty'}
def occ(L):
    c=collections.Counter();r=[]
    for l in L: r.append((l[0],c[l[0]],l[1]));c[l[0]]+=1
    return r
NOTE=("15 Dec (Joanna: 'Q1 las POs que ya tenemos, Q2 tenemos stock así que seguimos vendiendo todos los SKUs, a partir de H2 compramos solo el top 20 SKUs y vendemos solo el top 20'). "
 "Downside (and Base/Upside with Nexxus off), from the week of 5 Jul 2027, Onco/KG Physio/Boba own Amazon brands: sales, PPC and logistics = top 20 SKUs plus the other SKUs only while their own stock lasts "
 "(SKU by SKU from the NetSuite stock ledger 31 Oct + placed POs, at the model's own sales pace; share of demand served Jul→Dec ONC 82→66%, KGP 89→77%, BOB 86→78%; /tmp/t20/a2.py). "
 "H2 purchases (New POs balance + freight & duty) = cost of the top-20 SKUs sold in H2 (top 20 = ONC 39%, KGP 66%, BOB 56% of demand at cost; stock-only cost ONC .39, KGP .435, BOB .58), replacing the H2 New POs of the model (incl. BOB restock/stock-need). "
 "Flexport drawdowns follow in a separate item (off with Lose Flexport). Tutti Amazon EU/US, its PPC and its stock, and B2B lines are not touched. Replaces the 11 Dec adj-dn27-*-top20 items (emptied).")
out={}
for e in K:
    E=X['ent'][e];lo=e.lower();base=json.load(open(I+f'adj-dn27-{lo}-amz25-cobros-w51.json'))
    tut=collections.defaultdict(float)
    for iid in TUT[e]:
        d=json.load(open(I+iid+'.json'))
        for s_ in d['split']:
            vv=s_['v'] if 'v' in s_ else {w:x*s_.get('sh',1) for w,x in d['pay'].items()}
            for w,v in vv.items(): tut[(s_['el'],s_['oc'],w)]+=v
    def els(t): return {(s_['el'],s_['oc']):s_['cl'] for s_ in json.load(open(I+f'adj-dn27-{lo}-amz25-{t}-w51.json'))['split']}
    full=0;its={}
    for t,cat in [('cobros','cobros'),('mkt','mkt'),('log','log')]:
        ok=els(t);sp=[];pay={}
        for n,o,v in occ(E['lines'][cat]):
            if (n,o) not in ok and not (t=='mkt' and n=='D2C Marketing'): continue
            vv={}
            for w in H2:
                own=v[W.index(w)]-tut.get((n,o,w),0)
                if t=='cobros': full+=own
                x=own*(fm(e,w)-1)
                if abs(x)>=0.0005: vv[w]=round(x,3)
            if vv:
                sp.append({'el':n,'oc':o,'cl':ok.get((n,o),'d2c-marketing'),'v':vv})
                for w,a in vv.items(): pay[w]=round(pay.get(w,0)+a,3)
        its[t]=(sp,pay)
    P=0;rows=[]
    for n,o,v in occ(E['lines']['pos']):
        if n in CL:
            vv={w:v[W.index(w)]-tut.get((n,o,w),0) for w in H2}
            P+=-sum(vv.values());rows.append((n,o,vv))
    target=full*K[e]*TOP[e];f=target/P
    sp=[];pay={}
    for n,o,vv in rows:
        x={w:round(a*(f-1),3) for w,a in vv.items() if abs(a*(f-1))>=0.0005}
        if x: sp.append({'el':n,'oc':o,'cl':CL[n],'v':x})
    for s_ in sp:
        for w,a in s_['v'].items(): pay[w]=round(pay.get(w,0)+a,3)
    its['pos']=(sp,pay)
    sp=[];pay={}
    for n,o,v in occ(E['lines']['pos']):
        if n=='FXPC Drawdown':
            dv={w:round(v[W.index(w)]*(f-1),3) for w in H2 if abs(v[W.index(w)])>0.01}
            rv={}
            for w,a in dv.items():
                r=(dt.date.fromisoformat(w)+dt.timedelta(days=84)).isoformat()
                if r in W: rv[r]=round(rv.get(r,0)-a,3)
            if dv: sp.append({'el':'FXPC Drawdown','oc':0,'cl':'pos','v':dv})
            if rv: sp.append({'el':'FXPC Repayment','oc':0,'cl':'pos','v':rv})
    for s_ in sp:
        for w,a in s_['v'].items(): pay[w]=round(pay.get(w,0)+a,3)
    its['fxpc']=(sp,pay)
    LAB={'cobros':'H2 2027 Amazon sales: top 20 SKUs + the rest only while their stock lasts','mkt':'H2 2027 PPC follows the top-20-SKU sales','log':'H2 2027 logistics follow the top-20-SKU sales','pos':'H2 2027 New POs only for the top 20 SKUs sold','fxpc':'H2 2027 Flexport drawdowns follow the top-20-SKU New POs (off with Lose Flexport)'}
    SEC={'cobros':'cobros','mkt':'mkt','log':'log','pos':'pos','fxpc':'pos'}
    out[e]={'full_H2_own':round(full),'P_H2':round(P),'target':round(target),'f':round(f,2)}
    for t,(sp,pay) in its.items():
        it={k:base[k] for k in ('week','kind','e','ccy','fx','scen','hscen')}
        it.update(id=f'adj-h2top20-{lo}-{t}-w51',by='Claude',sec=SEC[t],line='h2top20',nline='Amazon top 20 SKUs H2 2027',label=f'{e} · {LAB[t]}',split=sp,pay=pay,note=NOTE)
        if t=='fxpc': it['leverOff']='flexport'
        json.dump(it,open(I+it['id']+'.json','w'),indent=1);out[e][t]=round(sum(pay.values()))
print(json.dumps(out))
