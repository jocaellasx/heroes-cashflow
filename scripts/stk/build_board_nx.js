// builds the BOARD workbook from a full dump of the live dashboard DB: node build_board.js <dbdir> <page.html> <exceljs.js> <out.xlsx>
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE,XJS,OUT]=process.argv.slice(2);
const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});
 const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}
 const notes={};for(const n of col('notes')){const id=n.__id;delete n.__id;notes[id]=n}
 const recon={};for(const n of col('recon')){const id=n.__id;delete n.__id;recon[id]=n}
 const st=col('settings').find(s=>s.__id==='main')||{};delete st.__id;
 const src={};for(const n of col('src')){const id=n.__id;delete n.__id;src[id]=n}
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const months=col("months").map(m=>{m.id=m.__id;delete m.__id;return m});
 const b=await chromium.launch();const errs=[];const p=await (await b.newContext()).newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon,months,notes,settings:st,scen,src,scenario:process.env.SCEN||'sale',grow:process.env.GROW||'budget',lev:JSON.parse(process.env.LEV||'{}'),levBy:JSON.parse(process.env.LEVBY||'{}')});
 if(process.env.HZ)await p.evaluate(h=>{window.__cfSt.horizon=h},process.env.HZ);
 await p.addScriptTag({path:XJS});if(process.env.JSZ!=='0')await p.addScriptTag({path:'/opt/node-tools/node_modules/jszip/dist/jszip.min.js'});
 const r=await p.evaluate(async()=>{const f=await window.__cfBoardX();const u=new Uint8Array(f.buf);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return [btoa(s),f.name]});
 fs.writeFileSync(OUT,Buffer.from(r[0],'base64'));console.log('built',r[1],'errors',JSON.stringify(errs));await b.close();if(errs.length)process.exit(1)})();
