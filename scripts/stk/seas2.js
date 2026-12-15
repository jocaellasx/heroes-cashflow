const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 const out={};
 for(const g of ['budget','flat']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:g});await p.waitForTimeout(300);
 out[g]=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const W=window.__cfSt.weeks.find(w=>w.id==="2026-12-07").weeks;const I=W.map((w,i)=>w>="2027-01-01"?i:-1).filter(i=>i>=0);
  const s=a=>Math.round(I.reduce((t,i)=>t+(+((a||[])[i])||0),0));const o={};
  for(const e of ["TUT","ILT","SMO"]){const d=X.ed[e];o[e]={cats:Object.fromEntries(Object.entries(d.cats).map(([k,v])=>[k,s(v)])),lines:{}};
   for(const [k,ls] of Object.entries(d.lines||{}))o[e].lines[k]=ls.map(l=>[l.label,s(l.v),l.v.map(x=>+x||0)]).filter(x=>Math.abs(x[1])>=40)}o.W=W;{}
  return o})}
 fs.writeFileSync('/tmp/stk/seas2.json',JSON.stringify(out));await b.close()})();
