# usage: python3 -W ignore chk.py <built.xlsx> <recalc_r.xlsx>
import openpyxl,sys,re,datetime
A,R=sys.argv[1:3]
a=openpyxl.load_workbook(A);ac=openpyxl.load_workbook(A,data_only=True);rc=openpyxl.load_workbook(R,data_only=True)
num=lambda x:isinstance(x,(int,float)) and not isinstance(x,bool)
# 1 every formula: dashboard-cached value (exceljs result) vs LibreOffice recalculated
tot=bad=0;mm=[]
for ws in a.worksheets:
  for row in ws.iter_rows():
    for c in row:
      if isinstance(c.value,str) and c.value.startswith('='):
        tot+=1;v0=ac[ws.title][c.coordinate].value;v1=rc[ws.title][c.coordinate].value
        if (v0 if v0 is not None else 0)!=(v1 if v1 is not None else 0) and not (num(v0) and num(v1) and abs(v0-v1)<=0.5):
          bad+=1;mm.append((ws.title,c.coordinate,c.value[:80],v0,v1))
print('FORMULAS',tot,'MISMATCH',bad)
for m in mm[:10]:print('  MM',m)
# 2 check / difference rows: any non-zero numeric cell (recalculated)
ck=[];rows=0
for ws in rc.worksheets:
  for row in ws.iter_rows():
    for c in row:
      v=c.value
      if isinstance(v,str) and re.search(r'^(Check|Difference|Unreconciled)|should be 0',v.strip(),re.I) and len(v)<90:
        rows+=1;nz=[(x.coordinate,x.value) for x in ws[c.row] if x.column>c.column and num(x.value) and abs(x.value)>=0.5]
        print('  CHECKROW',ws.title,c.coordinate,repr(v[:60]),'OK' if not nz else ('NONZERO %d'%len(nz),nz[:6]))
        ck+= [(ws.title,)+z for z in nz]
print('CHECKROWS',rows,'NONZERO CELLS',len(ck))
# 3 error cells
err=[]
for ws in rc.worksheets:
  for row in ws.iter_rows():
    for c in row:
      if isinstance(c.value,str) and re.match(r'^(#REF!|#VALUE!|#DIV/0!|#NAME\?|#N/A|#NUM!|#NULL!|Err:)',c.value): err.append((ws.title,c.coordinate,c.value))
print('ERRORS',len(err),err[:10])
# 4 group closing cash on 27 Dec 2027 (Summary)
s=rc['Summary'];col=None
for c in s[6]:
  if isinstance(c.value,datetime.datetime) and c.value.date()==datetime.date(2027,12,27):col=c.column
for r in range(7,200):
  b=s.cell(r,2).value
  if b in('Group','Group · Upside','Group · Downside'):
    print('DEC27',s.cell(r,col).coordinate,b,s.cell(r,col).value, '| cached',ac['Summary'].cell(r,col).value)
print('DEC27 col header',s.cell(6,col).value if col else None)
