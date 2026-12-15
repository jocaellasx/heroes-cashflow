import json,collections,csv
I='/tmp/t20/sim/items/'
X=json.load(open('/tmp/t20/e0.json'))['harvest_budget'];W=X['W']
B={r['m']:r for r in csv.DictReader(open('/tmp/fx4/amz_bank_m.csv'))}
def b(m,e): return float(B[m][e])
REF={}
for e in ['ONC','KGP']:
    yoy=sum(b(f'2026-{m:02d}',e) for m in (9,10,11))/sum(b(f'2025-{m:02d}',e) for m in (9,10,11))
    REF[e]={f'2027-{m:02d}':b(f'2026-{m:02d}',e) for m in range(7,12)}
    REF[e]['2027-12']=b('2025-12',e)*yoy
H2=[w for w in W if w>='2027-07']
EXCL={'Collections D2C','(-) Returns'}
PPC=.16; out={}
def occ(lines):
    c=collections.Counter();r=[]
    for l in lines: r.append((l[0],c[l[0]],l[1]));c[l[0]]+=1
    return r
for e in ['ONC','KGP']:
    E=X['ent'][e]; lo=e.lower()
    def mklines(t,cat):
        els={(s['el'],s['oc']):s['cl'] for s in json.load(open(I+f'adj-dn27-{lo}-amz25-{t}-w51.json'))['split']}
        return [(n,o,v,els[(n,o)]) for n,o,v in occ(E['lines'][cat]) if (n,o) in els]
    CB=[x for x in mklines('cobros','cobros') if x[0] not in EXCL]
    LG=mklines('log','log'); MK=mklines('mkt','mkt')
    mon=lambda w:w[:7]
    tot=collections.defaultdict(float)
    for n,o,v,cl in CB:
        for w in H2: tot[mon(w)]+=v[W.index(w)]
    k={m:REF[e][m]*0.75/tot[m] for m in tot}
    extra={m:REF[e][m]*0.75-tot[m] for m in tot}
    def build(t,L,f):
        sp=[];pay={}
        for n,o,v,cl in L:
            vv={}
            for w in H2:
                x=f(w,v[W.index(w)])
                if abs(x)>=0.0005: vv[w]=round(x,3)
            if vv:
                sp.append({'el':n,'oc':o,'cl':cl,'v':vv})
                for w,a in vv.items(): pay[w]=round(pay.get(w,0)+a,3)
        return sp,pay
    sc,pc=build('cobros',CB,lambda w,x:(k[mon(w)]-1)*x)
    sl,pl=build('log',LG,lambda w,x:(k[mon(w)]-1)*x)
    # PPC: 16% of the extra collections, spread over PPC lines pro rata to their weekly values
    mt=collections.defaultdict(float)
    for n,o,v,cl in MK:
        for w in H2: mt[mon(w)]+=v[W.index(w)]
    sm,pm=build('mkt',MK,lambda w,x:(-PPC*extra[mon(w)])*x/mt[mon(w)] if mt[mon(w)] else 0)
    base=json.load(open(I+f'adj-dn27-{lo}-amz25-cobros-w51.json'))
    NOTE=("14 Dec (Joanna '8. ARREGLALO', 4th reviewer): the Downside −25% from July was applied on top of a 2027 forecast already ~"+
      f"{round((1-sum(tot.values())/sum(REF[e].values()))*100)}% below 2026, so the cut counted twice. Jul–Dec 2027 Amazon brand collections now = 2026 bank Amazon collections of the same month × 75% "+
      "(tracker AMZ Collections, Airwallex card releases removed; Dec = Dec 2025 × Sep–Nov 2026/2025). Sold from stock (no extra POs). "+
      "Spread on the same Amazon lines as the −25% item; logistics follow sales in the same proportion; PPC on the extra sales at 16% (Downside PPC cap). Applies in Downside and in Base/Upside with Nexxus off.")
    for t,sp,pay,lab,sec in [('cobros',sc,pc,f'{e} · Jul–Dec 2027 Amazon sales at 75% of 2026 (the −25% was counted twice)','cobros'),
                             ('log',sl,pl,f'{e} · Jul–Dec 2027 logistics follow the corrected Amazon sales','log'),
                             ('mkt',sm,pm,f'{e} · Jul–Dec 2027 PPC on the corrected Amazon sales (16%)','mkt')]:
        it={kk:base[kk] for kk in ('week','kind','e','ccy','fx','scen','hscen') if kk in base}
        it.update(id=f'adj-h2amz-{lo}-{t}-w51',by='Claude',sec=sec,line='h2amz',nline='Amazon H2 2027',label=lab,split=sp,pay=pay,note=NOTE)
        json.dump(it,open(I+it['id']+'.json','w'),indent=1)
    out[e]={'model_H2':round(sum(tot.values())),'ref26_H2':round(sum(REF[e].values())),'target':round(sum(REF[e].values())*.75),
            'cobros':round(sum(pc.values())),'log':round(sum(pl.values())),'mkt':round(sum(pm.values())),'k':{m:round(x,2) for m,x in k.items()}}
print(json.dumps(out,indent=0))
