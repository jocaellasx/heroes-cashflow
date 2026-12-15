import json
p='sim/items/adj-bud27-ilt-dtc-w51.json'
d=json.load(open(p))
X=json.load(open('/tmp/tutm/f_.json'))['sale_budget']
W=X['W'];L=X['ent']['ILT']['lines']['cobros']
assert [l[0] for l in L[:3]]==['Collections D2C','(-) Commissions','(+) GST']
old=dict(d['pay']);tot=0
for i,w in enumerate(W):
  if '2027-10-04'<=w<='2027-12-27':
    g=L[0][1][i]+L[1][1][i]+L[2][1][i]-d['budget'][w]
    d['pay'][w]=round(d['pay'][w]-g,3); d['lcpay'][w]=d['pay'][w]
    d['replaced'][w]=round(d['budget'][w]-d['pay'][w],3); tot+=g
d.setdefault('disabled',{})['ildtc']={'pay':old}
d['note']+=" | 14 Dec (4th reviewer, Joanna OK): Oct–Dec 27 rebased on the model's current DTC forecast (it had been raised by the Oct–Dec 2027 row fix) so HAP's DTC cash (iL Tutto + Tutti AU sold by HAP, +GST, −commissions) equals the HAP FY27 budget again; was "+str(round(tot))+"k above budget."
d['v']=d.get('v',1)+1
json.dump(d,open(p,'w'),indent=1)
print('removed',round(tot,1))
