# Week-1 gap fix (Joanna 14 Dec "corrige la semana que falta"): WEEKNUM(d) -> WEEKNUM of the Monday of d's week,
# so 1-2 Jan 2027 (WEEKNUM 1, no column) fall in the 28 Dec column (week 53). Identical for every other date.
import json,re,sys
P=re.compile(r'WEEKNUM\(([A-Z]+\$?\d+|\$?[A-Z]+\$?\d+)\)')
for f in sys.argv[1:]:
    m=json.load(open(f));n=0
    for s in m['sheets']:
        for k,c in s['cells'].items():
            x=c.get('f')
            if x and 'WEEKNUM(' in x and 'WEEKDAY' not in x:
                y=P.sub(lambda g:f'WEEKNUM({g.group(1)}-WEEKDAY({g.group(1)},1)+2)',x)
                if y!=x:c['f']=y;n+=1
    json.dump(m,open(f,'w'));print(f,'fixed',n)
