# Recompute ILT 3-month forward cover top-up (rule of 11 Dec) on the WK51 numbers (Jan-27 POs now included).
import json,re,sys
X=json.load(open('/tmp/fx4/e1.json'))
TGT=2.5;ST0=2250.8;K=0.465;STK26C=[576.0,686.6,668.8,792.2,867.3,1287.0,793.8,838.6,594.6,1084.3,839.2]
FIN=re.compile(r'hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility',re.I);IV=re.compile(r'import vat|import gst',re.I)
M27=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
res={}
for v,key in (('sale_budget','base'),('upside_budget','up'),('harvest_budget','down')):
    W=X[v]['W'];E=X[v]['ent']['ILT'];col=[0]*13;pur=[0]*13
    for i,w in enumerate(W):
        k=M27.index(w[:7]) if w[:7] in M27 else -1
        if k<0:continue
        col[k]+=E['cats']['cobros'][i]
        for l,x in E['lines']['pos']:
            if FIN.search(l) or IV.search(l):continue
            pur[k]-=x[i]
    col[0]+=710.4;pur[0]+=344.2  # 1-13 Dec actual (tracker HAP: D2C+B2B collections, PO balances; WK51 weeks start 14 Dec)
    cogs=STK26C+[K*c for c in col];n=len(cogs)
    def avg(i):
        s=0
        for k in range(1,4):
            j=i+k
            while j>=n:j-=12
            s+=cogs[j]
        return s/3
    st=ST0;stock=[];extra=[0]*13;cum=0
    for k in range(13):
        st=max(0,st+pur[k]-cogs[11+k]);s2=st+cum
        if M27[k]>='2027-03':
            need=TGT*avg(11+k)-s2
            if need>0: extra[k]=need;cum+=need;s2+=need
        stock.append(s2)
    res[key]=extra
    print(key,'extra total',round(sum(extra)),{M27[k]:round(x) for k,x in enumerate(extra) if x>0.5})
    print('   cover',{M27[k]:round(stock[k]/avg(11+k),2) for k in range(13)})
    print('   stock',[round(s) for s in stock])
json.dump(res,open('/tmp/fx4/iltcov25.json','w'))
