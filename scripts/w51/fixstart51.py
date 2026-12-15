# WK51: (1) rows whose formulas start at a fixed column (her model) must start one column earlier
#     after the roll (4 Jan / 1 Feb weeks were left without formula); (2) TUT row 99 HSBC loan
#     repayments: existing loans due after the first 10 weeks were dropped (cols T+ only repay draws)
import json,sys,re
def ci(c):
  n=0
  for ch in c:n=n*26+ord(ch)-64
  return n
def cn(n):
  s=''
  while n:n,r=divmod(n-1,26);s=chr(65+r)+s
  return s
def tr(f,d): return re.sub(r"(?<![A-Za-z!'$])(\$?)([A-Z]{1,3})(\$?\d+)\b",lambda g:g.group(0) if g.group(1) else cn(ci(g.group(2))+d)+g.group(3),f)
ROWS=[('TUT',r,'N') for r in (25,26,27,47,48,58,113)]+[('KGP',63,'Q'),('SMO',55,'Q'),('ONC',78,'Q'),('BOB',50,'Q')]
for fn in sys.argv[1:]:
  m=json.load(open(fn));S={s['name']:s['cells'] for s in m['sheets']};n=0
  for sh,r,c in ROWS:
    C=S[sh];src=C.get(f'{c}{r}');p=cn(ci(c)-1)
    if src and src.get('f') and not (C.get(f'{p}{r}') or {}).get('f'):
      C[f'{p}{r}']={'f':tr(src['f'],-1),'v':0};n+=1
  T=S['TUT'];k=0
  for col in range(ci('T'),ci('AC')+1):
    a=f'{cn(col)}99';f=(T.get(a) or {}).get('f','')
    if f and 'SUMIFS' not in f:
      T[a]['f']=f+f'-SUMIFS(HSBC!$E$8:$E$58,HSBC!$O$8:$O$58,""&{cn(col)}$5)/1000';k+=1
  json.dump(m,open(fn,'w'));print(fn,'start cols',n,'TUT r99',k)
