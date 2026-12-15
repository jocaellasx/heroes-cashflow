import re,datetime
D=datetime.date;E0=D(1899,12,30)
ser=lambda d:(d-E0).days
def ci(c):
    n=0
    for ch in c:n=n*26+ord(ch)-64
    return n
def cn(n):
    s=''
    while n>0:n,r=divmod(n-1,26);s=chr(65+r)+s
    return s
def split(a):
    g=re.match(r'([A-Z]+)(\d+)$',a);return g.group(1),int(g.group(2))
def gweeknum(d):
    j=D(d.year,1,1);wd=(j.weekday()+1)%7
    return ((d.toordinal()-j.toordinal())+wd)//7+1
def pdate(s):
    g=re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})',(s or '').strip())
    return D(int(g.group(3)),int(g.group(2)),int(g.group(1))) if g else None
def pnum(s):
    if s is None:return None
    t=str(s).strip()
    if t=='':return None
    neg=t.startswith('(') and t.endswith(')')
    u=t.strip('()').replace(',','').replace('$','').replace('£','').replace('%','')
    try:v=float(u);return -v if neg else v
    except:return None
def val(s):
    if s is None:return None
    t=str(s).strip()
    if t=='':return None
    if re.fullmatch(r'\(?-?[\d,]*\.?\d+\)?%?',t):
        n=pnum(t)
        if n is not None:return n
    if re.fullmatch(r'\d{1,2}/\d{1,2}/\d{4}( .*)?',t):
        d=pdate(t)
        if d:return ser(d)
    return str(s)
