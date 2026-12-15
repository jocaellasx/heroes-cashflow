// shared harness: loads frozen db into frozen v189 page (+__cfX hook only)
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
const CASES=[["sale",{},"Base_NxOff"],["upside",{},"Up_NxOff"],["sale",{nexxus:true},"Base_NxOn"],["upside",{nexxus:true},"Up_NxOn"],["harvest",{},"Down"]];
async function open(){const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http'))return r.abort();return r.continue()});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())});
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');return {b,p,errs}}
async function setCase(p,D,s,lev,extra){const levBy={base:s==='sale'?lev:{},up:s==='upside'?lev:{},down:{}};
 await p.evaluate(o=>window.__cfTest(o),Object.assign({weeks:D.weeks,items:D.items,entdetail:D.entdetail,recon:D.recon,months:D.months,notes:D.notes,settings:D.settings,scen:D.scen,src:D.src,scenario:s,grow:'budget',lev,levBy},extra||{}));}
module.exports={loadDB,CASES,open,setCase,rd};
