# WK51 (Joanna 14 Dec "corrige el dashboard"): her model formula errors
# (1) ONC row 78 / BOB row 50 New POs - Balance use $D$63 (another line) -> own D78 / D50
# (2) TUT row 82 (+) VAT from col U: AVERAGE of previous 11 weeks -> 20% of that week's sales (=$F82*SUM(x77:x81))
import json,sys,re
for fn in sys.argv[1:]:
  m=json.load(open(fn));S={s['name']:s['cells'] for s in m['sheets']};n={'onc':0,'bob':0,'vat':0}
  for sh,r,k in (('ONC',78,'onc'),('BOB',50,'bob')):
    for a,c in S[sh].items():
      if re.fullmatch(r'[A-Z]+%d'%r,a) and '$D$63' in c.get('f',''): c['f']=c['f'].replace('$D$63','$D$%d'%r);n[k]+=1
  for a,c in S['TUT'].items():
    mo=re.fullmatch(r'([A-Z]+)82',a)
    if mo and c.get('f','').startswith('=AVERAGE('): col=mo.group(1);c['f']=f'=$F82*SUM({col}77:{col}81)';n['vat']+=1
  json.dump(m,open(fn,'w'));print(fn,n)
