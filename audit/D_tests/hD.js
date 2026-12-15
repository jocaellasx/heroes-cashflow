// D harness: frozen v189 page + read-only __cfX hook (built by audit/A_tests/build_hooks_page.py into /tmp/audA/page_v189_hooks.html)
// Loads audit/frozen_v189/db; read only.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const DB=process.env.DB||'/home/user/heroes-cashflow/audit/frozen_v189/db';const PAGE=process.env.PAGE||'/tmp/audA/page_v189_hooks.html';
const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
function loadDB(){const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};delete st.__id;
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}const src={};for(const n of col('src')){const id=n.__id;delete n.__id;src[id]=n}
 const months=col('months').map(m=>{m.id=m.__id;delete m.__id;return m});const recon={};for(const n of col('recon')){const id=n.__id;delete n.__id;recon[id]=n}
 const notes={};for(const n of col('notes')){const id=n.__id;delete n.__id;notes[id]=n}
 return {weeks,items,entdetail,settings:st,scen,src,months,recon,notes}}
async function open(){const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http'))return r.abort();return r.continue()});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');return {b,p,errs}}
async function setCase(p,D,s,lev){const key=s==='sale'?'base':s==='upside'?'up':'down';const levBy={base:{},up:{},down:{}};levBy[key]=lev;
 await p.evaluate(o=>window.__cfTest(o),{weeks:D.weeks,items:D.items,entdetail:D.entdetail,recon:D.recon,months:D.months,notes:D.notes,settings:D.settings,scen:D.scen,src:D.src,scenario:s,grow:'budget',lev,levBy});}
module.exports={loadDB,open,setCase,rd};
