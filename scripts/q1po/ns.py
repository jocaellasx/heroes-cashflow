import json,openpyxl,collections,datetime as dt
R={'PO-BOB-00793':0,'PO-BOB-00805':0,'PO-BOB-00843':27342/170364.6,'PO-BOB-00936':0,'PO-BOB-00974':4155.2/20194.7,
'PO-KGP-00325':7308/41821.92,'PO-KGP-00647':3581.28/15916.8,'PO-KGP-00648':3525.12/5508,'PO-KGP-00860':727.58/5669.66,
'PO-ONC-00742':3856.48/9899.98,'PO-ONC-01772':1040/20404.8,'PO-ONC-01780':5731.2/27304.8,'PO-ONC-01811':2926.48/20034.64,'PO-ONC-01812':2779.2/11689.2}
for p in "697 772 793 821 823 842 850 861 863 867 868 873 876 877 878 879 880 881 882 883 884 885 889 890 891 892 893 894 895 896 897 898 899 900 903 904 922 923 924 925".split(): R['PO-KGP-00'+p]=0
for p in "1461 1575 1579 1699 1757 1760 1773 1774 1775 1776 1791 1816 1860 1862 1872 1879 1880 1881 1882 1883 1884 1890 1891 1892 1914 1915 1916 1917 1918 1919 1947 1963".split(): R['PO-ONC-0'+p]=0
bills=[('PO-BOB-00793',3386,1,'2025-06-22'),('PO-BOB-00936',580.31,1,'2026-08-15'),('PO-KGP-00860',458.52,.76241,'2026-11-27'),('PO-KGP-00889',1890,.756902,'2026-12-07'),('PO-KGP-00900',2600,.746408,'2026-12-07'),('PO-ONC-01860',55633.6,.112601,'2026-11-13'),('PO-ONC-01915',13219.2,.746943,'2026-11-29'),('PO-ONC-01917',2019.6,.746943,'2026-11-29'),('PO-ONC-01947',27734.2,.749709,'2026-11-26')]
f=[r for r in openpyxl.load_workbook('/tmp/up3/po3.xlsx',data_only=True)['Open_POs'].iter_rows(min_row=4,values_only=True) if r[0] and r[2]]
U=1/0.770241; NOW=dt.datetime(2026,12,8)
wk=lambda d:(d-dt.timedelta(days=d.weekday())).strftime('%Y-%m-%d')
ns=collections.defaultdict(lambda:collections.defaultdict(float)); full=collections.defaultdict(float); paid=collections.defaultdict(float)
for r in f:
  e=r[0]; ratio=R.get(r[2],1); v=r[15]*U  # USD k
  full[e]+=v; paid[e]+=v*(1-ratio)
  ns[e][wk(max(r[16],NOW))]+=v*ratio
for po,u,fx,due in bills:
  e=po[3:6]; g=u*fx/1000*( U if e!='BOB' else 1/1000*1000)  # base: ONC/KGP GBP -> USD ; BOB USD
  if e=='BOB': g=u/1000
  ns[e][wk(max(dt.datetime.fromisoformat(due),NOW))]+=g
a=json.load(open('/tmp/stk/aud.json'))
for v in ['sale_budget','nosale_budget']:
  W=a[v]['W']
  for e in ['ONC','KGP','BOB']:
    t=a[v]['ent'][e]['lines']['pos']
    labs=[l for l,_ in t if 'PO' in l and 'Freight' not in l and 'FXPC' not in l]
o=json.load(open('/tmp/stk/po5/out.json'))
NS={e:collections.defaultdict(float) for e in ['TUT','ILT','SMO','ONC','KGP','BOB']}
for e in ['ONC','KGP','BOB']:
  for w,x in ns[e].items(): NS[e][w[:7]]+=x
for k,v in o.items():
  e,kind,typ,m=k.split('|')
  if e in('TUT','ILT','SMO'): NS[e][max(m,'2026-12')]+=v*U
A=json.load(open('/tmp/iltc/aud2.json'));D=json.load(open('/tmp/pp16/aud.json'))
cases={'Base':A['sale_budget'],'Upside':A['upside_budget'],'Downside':D['harvest_budget']}
def keep(e,l):
  if e=='TUT': return l in('Live PO Balance','Y')
  return ('PO' in l and 'Freight' not in l and 'FXPC' not in l) or l in('COREP001 Core Products International, Inc.',)
ms=['2026-12','2027-01','2027-02','2027-03','2027-04']
for e in NS:
  print(e,'NS   ',[round(NS[e][m]) for m in ms],'Dec-Mar',round(sum(NS[e][m] for m in ms[:4])))
  for c,a in cases.items():
    W=a['W'];d=collections.defaultdict(float)
    for l,arr in a['ent'][e]['lines']['pos']:
      if keep(e,l):
        for w,x in zip(W,arr): d[w[:7]]-=(x or 0)
    print('   ',c.ljust(8),[round(d[m]) for m in ms],'Dec-Mar',round(sum(d[m] for m in ms[:4])))
