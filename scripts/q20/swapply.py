import json,glob,re,copy
I='sim/items/';R=json.load(open('sw_new.json'));changed=[]
for key,ev in R.items():
  e,fam=key.split('|');its={}
  for f in glob.glob(I+f'ic-mesw-{e}-*-{fam}-w51.json'):
    it=json.load(open(f));its[re.search(r'\d{4}-\d\d-\d\d',it['id']).group(0)]=it
  tmpl=next(iter(its.values()))
  NOTE=" Recalculated 15 Dec after the Downside purchase cap + 1-month lag (adj-dn27-*-poslag-w51)."
  for w,it in its.items():
    if w not in ev and it['pay']:
      it.setdefault('disabled',{})['poslag']={'pay':it['pay'],'lc':it.get('lc')};it['pay']={};it['lc']=0
      it['label']=re.sub(r' \(not needed[^)]*\)','',it['label'])+' (not needed after the 15 Dec Downside purchase-lag change)';it['note']+=NOTE;changed.append(it)
  for w,lc in ev.items():
    it=its.get(w)
    if it is None:
      it=copy.deepcopy(tmpl);it.pop('disabled',None);it['id']=re.sub(r'\d{4}-\d\d-\d\d',w,tmpl['id'])
    if abs((it.get('lc') or 0)-lc)<0.001 and it['pay']: continue
    it['lc']=lc;it['pay']={w:round(lc*it['fx'],3)}
    it['label']=re.sub(r'(USD|AUD) [\d,\.]+k',f"{it['ccy']} {lc:,.0f}k",re.sub(r' \(not needed[^)]*\)','',it['label']))
    if NOTE not in it['note']: it['note']+=NOTE
    changed.append(it)
for it in changed: json.dump(it,open(I+it['id']+'.json','w'))
print(len(changed),[i['id'] for i in changed])
