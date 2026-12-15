const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 const errs=[];p.on("pageerror",e=>errs.push(String(e)));p.on("console",m=>errs.push("C:"+m.text()));
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:'budget',write:true,lev:{shopify:true},levBy:{base:{shopify:true}}});await p.waitForTimeout(300);
 const g=async t=>{const r=await p.evaluate(()=>window.__cfEbE("2026-12-14"));const R={};for(const x of r.rows)R[x.k]=x.v;console.log(t,'ILT fund',Math.round((R.fund||[])[1]||0),'ILT fin',Math.round(R.fin[1]),'ILT end',Math.round(R.end[1]),'grp end',Math.round(R.end[R.end.length-1]),'sel',await p.evaluate(()=>{window.addEventListener('unhandledrejection',e=>console.log('REJ',String(e.reason)));const s=document.getElementById('shpw');console.log('opts',s.options.length,[...s.options].some(o=>o.value==='2027-02-01'));return s?(s.hidden+' '+s.value+' '+s.options.length+' '+s.disabled):'none'}))};
 await g('22mar');
 await p.evaluate(()=>{window.addEventListener('unhandledrejection',e=>console.log('REJ',String(e.reason)));const s=document.getElementById('shpw');console.log('opts',s.options.length,[...s.options].some(o=>o.value==='2027-02-01'));s.disabled=false;s.value='2027-02-01';s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(500);
 await g('1feb');
 console.log(await p.evaluate(()=>JSON.stringify(window.__shp())));console.log(await p.evaluate(()=>window.__cfNote('base').r.lv.find(x=>x[0]==='shopify')[1]));console.log('errs',errs);await b.close()})();
