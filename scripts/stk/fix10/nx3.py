import json,sys
P=sys.argv[1]+'/items/'
sw=json.load(open('nxsw.json'))
name={'ONC':'Onco','KGP':'KG Physio','BOB':'Boba'}
close={'ONC':'2027-05-10','KGP':'2027-05-17','BOB':'2027-05-31'}
for E,d in sw.items():
  for w,amt in d.items():
    if w==close[E]:
      x=json.load(open(f'bk3/ic-close-{E.lower()}-{w}.json'))
      x.update(lc=amt,pay={w:amt},label=f"{name[E]} → HTL final sweep, cash not needed later (USD {amt:,.0f}k)",note=x['note'].split(' Amount')[0]+(' BOB keeps enough to pay the Vouch insurance that runs to Dec 2027 (Joanna 9 Dec).' if E=='BOB' else '')+' Recalculated 9 Dec for the new Nexxus schedule.')
    elif w=='2027-12-27':
      x={"by":"Claude","ccy":"USD","e":E,"from":E,"to":"HTL","fx":1,"id":f"ic-hb-{E.lower()}-2027-12-27","kind":"ic","label":f"{name[E]} → HTL sweep of the Nexxus holdback (USD {amt:,.0f}k)","lc":amt,"pay":{w:amt},"scen":"sale","src":"close","note":"Joanna 9 Dec: 10% Nexxus holdback received in Dec 2027 after the entity closed; swept to HTL the same week.","week":"2026-12-07"}
    else:
      try: x=json.load(open(f'bk3/ic-swk-{E.lower()}-{w}.json'))
      except FileNotFoundError: x=json.load(open('bk3/ic-swk-onc-2027-01-11.json')); x['id']=f'ic-swk-{E.lower()}-{w}'; x['e']=E; x['from']=E
      x.update(lc=amt,pay={w:amt},label=f"{name[E]} → HTL sweep of Nexxus proceeds, USD {amt:,.0f}k",note="Joanna 9 Dec: Nexxus at LOI 9,250k: 3M wk 11 Jan, 2 equal payments wk 1 Feb and 22 Feb, 10% holdback Dec 2027. Sweeps in the proceeds weeks only what keeps the entity at 200k until it closes. Recalculate each roll-forward.")
    json.dump(x,open(P+x['id']+'.json','w'),indent=1)
