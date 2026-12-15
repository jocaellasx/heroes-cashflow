import openpyxl,pickle,datetime,pandas as pd
wb=openpyxl.load_workbook('/tmp/w51/trk/t.xlsx',read_only=True,data_only=True)
bb=[list(r) for r in wb['Bank Balances'].iter_rows(values_only=True)]
fx=[list(r) for r in wb['FX'].iter_rows(values_only=True)]
tx=[list(r) for r in wb['Bank Transactions'].iter_rows(values_only=True)]
pickle.dump(bb,open('bankbal.pkl','wb'));pickle.dump(fx,open('fx.pkl','wb'))
h=[i for i,r in enumerate(tx[:20]) if 'Nature' in [str(c).strip() if c else '' for c in r]][0]
cols=[str(c).strip() if c else f'c{i}' for i,c in enumerate(tx[h])]
df=pd.DataFrame(tx[h+1:],columns=cols);df=df[df.Date.notna()]
df.to_pickle('banktx.pkl');print(h,cols[:16],len(df))
print('bb row3 days sample',[d for d in bb[3] if isinstance(d,datetime.datetime)][-8:])
print('fx row2',[d for d in fx[2] if isinstance(d,datetime.datetime)][-5:]);print([r[1] for r in fx[3:12]])
