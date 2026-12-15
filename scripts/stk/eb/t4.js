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
 const R=await p.evaluate(()=>{const R=window.__cfEbT(window.__cfSt.cur);return R.L.map(r=>r.t.padEnd(50)+" FY26 "+(r.v26.length?Math.round(+r.v26[r.v26.length-1]||0):"-")+" FY27 "+Math.round(r.v27[r.v27.length-1])+" gap "+(r.gap==null?"-":Math.round(r.gap))).join("\n")});console.log(R);await b.close()})();
