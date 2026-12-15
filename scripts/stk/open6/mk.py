import json,sys
D=sys.argv[1]
new={'HTL':1683.476+88.001+594.505,'KGP':483.290,'ONC':542.422,'BOB':446.030,'SMO':871.557,'ILT':973.727,'TUT':1107.290}
p=f'{D}/weeks/2026-12-07.json'; d=json.load(open(p))
f=d['forecast']; dl={}
for e,v in f['entities'].items():
    dd=round(new[e]-d['openingBank'][e],3); dl[e]=dd
    v['bop']=[round(x+dd,3) for x in v['bop']]; v['eop']=[round(x+dd,3) for x in v['eop']]
g=round(sum(dl.values()),3)
f['bop']=[round(x+g,3) for x in f['bop']]; f['eop']=[round(x+g,3) for x in f['eop']]
d['openingBank']={e:round(new[e],3) for e in new}; d['openingBankDate']='2026-12-06'
d['source']+=" Opening cash replaced 8 Dec with the bank balances at 6 Dec 2026 (Joanna's screenshot, Total USD; HTL = HTL + HIB + HHL)."
json.dump(d,open(p,'w'))
print(dl,g)
for e,k in [('onc','2027-05-10'),('kgp','2027-05-17'),('bob','2027-05-31')]:
    q=f'{D}/items/ic-close-{e}-{k}.json'; it=json.load(open(q)); E=e.upper()
    it['lc']=round(it['lc']+dl[E],3); it['pay']={k:it['lc']}
    it['label']=it['label'].split(' (USD')[0]+f" (USD {round(it['lc'])}k)"
    json.dump(it,open(q,'w')); print(it['id'],it['lc'],it['label'])
json.dump({'dl':dl,'g':g},open('/tmp/stk/open6/dl.json','w'))
