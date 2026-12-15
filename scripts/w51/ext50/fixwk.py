import json,re,sys
m=json.load(open(sys.argv[1]));n=0
for s in m['sheets']:
  if s['name'] not in ('Except.','Tax'): continue
  for a,c in s['cells'].items():
    f=c.get('f')
    if not f: continue
    f2=re.sub(r'^=IF\(\$I(\d+)=([A-Z]+)\$5,-\$G\1,0\)$',lambda mm:f'=IF(AND($I{mm[1]}={mm[2]}$5,OR({mm[2]}$4<46566,ABS({mm[2]}$4-$H{mm[1]})<183)),-$G{mm[1]},0)',f)
    if f2!=f: c['f']=f2;n+=1
print('fixed',n)
json.dump(m,open(sys.argv[2],'w'))
# weeknum-only lookups: count each week number once in the horizon (her lookups have no year)
m=json.load(open(sys.argv[2]));k=0
def colof(a): return re.match(r'([A-Z]+)',a)[1]
for s in m['sheets']:
  if s['name']=='Live POs':
    for a,c in s['cells'].items():
      f=c.get('f')
      if not f or not f.startswith('='): continue
      if "'Open AP'!$W:$W" in f:
        col=colof(a); D=f'{col}$2'; inner=f[1:]
        inner2=inner.replace("'Open AP'!$W:$W,",f"'Open AP'!$E:$E,\">=\"&({D}-1),'Open AP'!$E:$E,\"<=\"&({D}+5),'Open AP'!$W:$W,")
        c['f']=f'=IF({D}<46566,{inner},{inner2})';k+=1;continue
      if re.search(r"POs!\$CQ:\$CQ.*POs!\$BE:\$BE",f) or re.search(r"POs!\$CW:\$CW",f):
        col=colof(a); c['f']=f'=IF(COUNTIF($C$3:{col}$3,{col}$3)>1,0,{f[1:]})';k+=1
  if s['name'] in ('KGP','BOB','ONC'):
    for a,c in s['cells'].items():
      f=c.get('f')
      if f and "'Open AP'!$W:$W" in f:
        col=colof(a); D=f'{col}$4'; inner=f[1:]
        inner2=inner.replace("'Open AP'!$W:$W,",f"'Open AP'!$E:$E,\">=\"&({D}-1),'Open AP'!$E:$E,\"<=\"&({D}+5),'Open AP'!$W:$W,")
        c['f']=f'=IF({D}<46566,{inner},{inner2})';k+=1
print('weeknum guards',k)
json.dump(m,open(sys.argv[2],'w'))
