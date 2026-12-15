const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 for(const s of ['sale','nosale','harvest']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:s,grow:'budget'});await p.waitForTimeout(300);
 const o=await p.evaluate(()=>{const D=window.__cfEb("2026-12-07");const T=v=>Math.round(v.reduce((a,b)=>a+b,0));
   const r=[["EBITDA",D.ebitda],...D.eb.map(k=>["  "+k.t,k.p]),...D.wc.flatMap(x=>[[x.t,x.v],...x.kids.map(k=>["  "+k.t,k.p])]),["OPCF",D.op],...D.below.flatMap(x=>[[x.t,x.v],...x.kids.map(k=>["  "+k.t,k.p])]),["res",D.res],["net",D.net],["start",D.start],["end",D.end]];
   return r.map(([t,v])=>t.slice(0,60).padEnd(60)+" "+v.map(x=>String(Math.round(x)).padStart(6)).join("")+" | "+T(v)).join("\n")});
 console.log("=== "+s+"\n"+o)}
 // render tab
 await p.evaluate(()=>{const bt=document.querySelector('[data-sec="ebitda"]');bt&&bt.click()});await p.waitForTimeout(500);
 await p.screenshot({path:'/tmp/stk/eb/tab.png',fullPage:true});
 console.log("errs",errs);await b.close()})();
