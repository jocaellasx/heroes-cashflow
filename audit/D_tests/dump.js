// Dumps, per case, entity weekly cats/lines, entity bop/eop, ebEnt, stkData and visible items to /tmp/audD/dump/<case>.json
const H=require('./hD.js');const fs=require('fs');
const CASES=[["sale",{},"Base_NxOff"],["upside",{},"Up_NxOff"],["sale",{nexxus:true},"Base_NxOn"],["upside",{nexxus:true},"Up_NxOn"],["harvest",{},"Down"],
 ["sale",{nexxus:true,refi:true},"Base_NxOn_refi"],["sale",{refi:true},"Base_NxOff_refi"],["harvest",{flexport:true},"Down_flex"],["harvest",{refi:true},"Down_refi"],
 ["sale",{nexxus:true,flexport:true},"Base_NxOn_flex"],["sale",{flexport:true},"Base_NxOff_flex"],["upside",{nexxus:true,refi:true,shopify:true,goglobal:true,flexport:true,hsbc:true},"Up_NxOn_all"],
 ["harvest",{refi:true,shopify:true,goglobal:true,flexport:true,hsbc:true},"Down_all"],["sale",{hsbc:true},"Base_NxOff_hsbc"],["sale",{shopify:true},"Base_NxOff_shopify"],["sale",{goglobal:true},"Base_NxOff_goglobal"],
 ["harvest",{nexxus:true},"Down_nxBtn"]];
const only=process.argv[2];
(async()=>{const D=H.loadDB();const {b,p,errs}=await H.open();fs.mkdirSync('/tmp/audD/dump',{recursive:true});
for(const [s,lev,nm] of CASES){if(only&&!only.split(',').includes(nm))continue;await H.setCase(p,D,s,lev);await p.waitForTimeout(200);
 const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const X=window.__cfC(id);const doc=St.weeks.find(w=>w.id===id);
  const o={W:doc.weeks,fx:doc.fx,ent:{},grp:{bop:X.fc.bop,eop:X.fc.eop},scen:St.scen,up:St.up,lev:St.lev};
  for(const e in X.ed){const d=X.ed[e];const L={};for(const k in (d.lines||{}))L[k]=(d.lines[k]||[]).map(l=>({label:l.label,v:l.v,id:l.id}));o.ent[e]={cats:d.cats,lines:L,bop:X.fc.entities[e]&&X.fc.entities[e].bop,eop:X.fc.entities[e]&&X.fc.entities[e].eop,ccy:d.ccy,fx:d.fx}}
  o.ebE=window.__cfEbE(id);let sk=null;try{sk=stkData(doc,X)}catch(err){sk=String(err)}o.stk=sk;
  o.items=St.items.filter(i=>i.week===id).map(i=>({id:i.id,kind:i.kind,e:i.e,from:i.from,to:i.to,label:i.label,cat:i.cat,sec:i.sec,pay:i.pay,scen:i.scen,hscen:i.hscen,gscen:i.gscen,lever:i.lever,leverOff:i.leverOff,nxf:i.nxf,eline:i.eline,mode:i.mode,note:(i.note||'').slice(0,300)}));
  let ep={};try{for(const it of o.items){}}catch(_){}
  return o});
 fs.writeFileSync('/tmp/audD/dump/'+nm+'.json',JSON.stringify(r));const g=r.grp.eop;console.log(nm,'items',r.items.length,'Dec27',Math.round(g[g.length-1]),'low',Math.round(Math.min(...g)),typeof r.stk);}
console.log('errs',errs.slice(0,5));await b.close()})();
