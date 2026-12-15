import json
its=json.load(open('/tmp/w51/s/items51.json'))
for it in its:
    if it['id']=='adj-ilt-newpos-2027-w51':
        jan=[k for k in it['pay'] if k[:7]=='2027-01']
        old=sum(it['pay'][k] for k in jan)
        for k in jan:
            it['pay'].pop(k,None);it.get('lcpay',{}).pop(k,None)
        if ' WK51:' not in it['note']:
            it['note']+=f" WK51 (Joanna 14 Dec): January 2027 ({old:.0f}k) removed: it was sized when her HAP sheet filtered the January Live POs out (year 2026 filter); those 770k of January Live POs are now in the model, so January would be paid twice. The 3-month cover top-up is recalculated after this."
        print('ilt newpos Jan removed',round(old))
json.dump(its,open('/tmp/w51/s/items51.json','w'),separators=(',',':'))
