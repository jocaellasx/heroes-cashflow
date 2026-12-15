const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const months=col('months').map(m=>{m.id=m.__id;delete m.__id;return m});
 const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1500,height:1100}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months,notes:{},settings:st,scen,scenario:'sale',grow:'budget'});await p.waitForTimeout(400);
 await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-sec]')].find(x=>x.dataset.sec==='where');b&&b.click()});await p.waitForTimeout(400);
 await p.screenshot({path:'/tmp/stk/hz/wc1.png',fullPage:false});
 await p.click('[data-wcq="2027-01-04|2027-06-28"]');await p.waitForTimeout(300);
 await p.click('[data-wcg="m"]');await p.waitForTimeout(300);
 const t=await p.evaluate(()=>{const s=document.querySelector('#where');return s?s.innerText.slice(0,1500):'none'});
 await p.screenshot({path:'/tmp/stk/hz/wc2.png',fullPage:true});
 console.log(t);console.log('ERR',errs);await b.close()})();
