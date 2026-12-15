const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1400,height:1000}})).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 for(const sc of ['sale','nosale'])for(const g of ['budget','flat']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:sc,grow:g});await p.waitForTimeout(300);
 await p.evaluate(()=>{const b=document.querySelector('[data-sec="where"]');b&&b.click()});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const doc=window.__cfSt.weeks.find(w=>w.id==="2026-12-07");
   const d=window.__cfWhere("2026-12-07");if(!d)return 'no wcData';
   const T=d.tot;const tot=()=>d.rows.map(r=>[r.k,Math.round(T(r.v)),(r.kids||[]).length]);
   return {keys:Object.keys(d),rows:tot(),start:d.start.map(Math.round),end:d.end.map(Math.round),low:d.low,eopX:X.eop?Math.round(X.eop.slice(-1)[0]):null,txt:(document.querySelector('main')||document.body).innerText.slice(0,600)}});
 console.log(sc,g,JSON.stringify(r).slice(0,2500));
 await p.screenshot({path:`/tmp/stk/where_${sc}_${g}.png`,fullPage:false});}
 console.log('ERR',errs);await b.close()})();
