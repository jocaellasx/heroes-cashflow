import json,datetime,calendar,sys
m=json.load(open(sys.argv[1]))
t={s['name']:s for s in m['sheets']}['TUT Targets']['cells']
def cn(s):
  n=0
  for ch in s:n=n*26+ord(ch)-64
  return n
def cl(n):
  s=''
  while n:n,r=divmod(n-1,26);s=chr(65+r)+s
  return s
D0=datetime.date(1899,12,30)
ser=lambda d:(d-D0).days
dt=lambda v:D0+datetime.timedelta(days=v)
g=lambda a:(t.get(a,{}).get('v') or 0) if isinstance(t.get(a,{}).get('v'),(int,float)) else 0
# monthly columns O..AU keyed by (y,m)
mon={}
for c in range(cn('O'),cn('AU')+1):
  v=t.get(f'{cl(c)}4',{}).get('v'); d=dt(v); mon[(d.year,d.month)]=cl(c)
def wk(r,d):  # weekly target for week starting d (her rule: monthly/days*7)
  key=(d.year,d.month); c=mon.get(key)
  if not c: return 0
  return g(f'{c}{r}')/calendar.monthrange(*key)[1]*7
lag={5:4,6:4,7:4,8:4,9:4,10:4,18:4,25:4,27:4,29:5,30:4}
monthly={20,22,24}
out={};start=datetime.date(2027,6,28)
for k in range(27):
  d=start+datetime.timedelta(days=7*k); c=cl(cn('EH')+k)
  out[f'{c}4']=ser(d); out[f'{c}3']=d.isocalendar()[1]
  for r in range(5,42):
    if r in monthly:
      nxt=d+datetime.timedelta(days=7)
      if nxt.month!=d.month:  # last Monday of the month
        y,mm=d.year,d.month-2
        if mm<=0: y,mm=y-1,mm+12
        mondays=sum(1 for dd in range(1,calendar.monthrange(y,mm)[1]+1) if datetime.date(y,mm,dd).weekday()==0)
        v=mondays*wk(r,datetime.date(y,mm,1))
      else: v=0
    else:
      L=lag.get(r, int(g(f'M{r}')))
      # rows that are all zero in her block stay zero
      if all(g(f'{cl(cc)}{r}')==0 for cc in range(cn('DE'),cn('EG')+1)): v=0
      else: v=wk(r,d-datetime.timedelta(days=7*L))
    out[f'{c}{r}']=v
json.dump(out,open(sys.argv[2],'w'))
tot=[sum(out[f'{cl(cn("EH")+k)}{r}'] for r in range(5,42)) for k in range(27)]
print([round(x/1000) for x in tot])
print('her Jan-Jun weekly avg',round(sum(g(f'{cl(cc)}{r}') for cc in range(cn('DI'),cn('EG')+1) for r in range(5,42))/25/1000))
