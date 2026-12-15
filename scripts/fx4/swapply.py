import json,glob,re,copy
I='/tmp/fx4/sim/items/'
R=json.load(open('sw_new.json'))
old={}
for f in glob.glob(I+'ic-mesw-*-w51.json')+glob.glob(I+'ic-close-kgp-*-w51.json'):
  it=json.load(open(f)); m=re.match(r'ic-(?:mesw|close)-(\w+)-(\d{4}-\d\d-\d\d)-(.*)-w51',it['id']); old.setdefault(f'{m.group(1)}|{m.group(3)}',{})[m.group(2)]=it
ops={}
def relabel(lab,lc,ccy):
  return re.sub(r'(USD|AUD) [\d,\.]+k',f'{ccy} {lc:,.0f}k',lab)
for fam,r in R.items():
  ev=r['ev']; O=old[fam]; tmpl=next((it for it in O.values() if it['id'].startswith('ic-mesw')),None) 
  for w,it in O.items():
    if w not in ev:
      if it['pay']:
        it.setdefault('disabled',{})['top20']={'pay':it['pay'],'lc':it.get('lc')}; it['pay']={}; it['lc']=0
        it['label']=re.sub(r' \(not needed after[^)]*\)','',it['label'])+' (not needed after the 15 Dec top-20 change)'; ops[it['id']]=it
  for w,lc in ev.items():
    it=O.get(w)
    if it is None:
      assert tmpl, fam
      it=copy.deepcopy(tmpl); it.pop('disabled',None)
      it['id']=re.sub(r'\d{4}-\d\d-\d\d',w,tmpl['id'])
    if abs((it.get('lc') or 0)-lc)<0.001 and it['pay']: continue
    fx=it['fx']; it['lc']=lc; it['pay']={w:round(lc*fx,3)}
    it['label']=relabel(re.sub(r' \(not needed after[^)]*\)','',it['label']),lc,it['ccy'])
    if '4th-reviewer' not in it['note']: it['note']+=" Recalculated 14 Dec (evening) after the 4th-reviewer corrections (ILT DTC to budget, ILT cover, TUT interest, Amazon H2)."
    if 'top-20' not in it['note']: it['note']+=" Recalculated 15 Dec after the H2 top-20-SKU change."
    ops[it['id']]=it
for i,it in ops.items(): json.dump(it,open(I+i+'.json','w'))
json.dump(ops,open('swops.json','w'))
print(len(ops),'sweep items written'); 
for i in sorted(ops): print(' ',i,ops[i].get('lc'),ops[i]['label'][-60:])
