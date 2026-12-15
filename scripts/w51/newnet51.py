# Joanna 14 Dec: new Live POs (placed this week) replace planned New POs, not on top.
# ONC/BOB per case: residual R = new Live PO commitments (WK51-WK50 Live lines, common weeks) not already netted by her model on New POs lines
# -> reduce "New POs - Balance" by R: same weeks first (capped at the New POs balance that week), rest in the following weeks, then earlier.
import json,collections,sys
z=json.load(open('/tmp/w51/a50.json'));b=json.load(open(sys.argv[1] if len(sys.argv)>1 else '/tmp/w51/bis/nonet.json'))
CASES=[('sale_budget','sale','base'),('upside_budget','sale','up'),('harvest_budget','nosale','down')]
out=[];LOG=[]
import os
FE=json.load(open('/tmp/w51/s/fe_newpos.json')) if os.path.exists('/tmp/w51/s/fe_newpos.json') else {}  # pure effect of fixform51 on New POs (at WK50 Live POs): not a netting
for v,scen,hs in CASES:
    W=b[v]['W'];W0=z[v]['W'];off=W0.index(W[0])
    for e,nm in (('ONC','Onco'),('BOB','Boba'),('KGP','KG Physio')):
        A=dict((l,x) for l,x in z[v]['ent'][e]['lines'].get('pos',[]));B=dict((l,x) for l,x in b[v]['ent'][e]['lines'].get('pos',[]))
        def d(l,i): return B.get(l,[0]*len(W))[i]-(A.get(l,[0]*99)[i+off] if i+off<len(A.get(l,[0]*99)) else 0)
        live=[sum(d(l,i) for l in B if l.startswith('Live POs')) for i in range(len(W))]
        new=[sum(d(l,i) for l in set(B)|set(A) if l.startswith('New POs') or l.startswith('Other (not split')) for i in range(len(W))]
        new=[x for x in new]; fe=FE.get(v,{}).get(e,0.0)
        R=-(sum(live)+sum(new)-fe)
        if R<1: LOG.append(f'{hs} {e}: nothing to net (live {sum(live):.0f}, model netted {sum(new)-fe:.0f})');continue
        nb=[-x for x in B.get('New POs - Balance',[0]*len(W))]  # planned New POs balance per week (positive)
        cap=nb[:];adj=[0.0]*len(W)
        need=[max(0,-x) for x in live];sn=sum(need) or 1
        need=[x*R/sn for x in need]  # weeks where the new Live POs are paid, scaled to the net amount
        left=0.0
        for i,q in enumerate(need):  # same week, then the nearest following weeks, then the nearest earlier weeks
            if q<=0:continue
            order=[i]+list(range(i+1,len(W)))+list(range(i-1,-1,-1))
            for j in order:
                if q<=1e-9:break
                t=min(cap[j],q);adj[j]+=t;cap[j]-=t;q-=t
            left+=q
        v_={W[i]:round(adj[i],3) for i in range(len(W)) if adj[i]>0.0005}
        it={'id':f'adj-livenet-{e.lower()}-{hs}-w51','week':'2026-12-14','kind':'adj','by':'Claude','e':e,'sec':'pos','ccy':'USD','fx':1,'scen':scen,'hscen':hs,
            'line':'livenet','nline':'New Live POs replace planned New POs',
            'label':f'{nm} · {"Base" if hs=="base" else "Upside" if hs=="up" else "Downside"}: new Live POs ({R:.0f}k) come out of the planned New POs',
            'note':f"Joanna 14 Dec ('deberías ajustar el número que teníamos, no meterlo encima'): Live POs placed this week add {-sum(live):.0f}k vs WK50; her model already netted {abs(sum(new)-fe):.0f}k on New POs; the remaining {R:.0f}k is taken off New POs - Balance in the weeks the new Live POs are paid, then the following weeks."+(f" Not enough planned New POs: {left:.0f}k left on top." if left>0.5 else ''),
            'split':[{'el':'New POs - Balance','oc':0,'cl':'new-pos-balance','v':v_}],'pay':dict(v_)}
        out.append(it);LOG.append(f'{hs} {e}: live {sum(live):.0f} model-netted {sum(new)-fe:.0f} -> net {R-left:.0f} of {R:.0f} {dict(list(v_.items())[:6])}')
its=[i for i in json.load(open('/tmp/w51/s/items51.json')) if not i['id'].startswith('adj-livenet-')]+out
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
json.dump(out,open('/tmp/w51/s/livenet.json','w'));print('\n'.join(LOG))
