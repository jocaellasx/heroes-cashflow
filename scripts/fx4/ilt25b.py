# ILT cover >=2.5 from Mar 27 by pulling existing Live POs - Balance forward (net zero over the year)
import json,re
X=json.load(open('/tmp/fx4/e1.json'))  # after D2C fix, before cover25 items
ST0=2250.8;K=0.465;STK26C=[576.0,686.6,668.8,792.2,867.3,1287.0,793.8,838.6,594.6,1084.3,839.2];TGT=2.5
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I);IV=re.compile(r'import vat|import gst',re.I)
M27=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
items=[];W=X['sale_budget']['W']
for v,h,sc in (('sale_budget','nodown','both'),('harvest_budget','down','nosale')):
    E=X[v]['ent']['ILT'];col=[0]*13;pur=[0]*13;lpb=[0]*13
    for i,w in enumerate(W):
        if w[:7] not in M27: continue
        k=M27.index(w[:7]);col[k]+=E['cats']['cobros'][i]
        for l,x in E['lines']['pos']:
            if FIN.search(l) or IV.search(l):continue
            pur[k]-=x[i]
            if l=='Live POs - Balance': lpb[k]-=x[i]
    col[0]+=710.4;pur[0]+=344.2
    cogs=STK26C+[K*c for c in col];n=len(cogs)
    def avg(i):
        s=0
        for k in range(1,4):
            j=i+k
            while j>=n:j-=12
            s+=cogs[j]
        return s/3
    mv=[0]*13
    def run():
        st=ST0;out=[]
        for k in range(13):
            st=max(0,st+pur[k]+mv[k]-cogs[11+k]);out.append(st)
        return out
    for k in range(13):
        if M27[k]<'2027-03':continue
        s=run()[k];need=TGT*avg(11+k)-s
        j=k+1
        while need>0.05 and j<13:
            avail=lpb[j]+mv[j]  # remaining Live PO balance in month j
            take=min(need,max(0,avail))
            mv[k]+=take;mv[j]-=take;need-=take;j+=1
        if need>0.05: print(v,'cannot reach',M27[k],round(need))
    s=run();print(v,'moves',{M27[k]:round(x) for k,x in enumerate(mv) if abs(x)>0.5},'cover',{M27[k]:round(s[k]/avg(11+k),2) for k in range(13)})
    # weekly: added month k spread over weeks from 8 Mar; removed month j pro rata to that month's Live PO balance weeks
    lpbw={w:-dict(E['lines']['pos'] and [(l,x) for l,x in E['lines']['pos']])['Live POs - Balance'][i] for i,w in enumerate(W)}
    vv={}
    for k,x in enumerate(mv):
        if abs(x)<0.5: continue
        ws=[w for w in W if w[:7]==M27[k] and w>='2027-03-08']
        if x>0:
            for w in ws: vv[w]=vv.get(w,0)-x/len(ws)
        else:
            tot=sum(lpbw[w] for w in ws)
            for w in ws: vv[w]=vv.get(w,0)-x*lpbw[w]/tot
    vv={w:round(a,3) for w,a in sorted(vv.items()) if abs(a)>=0.0005}
    items.append({'id':f'adj-ilt-cover25-{h}-w51','week':'2026-12-14','kind':'adj','by':'Claude','e':'ILT','sec':'pos','ccy':'USD','fx':1,'scen':sc,'hscen':h,
     'line':'ilt-cover25','nline':'Stock cover','label':f"Il Tutto · {'Base and Upside' if h=='nodown' else 'Downside'}: existing POs brought forward so stock is never below 2.5 months' cover from March 27 (net 0)",
     'note':"14 Dec (Joanna 'METELO SI', 4th reviewer: stock cover ≥2.5 months): same method as the stock chart (stock = previous + supplier payments − collections × 0.465; cover = stock ÷ next 3 months' cost of sales). Jan–Feb stay on placed POs only (13-week rule). Instead of buying more (ILT would go below zero in May and end 2027 with 3.8 months), the Live POs already in the forecast for the following months are paid earlier: moves "+", ".join(f'{M27[k]} {x:+.0f}' for k,x in enumerate(mv) if abs(x)>0.5)+"; same total for the year.",
     'split':[{'el':'Live POs - Balance','oc':0,'cl':'live-pos-balance','v':vv}],'pay':dict(vv)})
    print(h,'net',round(sum(vv.values()),3))
json.dump(items,open('ilt25b_items.json','w'),indent=1)
