const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 for(const g of ['budget']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:g});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const doc=window.__cfSt.weeks.find(w=>w.id==="2026-12-07");const W=doc.weeks;
  const I=W.map((w,i)=>true?i:-1).filter(i=>i>=0);const o={_bop:X.bop?X.bop[0]:null,_eop:X.eop?X.eop.slice(-1)[0]:null};
  for(const e of Object.keys(X.ed)){o[e]={};for(const [c,v] of Object.entries(X.ed[e].cats)){const s=I.reduce((a,i)=>a+(+v[i]||0),0);if(Math.abs(s)>=1)o[e][c]=Math.round(s)}}
  const lines={};for(const e of ['TUT','ILT','SMO','HTL']){lines[e]={};for(const [c,arr] of Object.entries(X.ed[e].lines||{})){for(const l of arr){const s=I.reduce((a,i)=>a+(+l.v[i]||0),0);if(Math.abs(s)>=400)lines[e][c+'|'+l.label]=Math.round(s)}}}
  return {o,lines}});
 console.log(g,JSON.stringify(r))}
 await b.close()})();
