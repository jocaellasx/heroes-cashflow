const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [DB,PAGE]=process.argv.slice(2);const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);if(!fs.existsSync(d))return [];return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
 const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const st=col('settings').find(s=>s.__id==='main')||{};
 const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
 const b=await chromium.launch();const p=await (await b.newContext()).newPage();await p.route('https://fonts.googleapis.com/**',r=>r.abort());
 await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync(PAGE,'utf8')+'</body></html>');
 await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:st,scen,scenario:'sale',grow:'budget'});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-07");const o={};for(const [e,d] of Object.entries(X.ed||{})){o[e]={};for(const [k,a] of Object.entries(d.cats||{}))o[e][k]=Math.round((a||[]).reduce((s,v)=>s+(+v||0),0))}
  const D=window.__cfWhere("2026-12-07");const doc0w=window.__cfSt.weeks.find(w=>w.id==="2026-12-07").weeks;const E=X.fc.entities;o._ek=Object.keys(E.TUT);o._chk={};
for(const e of Object.keys(E)){const en=E[e];const cs=Object.values(X.ed[e].cats);const net=D.P.map(p=>p.idx.reduce((a,i)=>a+cs.reduce((s,c)=>s+(+(c||[])[i]||0),0),0));
 const d=D.P.map(p=>{const a=p.idx[0],b=p.idx[p.idx.length-1];return (en.eop?en.eop[b]:0)-(en.bop?en.bop[a]:0)});o._chk[e]=net.map((v,k)=>Math.round(d[k]-v))}o._gap=D.P.map(p=>{const b=p.idx[p.idx.length-1];return Math.round(X.fc.eop[b]-Object.values(E).reduce((a,en)=>a+en.eop[b],0))});o._gap0=Math.round(X.fc.bop[0]-Object.values(E).reduce((a,en)=>a+en.bop[0],0));
o._wk=[];for(let i=20;i<56;i++){const g=X.fc.eop[i]-Object.values(E).reduce((a,en)=>a+en.eop[i],0);o._wk.push([doc0w[i],Math.round(g)])};o._cd={};for(const S of X.fc.sections){let g=0;const ll={};for(let i=30;i<56;i++){const ent=Object.keys(E).reduce((a,e)=>a+(+((X.ed[e].cats[S.id]||[])[i])||0),0);g+=(+S.total[i]||0)-ent}o._cd[S.id]=Math.round(g);
 if(Math.abs(g)>5)o['_L_'+S.id]=S.lines.map(l=>[l.label,Math.round(l.v.slice(30,56).reduce((a,b)=>a+(+b||0),0)),Math.round(l.v.slice(20,29).reduce((a,b)=>a+(+b||0),0))])};{const S=X.fc.sections.find(s=>s.id==="mkt");o._by=S.lines.map(l=>[l.label,l.by?Object.fromEntries(Object.entries(l.by).map(([e,a])=>[e,Math.round((a||[]).slice(30,56).reduce((x,y)=>x+(+y||0),0))])):null]);o._entmkt=Object.fromEntries(Object.keys(E).map(e=>[e,Math.round((X.ed[e].cats.mkt||[]).slice(30,56).reduce((x,y)=>x+(+y||0),0))]))}o._eopLast=Math.round(X.fc.eop.slice(-1)[0]);o._bop0=Math.round(X.fc.bop[0]);
  const fcs={};for(const [k,v] of Object.entries(X.fc))if(Array.isArray(v)&&typeof v[0]==='number')fcs[k]=Math.round(v.reduce((a,b)=>a+b,0));o._fcs=fcs;return o});
 console.log(JSON.stringify(r,null,0));await b.close()})();
