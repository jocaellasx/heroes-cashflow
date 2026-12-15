const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:'budget'});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const o={};for(const [e,d] of Object.entries(X.ed||{})){o[e]={};for(const [k,a] of Object.entries(d.cats||{}))o[e][k]=Math.round((a||[]).reduce((s,v)=>s+(+v||0),0))}
  const D=window.__cfWhere("2026-12-07");o._htl=D.rows.find(r=>r.k==="htl").kids.map(k=>[k.t,Math.round(k.v)]);o._eopLast=Math.round(X.fc.eop.slice(-1)[0]);o._bop0=Math.round(X.fc.bop[0]);
  const fcs={};for(const [k,v] of Object.entries(X.fc))if(Array.isArray(v)&&typeof v[0]==='number')fcs[k]=Math.round(v.reduce((a,b)=>a+b,0));o._fcs=fcs;return o});
 console.log(JSON.stringify(r,null,0));await b.close()})();
