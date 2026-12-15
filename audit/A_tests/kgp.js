const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();await H.setCase(p,D,'sale',{nexxus:true});
const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const d=St.weeks.find(w=>w.id===id);const X=window.__cfC(id);const ed=X.ed,W=d.weeks,o={};
 for(const e of ['KGP','ONC','BOB']){const c=ed[e].cats;const after={};for(const k in c){let t=0;for(let i=0;i<W.length;i++)if(W[i]>='2027-02-01')t+=c[k][i];if(Math.abs(t)>0.5)after[k]=Math.round(t)}o[e]=after}
 o.kgpic=W.map((w,i)=>[w,Math.round(ed.KGP.cats.ic[i])]).filter(x=>x[1]);
 o.nx=St.items.filter(i=>i.week===id&&i.kind==='exc'&&(i.cat==='Nexxus proceeds'||/nexxus/i.test(i.label))).map(i=>[i.id,i.e,i.label.slice(0,60),Object.entries(i.pay).map(([w,v])=>w+':'+Math.round(v)).join(' ')]);
 o.nxall=St.__s.rI.filter(i=>i.week===id&&(i.cat==='Nexxus proceeds')).map(i=>[i.id,i.e,i.scen,i.hscen,Math.round(Object.values(i.pay).reduce((a,b)=>a+b,0))]);
 return o});
console.log(JSON.stringify(r,null,1).slice(0,4000));await b.close()})();
