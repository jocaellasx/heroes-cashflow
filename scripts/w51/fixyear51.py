# Joanna 14 Dec: "no le metas 2026 los AR a 2027 en ningún caso". Entity-sheet formulas with a hard-coded year ("2026"/"2027")
# now use the year of their own week column: ""&YEAR(<col>$4) (row 4 = week Monday). Week 28 Dec 2026 keeps 2026.
import json,re,sys
def cn(a):
  n=0
  for ch in a: n=n*26+ord(ch)-64
  return n
for f in sys.argv[1:]:
  m=json.load(open(f));n=0
  for s in m['sheets']:
    if s['name'] not in ('TUT','HAP','SMO','ONC','KGP','BOB','HTL'): continue
    for k,v in s['cells'].items():
      col,row=re.match(r'([A-Z]+)(\d+)',k).groups()
      x=str(v.get('f',''))
      if cn('J')<=cn(col)<=cn('BM') and re.search(r'"202[67]"',x):
        v['f']=re.sub(r'"202[67]"',f'""&YEAR({col}$4)',x);n+=1;v.pop('v',None)
  json.dump(m,open(f,'w'));print(f,'fixed',n)
