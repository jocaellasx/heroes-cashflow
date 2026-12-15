import json,datetime
R=json.load(open('/tmp/w51/s/iltcov.json'));its=json.load(open('/tmp/w51/s/items51.json'))
M27=['2026-12']+[f'2027-{m:02d}' for m in range(1,13)]
W=[(datetime.date(2026,12,14)+datetime.timedelta(days=7*i)).isoformat() for i in range(55)]
for it in its:
    for key in ('nodown','down'):
        if it['id']==f'adj-ilt-cover3-{key}-w51':
            v={}
            for k,x in enumerate(R[key]):
                if x<=0.5:continue
                ws=[w for w in W if w[:7]==M27[k]]
                for w in ws: v[w]=round(-x/len(ws),3)
            old=round(sum(it['pay'].values()));tot=sum(v.values())
            it['split'][0]['v']=v;it['pay']=dict(v)
            who='Base and Upside' if key=='nodown' else 'Downside'
            it['label']=f"Il Tutto · {who}: extra purchases {-tot/1000:.2f}M so stock never falls below 3 months' cover in 2027"
            it['note']=it['note'].split(' WK51:')[0]+f" WK51: recalculated on the WK51 model (Oct–Dec 2027 ILT D2C collections now from the 2027 DTC rows, higher cost of sales to cover; January 2027 Live POs included; 1–11 Dec actuals): {old}k → {tot:.0f}k."
            print(it['id'],old,'->',round(tot))
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
