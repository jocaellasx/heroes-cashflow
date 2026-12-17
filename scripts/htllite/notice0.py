# 17 Dec (Joanna "si incluyen todo actualiza los savings mensuales"): HTL Lite severance (775k, w51-exc-03) includes notice,
# so leavers stop being paid from the start month (offset 0, was 2 UK/SA/PHL, 4 HK, 6 Spain). To-be costs (+2) and new hires (+3) unchanged.
# Weekly split inside each month = payroll-week shares of the current memo (start Jan); Jan/Feb use the PAYE week / main payroll week shares.
import json,sys
src,dst=sys.argv[1],sys.argv[2]
d=json.load(open(src));base=d['det']['base']
mon=lambda w:int(w[5:7])
p1=d['pm']['1']
sh={}
for w,v in p1.items():
    sh.setdefault(mon(w),{})[w]=v
for mo,ws in sh.items():
    t=sum(ws.values());sh[mo]={w:v/t for w,v in ws.items()}
fp=sh[3];paye=[w for w in fp if w.endswith('-01')][0];r=fp[paye]
sh[1]={'2027-01-04':r,'2027-01-18':1-r};sh[2]={'2027-02-01':r,'2027-02-15':1-r}
def act(rows,m,mo):return sum(v for l,v,o in rows if m+o<=mo and m+o<=12)
newb=[[l,v,0 if '· leaves' in l else o] for l,v,o in base]
err=0;pm={}
for m in range(1,13):
    old=d['pm'][str(m)];rec={}
    for mo in range(1,13):
        a=act(base,m,mo)
        if a: 
            for w,s in sh[mo].items(): rec[w]=a*s
    err=max([err]+[abs(rec.get(w,0)-old.get(w,0)) for w in set(rec)|set(old)])
    new={}
    for mo in range(1,13):
        a=act(newb,m,mo)
        if abs(a)>1e-9:
            for w,s in sh[mo].items(): new[w]=round(a*s,3)
    pm[str(m)]=new
    print(m,'old 2027',round(sum(old.values())),'new',round(sum(new.values())),'delta',round(sum(new.values())-sum(old.values())))
print('max reproduction error per week (old method check)',round(err,2))
d['pm']=pm;d['pay']=pm['1'];d['det']['base']=newb
d['disabled']=dict(d.get('disabled') or {},notice17={'base':base})
d['note']=d['note']+' 17 Dec (Joanna): severance 775k includes notice, so leavers stop being paid in the start month (offset 0); to-be costs +2, new hires +3 unchanged.'
json.dump(d,open(dst,'w'))
