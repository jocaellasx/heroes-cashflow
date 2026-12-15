const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE,GROW]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'nosale',grow:GROW||'budget'});await p.waitForTimeout(300);
 const o=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const W=window.__cfSt.weeks.find(w=>w.id==="2026-12-07").weeks;const o={W,keys:Object.keys(X),fl:Object.keys(X.ed.ONC.cats)};
  for(const e of ["ONC","KGP","BOB","HTL"]){const d=X.ed[e];o[e]={eop:(X.fc.entities[e]||{}).eop,ic:(d.lines.ic||[]).map(l=>[l.label,l.v.map(x=>+x||0)])}}return o});
 fs.writeFileSync('/tmp/stk/ns_ent.json',JSON.stringify(o));await b.close()})();
