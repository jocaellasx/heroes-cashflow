const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 for(const sc of ['sale','nosale']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:sc,grow:process.env.GROW||'budget'});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const St=window.__cfSt;const doc=St.weeks.find(w=>w.id==="2026-12-07");const f=x=>Math.round(x);
   const o={scen:St.scen,n:St.items.length,grp:X.fc.eop.map(f),opfcf13:f(X.fc.opfcf?X.fc.opfcf.slice(0,13).reduce((a,b)=>a+b,0):0)};for(const e of Object.keys(X.fc.entities))o[e]=X.fc.entities[e].eop.map(f);
   const ed=St.entdetail["2026-12-07"].entities;o.chk={};for(const e of Object.keys(X.fc.entities)){const fl=X.fc.entities[e].eop.map((v,i)=>v-X.fc.entities[e].bop[i]);}
   o.banner=!!document.querySelector('.scnbar');return o});
 console.log(JSON.stringify(r).slice(0,3000));}
 console.log('errs',errs);await b.close()})();
