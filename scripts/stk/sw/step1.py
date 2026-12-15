import json,os
D='/tmp/claude-0/-home-user/908ce74d-9247-5d2b-a96a-8d66e5a6bcd3/scratchpad/ppcfix/db'
d=json.load(open(f'{D}/entdetail/2026-12-07.json'))['entities'];s=json.load(open(f'{D}/scen/2026-12-07.json'))['ent'];W=json.load(open(f'{D}/weeks/2026-12-07.json'))['weeks']
NM={'SMO':'Snuggle Me (HUS)','ONC':'Onco','KGP':'KG Physio','BOB':'Boba','ILT':'Il Tutto (HAP)'}
out=[]
def ovr(E,i,v,scen):
    iso=W[i];sid=f"ic-ovr-{E.lower()}-htl-{iso.replace('-','')}-{scen or 'both'}-w50"
    it={'id':sid,'week':'2026-12-07','kind':'ic','from':'HTL','to':E,'e':'HTL','ccy':'USD','lc':round(-v,3),'fx':1,'pay':{iso:round(-v,3)},'ovr':f'sw|{E}|HTL|{iso}','label':f'Forecast sweep removed: {NM[E]} → HTL, week of {iso}','note':'Joanna 8 Dec: her model intercompany sweeps are ignored; month-end sweeps are modelled by Claude (keep entity minimum, TUT never sweeps).','by':'Claude'}
    if scen: it['scen']=scen
    out.append(it)
# SMO: both views, all model sweeps except 28 Dec (already reversed by ic-mxd1ozauwvhv)
for i,v in enumerate(d['SMO']['cats']['ic']):
    if v<-0.5 and W[i]!='2026-12-28': ovr('SMO',i,v,None)
# ONC/KGP/BOB no-sale model sweeps
for E in ['ONC','KGP','BOB']:
    a=d[E]['cats']['ic'];b=s[E]['cats'].get('ic') or [0]*56
    for i in range(56):
        v=a[i]+b[i]
        if v<-0.5: ovr(E,i,v,'nosale')
for it in out: json.dump(it,open(f"{D}/items/{it['id']}.json",'w'))
json.dump(out,open('/tmp/stk/sw/step1_items.json','w'))
print(len(out),[(o['id'],o['lc']) for o in out])
