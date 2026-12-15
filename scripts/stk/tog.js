const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:'budget'});
 const rd2=()=>p.evaluate(()=>{const X=window.__cfC("2026-12-07");const e=X.fc?X.fc.eop||X.eop:null;const St=window.__cfSt;return {grow:St.grow,n:St.items.length,last:(X.eop||X.fc.eop).slice(-1)[0]}});
 console.log('budget',JSON.stringify(await rd2()));
 await p.click('#grw button[data-g="flat"]');await p.waitForTimeout(300);console.log('click flat',JSON.stringify(await rd2()));
 // simulate snapshot: replace items with fresh full list
 await p.evaluate(it=>{window.__cfSt.items=it.map(x=>Object.assign({},x));},items);await p.click('#grw button[data-g="flat"]');await p.waitForTimeout(300);console.log('after snapshot flat',JSON.stringify(await rd2()));
 await p.click('#grw button[data-g="budget"]');await p.waitForTimeout(300);console.log('click budget',JSON.stringify(await rd2()));
 await b.close()})();
