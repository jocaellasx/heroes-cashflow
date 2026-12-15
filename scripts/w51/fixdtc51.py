# DTC fix (14 Dec): weeks Oct-Dec 2027 had no week number in the 2027 DTC table, so HAP/SMO picked the 2026 rows with the same week number.
# Look up by week-start DATE instead (row 15 = 28 Dec 2026 duplicate of row 80 is left out, keeping today's 28 Dec value).
import json,re,sys
for f in sys.argv[1:]:
    m=json.load(open(f));S={s['name']:s for s in m['sheets']};n=0
    for k,c in S['DTC']['cells'].items():
        g=re.fullmatch(r'([A-Z]+)5',k)
        if g and (c.get('f') or '').startswith('=VLOOKUP('):
            col=g.group(1);c['f']=f'=IFERROR(VLOOKUP({col}2,$B$16:$E$80,4,FALSE()),VLOOKUP({col}2-364,$B$16:$E$80,4,FALSE()))';c.pop('v',None);n+=1
    for k,c in S['HAP']['cells'].items():
        x=c.get('f') or '';g=re.fullmatch(r'([A-Z]+)(\d+)',k);col=g.group(1)
        y=re.sub(r'SUMIFS\(DTC!\$K\$15:\$K\$112,DTC!\$J\$15:\$J\$112,""&'+col+r'\$5\)',f'SUMIFS(DTC!$K$16:$K$112,DTC!$H$16:$H$112,IF({col}$4>MAX(DTC!$H$16:$H$112),{col}$4-364,{col}$4))',x)
        y=re.sub(r'SUMIFS\(DTC!\$L:\$L,DTC!\$J:\$J,""&'+col+r'\$5\)',f'SUMIFS(DTC!$L$16:$L$112,DTC!$H$16:$H$112,IF({col}$4>MAX(DTC!$H$16:$H$112),{col}$4-364,{col}$4))',y)
        if y!=x:c['f']=y;c.pop('v',None);n+=1
    json.dump(m,open(f,'w'));print(f,'DTC fix',n)
