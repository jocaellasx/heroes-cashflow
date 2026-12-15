"""D stock roll (independent of stkData): opening = STK26 Nov-26 (hard-coded NetSuite figure in the page),
+ stock purchases paid (pos excl. financing/import VAT) - COGS, monthly Dec-26..Dec-27 by week-start month.
Variants: A = app method (K x all collections incl. VAT and incl. 2026 AR);
          B = K x collections excl. 2026 opening AR (ONC/KGP/BOB her file) ;
          C = B with FX-consistent K (TUT .487*1.2935/1.3426, ILT .465*0.65352/0.70704) .
No clamp at zero (negatives reported). Sold entities: stock leaves at completion month (Base 2027-02, Upside 2027-01).
Cover = Dec-27 stock / average monthly COGS Oct-Dec 2027 (run-rate). Read-only."""
import json,re,sys
STK=json.load(open('/tmp/audD/STK26.json'));H=json.load(open('/home/user/heroes-cashflow/inputs/up22/her.json'))
K={'TUT':.487,'ILT':.465,'SMO':.443,'ONC':.39,'KGP':.435,'BOB':.58}
KC=dict(K);KC['TUT']=.487*1.2935/1.342630597;KC['ILT']=.465*0.65352/(1.342630597/1.8989)
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I);IV=re.compile(r'import vat|import gst',re.I)
M=['2026-12']+['2027-%02d'%m for m in range(1,13)]
res={}
for cs in ['Base_NxOff','Up_NxOff','Base_NxOn','Up_NxOn','Down','Down_flex']:
    d=json.load(open('/tmp/audD/dump/%s.json'%cs));W=d['W'];herOn=d['scen']=='nosale' or not d['lev'].get('nexxus')
    comp=None if herOn else ('2027-01' if d['up'] else '2027-02')
    res[cs]={}
    for e in K:
        x=d['ent'][e];col=[0]*13;pur=[0]*13;oar=[0]*13
        for i,w in enumerate(W):
            k=M.index(w[:7]) if w[:7] in M else -1
            if k<0:continue
            col[k]+=x['cats']['cobros'][i] or 0
            pur[k]-=sum((l['v'][i] or 0) for l in x['lines']['pos'] if not FIN.search(l['label']) and not IV.search(l['label']))
            if herOn and e in H: oar[k]+=sum(v.get(w,0) for kk,v in H[e].items() if kk.startswith('Opening'))
        out={}
        for var in 'ABC':
            st=STK[e]['stock'][-1];ser=[];cg=[]
            for k in range(13):
                kk=(KC if var=='C' else K)[e];base=col[k]-(oar[k] if var in'BC' else 0)
                c=kk*base;cg.append(c);st=st+pur[k]-c
                if comp and e in('ONC','KGP','BOB') and M[k]>=comp: st=0
                ser.append(st)
            q4=sum(cg[10:13])/3
            out[var]={'dec27':round(ser[-1]),'min':round(min(ser)),'minM':M[ser.index(min(ser))],'cover':round(ser[-1]/q4,2) if q4>1 and ser[-1]>0 else None,'cogs27':round(sum(cg[1:])),'pur27':round(sum(pur[1:]))}
        res[cs][e]=out
        print(cs.ljust(11),e,'open',round(STK[e]['stock'][-1]),' '.join('%s:dec27=%6d min=%6d(%s) cover=%s'%(v,o['dec27'],o['min'],o['minM'],o['cover']) for v,o in out.items()),'| pur27',out['A']['pur27'],'cogsA',out['A']['cogs27'],'cogsC',out['C']['cogs27'])
json.dump(res,open('/tmp/audD/out/stock.json','w'))
