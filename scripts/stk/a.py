import csv,sys,collections
rows=list(csv.reader(open(sys.argv[1],encoding='utf-8-sig')))[5:]
rows=[r for r in rows if r and not r[0].startswith('Location')]
n=lambda s:float(str(s).replace(',','') or 0)
S=collections.defaultdict(lambda:[0]*6)
L=collections.defaultdict(lambda:[0,0])
for r in rows:
  if len(r)<21 or r[0]=='Total' or not r[4]: continue
  sub=r[4].split(':')[-1]; b,e=n(r[7]),n(r[20])
  avg=n(r[6]) or n(r[19]); sales=n(r[13])*(n(r[16])/n(r[15]) if n(r[15]) else avg)
  rec=n(r[8])*(n(r[11])/n(r[10]) if n(r[10]) else 0)
  x=S[sub];x[0]+=b;x[1]+=e;x[2]+=sales;x[3]+=rec
  if 'TUTTI' in sub.upper():
    loc=r[0].split(' - ')[0].strip(); L[loc][0]+=b;L[loc][1]+=e
for k,v in sorted(S.items(),key=lambda x:-x[1][1]): print(f'{k:40s} beg {v[0]/1e3:8.0f} end {v[1]/1e3:8.0f} chg {(v[1]-v[0])/1e3:7.0f} salesCOGS {v[2]/1e3:8.0f} receipts {v[3]/1e3:8.0f} months {v[1]/(v[2]/12)if v[2] else 0:5.1f}')
print('TUT by location')
for k,v in sorted(L.items(),key=lambda x:-x[1][1])[:15]: print(f'  {k:35s} {v[0]/1e3:7.0f} {v[1]/1e3:7.0f}')
