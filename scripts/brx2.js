const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE,HZ,LEV]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();
 const errs=[];p.on("pageerror",e=>errs.push(String(e)));p.on("console",m=>{if(m.type()==="error")errs.push(m.text().slice(0,400))});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 const wid=weeks.map(w=>w.id).sort().pop();const out={};
 for(const [s,lev,nm] of [["sale",{},"Base_NexxusOff"],["upside",{},"Upside_NexxusOff"],["sale",{nexxus:true},"Base_NexxusOn"],["upside",{nexxus:true},"Upside_NexxusOn"],["harvest",{},"Downside"]]){const levBy={base:lev,up:lev,down:{}};
  await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:s,grow:'budget',lev,levBy});await p.waitForTimeout(500);
  out[nm]=await p.evaluate(wid=>{window.__EBX={};const E=window.__cfEbE(wid);return {cols:E.cols,ents:E.ents,rows:E.rows.map(r=>({k:r.k,t:r.t,v:r.v,kid:!!r.kid,b:!!r.b})),X:window.__EBX}},wid)}
 fs.writeFileSync(process.env.OUT,JSON.stringify(out));console.log('errs',errs.length,errs.slice(0,3));await b.close()})();
