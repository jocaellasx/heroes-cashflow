const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 const errs=[];p.on("pageerror",e=>errs.push(String(e)));
 for(const [s,lev,levBy] of [["sale",{},{}],["sale",{},{base:{nexxus:true},up:{nexxus:true,hsbc:true},down:{flexport:true}}]]){
  await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:s,grow:'budget',lev,levBy});await p.waitForTimeout(300);
  const r=await p.evaluate(()=>({base:window.__cfNote("base"),up:window.__cfNote("up"),down:window.__cfNote("down")}));console.log("=====",JSON.stringify(lev),s);for(const k of ["base","up","down"]){console.log("##",k);for(const x of r[k].r.A)console.log(" -",x)}if(levBy.base)console.log("HTMLbase",r.base.h);console.log("common",r.base.r.common.join(" | "));console.log("lv",r.base.r.lv.map(x=>x[1]).join(" | "));console.log("HTML",r.base.h.length);continue;
  console.log('==',s,JSON.stringify(lev),r.cols.join('|'));for(const x of r.rows)console.log(x.k.padEnd(6),x.v.map(v=>Math.round(v)).join('\t'));
 }
 console.log('errs',errs.slice(0,3));await b.close()})();
