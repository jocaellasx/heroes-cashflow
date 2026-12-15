const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const months=col('months').map(m=>{m.id=m.__id;delete m.__id;return m});
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months,notes:{},settings:st,scen,scenario:process.env.SC||'sale',grow:'budget'});await p.waitForTimeout(300);
 const R=await p.evaluate(()=>{const St=window.__cfSt;const X=window.__cfC(St.cur);const d=St.weeks.find(w=>w.id===St.cur);const W=d.weeks;const yi=W.map((w,i)=>w>="2027-01-01"&&w<="2027-12-31"?i:-1).filter(i=>i>=0);const T=a=>yi.reduce((s,i)=>s+(+((a||[])[i])||0),0);const o={};for(const e of ["BOB","ONC"]){const c=X.ed[e].cats;o[e]={};for(const k in c)o[e][k]=Math.round(T(c[k]));const en=X.fc.entities[e];o[e].bop=en.bop[yi[0]];o[e].eop=en.eop[yi[yi.length-1]];o[e].sumnet=0;for(const i of yi)o[e].sumnet+=en.eop[i]-en.bop[i]}return JSON.stringify(o)});console.log(R);await b.close()})();
