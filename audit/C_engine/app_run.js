// Workstream C: headless runner of the APP (frozen v189 + read-only __cfX hook only) used as the reference
// for the independent Python engine. Reads a jobs file, writes a results file. Never writes to the db.
// usage: NODE_PATH=$(npm root -g) node app_run.js <jobs.json> <out.json>
//   jobs = {db, page, runs:[{name, scenario:"sale"|"upside"|"harvest", lev:{...}, add:[items], drop:[ids], patch:{id:{field:val}}, weekPatch:{entities:{E:{eopShift}}}}], sequential:true}
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [JOBS,OUT]=process.argv.slice(2);const J=JSON.parse(fs.readFileSync(JOBS));
const rd=f=>JSON.parse(fs.readFileSync(f));
const DB=J.db||'/home/user/heroes-cashflow/audit/frozen_v189/db';const PAGE=J.page||'/tmp/audC/page_v189_hooksC.html';
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
function loadDB(){const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};delete st.__id;
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}const src={};for(const n of col('src')){const id=n.__id;delete n.__id;src[id]=n}
 const months=col('months').map(m=>{m.id=m.__id;delete m.__id;return m});const recon={};for(const n of col('recon')){const id=n.__id;delete n.__id;recon[id]=n}
 const notes={};for(const n of col('notes')){const id=n.__id;delete n.__id;notes[id]=n}
 return {weeks,items,entdetail,settings:st,scen,src,months,recon,notes}}
(async()=>{const D0=loadDB();const b=await chromium.launch();let p=null;const errs=[];
 const fresh=async()=>{if(p)await p.close();p=await (await b.newContext()).newPage();await p.route('**/*',r=>{const u=r.request().url();if(u.startsWith('http'))return r.abort();return r.continue()});
  p.on('pageerror',e=>errs.push(String(e)));await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>')};
 await fresh();const res={};
 for(const R of J.runs){if(R.fresh)await fresh();const D=JSON.parse(JSON.stringify(D0));
  if(R.drop){const s=new Set(R.drop);D.items=D.items.filter(i=>!s.has(i.id))}
  if(R.patch)for(const it of D.items)if(R.patch[it.id])Object.assign(it,R.patch[it.id]);
  if(R.add)D.items=D.items.concat(R.add);
  if(R.weekPatch){const w=D.weeks.find(x=>x.id==='2026-12-14');const f=w.forecast;let g=0;for(const [e,o] of Object.entries(R.weekPatch.entities||{})){const s=o.eopShift||0;g+=s;const en=f.entities[e];en.bop=en.bop.map(v=>v+s);en.eop=en.eop.map(v=>v+s);if(w.openingBank)w.openingBank[e]=(w.openingBank[e]||0)+s}f.bop=f.bop.map(v=>v+g);f.eop=f.eop.map(v=>v+g)}
  const s=R.scenario,lev=R.lev||{};const levBy=R.levBy||{base:s==='sale'?lev:{},up:s==='upside'?lev:{},down:s==='harvest'?lev:{}};
  const e0=errs.length;
  await p.evaluate(o=>window.__cfTest(o),{weeks:D.weeks,items:D.items,entdetail:D.entdetail,recon:D.recon,months:D.months,notes:D.notes,settings:D.settings,scen:D.scen,src:D.src,scenario:s,grow:'budget',lev,levBy});
  await p.waitForTimeout(50);
  const X=await p.evaluate(()=>window.__cfX('2026-12-14'));
  const RAW=await p.evaluate(()=>window.__cfRawC('2026-12-14'));
  let E=null;if(R.ebe)E=await p.evaluate(()=>window.__cfEbE('2026-12-14'));
  res[R.name]={raw:RAW,weekly:X,ebe:E,errs:errs.slice(e0)}}
 fs.writeFileSync(OUT,JSON.stringify(res));await b.close()})();
