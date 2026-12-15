const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 const out={};const errs=[];p.on("pageerror",e=>errs.push(String(e)));p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});
 for(const s of (process.env.VIEWS||"sale,upside,harvest,nosale").split(","))for(const g of ['budget']){
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:s,grow:g,lev:JSON.parse(process.env.LEV||'{}')});await p.waitForTimeout(300);
 out[s]=await p.evaluate(()=>{const S=window.__cfSt;const r={sec:S.sec,cur:S.cur};const bs=[...document.querySelectorAll("#stabs button")];const b=bs.find(x=>x.dataset.sec==="summary");if(b)b.click();const t=document.body.innerText;const i=t.indexOf("Buttons");r.btn=t.slice(i,i+3000).split("\n").filter(x=>x.includes("Impact")).map(x=>x.slice(0,40)+" ... "+x.slice(x.indexOf("Impact")));const o=[...document.querySelectorAll("#stabs button")].find(x=>x.dataset.sec==="overview");if(o)o.click();r.ov=[...document.querySelectorAll(".ovlv.on")].map(x=>x.textContent);return r;});if(0)await p.evaluate(()=>{const X=window.__cfC("2026-12-14");const W=window.__cfSt.weeks.find(w=>w.id==="2026-12-14").weeks;
  const o={W,ent:{},eop:X.fc.eop,secs:X.fc.sections.map(s=>({id:s.id,label:s.label,total:s.total,lines:s.lines.map(l=>({id:l.id,label:l.label,v:l.v}))}))};
  for(const [e,d] of Object.entries(X.ed)){o.ent[e]={cats:d.cats,lines:{}};for(const [k,ls] of Object.entries(d.lines||{}))o.ent[e].lines[k]=ls.map(l=>[l.label,l.v])}
  if(X.fc.entities)for(const [e,en] of Object.entries(X.fc.entities))o.ent[e]&&(o.ent[e].eop=en.eop);
  return o})}
 console.log(JSON.stringify(out,null,1));console.log("ERRS",errs.slice(0,5));await b.close()})();
