import json,math
a=json.load(open('aud_nosw.json'))['sale_budget'];W=a['W']
close={'ONC':'2027-05-10','KGP':'2027-05-17','BOB':'2027-05-31'}
fl=lambda x: math.floor(x/10)*10
res={}
for E in ['ONC','KGP','BOB']:
  e=a['ent'][E]['eop'][:]; ci=W.index(close[E]); sw={}
  cum=0
  for p in ['2027-01-11','2027-02-01','2027-02-22']:
    i=W.index(p); s=fl(min(x-cum for x in e[i:ci])-200)
    if s>0: sw[p]=s; cum+=s
  # close: sweep what is never needed later
  s=round(min(x-cum for x in e[ci:W.index('2027-12-27')]),3)
  sw[close[E]]=s; cum+=s
  hb=round(e[-1]-cum,3); sw['2027-12-27']=hb
  bal=[x-sum(v for k,v in sw.items() if k<=W[j]) for j,x in enumerate(e)]
  res[E]=sw; print(E,sw,'min after 11Jan',round(min(bal[W.index('2027-01-11'):]),1),'end',round(bal[-1],1), 'min pre-close',round(min(bal[W.index('2027-01-11'):ci]),1))
json.dump(res,open('nxsw.json','w'))
