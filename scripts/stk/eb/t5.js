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
 const R=await p.evaluate(()=>{const St=window.__cfSt;const doc=St.weeks.find(w=>w.id===St.cur);const X=window.__cfC(St.cur);
 const W=doc.weeks;const yr=i=>W[i]>="2027-01-01"&&W[i]<="2027-12-31";const T=a=>(a||[]).reduce((s,v,i)=>s+(yr(i)?(+v||0):0),0);
 const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,EBCT=/corporat|income tax|^SMO extra/i;const out={};
 for(const e of Object.keys(X.ed)){const d=X.ed[e];const o={};for(const k of Object.keys(d.cats||{})){if(["one","ic","fund","int"].includes(k))continue;
   let v=T(d.cats[k]);if(k==="pos")for(const l of (d.lines.pos||[]))if(FIN.test(l.label))v-=T(l.v);o[k]=Math.round(v)}
   o.lines={};for(const k of Object.keys(d.lines||{}))if(!["one","ic","fund","int"].includes(k))o.lines[k]=(d.lines[k]||[]).map(l=>[l.label,Math.round(T(l.v))]).filter(x=>Math.abs(x[1])>=100);out[e]=o}
 const ct={};for(const it of (doc.items||[]))0;return JSON.stringify(out)});require('fs').writeFileSync('/tmp/stk/eb/ent27_'+(process.env.SC||'sale')+'.json',R);await b.close()})();