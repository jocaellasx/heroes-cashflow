const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of H.CASES){await H.setCase(p,D,s,lev);
const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const d=St.weeks.find(w=>w.id===id);const X=window.__cfC(id);const fc=X.fc,ed=X.ed,W=d.weeks;const o={below:[],sweepBelow:[],raw_ic:{},item_ic:{},tutOut:0};
 const raw=St.entdetail[id].entities;const mn=e=>e==='SMO'?250:200;
 for(const e of Object.keys(fc.entities)){const en=fc.entities[e];o.raw_ic[e]=Math.round((raw[e].cats.ic||[]).reduce((a,b)=>a+b,0));
  const ic=ed[e].cats.ic||[];
  for(let i=0;i<W.length;i++){if(en.eop[i]<mn(e)-0.5&&e!=='HTL')o.below.push([e,W[i],Math.round(en.eop[i])]);if(ic[i]<-0.5&&en.eop[i]<mn(e)-0.5)o.sweepBelow.push([e,W[i],Math.round(ic[i]),Math.round(en.eop[i])]);if(e==='TUT'&&ic[i]<-0.5)o.tutOut+=ic[i]}}
 for(const it of St.items.filter(i=>i.week===id&&i.kind==='ic')){for(const v of Object.values(it.pay||{})){o.item_ic[it.from]=(o.item_ic[it.from]||0)-v;o.item_ic[it.to]=(o.item_ic[it.to]||0)+v}}
 for(const k in o.item_ic)o.item_ic[k]=Math.round(o.item_ic[k]);
 o.smallSweeps=[];for(const it of St.items.filter(i=>i.week===id&&i.kind==='ic'))for(const [w,v] of Object.entries(it.pay||{}))if(Math.abs(v)<50-0.5&&Math.abs(v)>0.5)o.smallSweeps.push([it.id,w,Math.round(v)]);
 const g=fc.eop;o.gBelow4000=W.filter((w,i)=>g[i]<4000).length;o.gMin=Math.round(Math.min(...g));
 return o});
console.log('==',nm,'raw forecast ic',JSON.stringify(r.raw_ic),'items ic',JSON.stringify(r.item_ic),'TUT out',Math.round(r.tutOut));
console.log('  below min (non-HTL) count',r.below.length,JSON.stringify(r.below.slice(0,12)));console.log('  sweep-out in week closing below min',JSON.stringify(r.sweepBelow.slice(0,10)));console.log('  ic <50',r.smallSweeps.length,JSON.stringify(r.smallSweeps.slice(0,5)),'group wks<4M',r.gBelow4000,'gmin',r.gMin)}
await b.close()})();
