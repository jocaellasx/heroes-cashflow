const H=require('./h.js');const fs=require('fs');
(async()=>{const D=H.loadDB();const {b,p,errs}=await H.open();const res={};
for(const [s,lev,nm] of H.CASES){await H.setCase(p,D,s,lev);
 const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const X=window.__cfC(id);const d=St.weeks.find(w=>w.id===id);const fc=X.fc,ed=X.ed,N=d.weeks.length;const o={N,errs:[]};
  const mx=(a)=>a.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  // 1 roll
  o.g_roll=mx(fc.eop.map((v,i)=>v-fc.bop[i]-fc.net[i]));o.g_cont=mx(fc.bop.slice(1).map((v,i)=>v-fc.eop[i]));
  // 2 group vs entity
  const E=Object.keys(fc.entities);o.ents=E;o.g_vs_ent=mx(fc.eop.map((v,i)=>v-E.reduce((a,e)=>a+fc.entities[e].eop[i],0)));
  o.g_vs_ent_w=fc.eop.map((v,i)=>v-E.reduce((a,e)=>a+fc.entities[e].eop[i],0)).map(x=>Math.round(x*10)/10);
  o.bop0_vs_ent=fc.bop[0]-E.reduce((a,e)=>a+fc.entities[e].bop[0],0);
  // 3 entity roll and flow vs cats
  o.ent={};for(const e of E){const en=fc.entities[e];const cats=ed[e]?ed[e].cats:{};const cs=Array.from({length:N},(_,i)=>Object.values(cats).reduce((a,v)=>a+(+v[i]||0),0));
   const lines=ed[e]&&ed[e].lines||{};const linesVsCats={};for(const k of Object.keys(cats)){const L=lines[k]||[];const dd=mx(cats[k].map((v,i)=>v-L.reduce((a,l)=>a+(+l.v[i]||0),0)));if(dd>0.5)linesVsCats[k]=Math.round(dd)}
   o.ent[e]={roll:mx(en.eop.map((v,i)=>v-en.bop[i]-(en.flow?en.flow[i]:0))),cont:mx(en.bop.slice(1).map((v,i)=>v-en.eop[i])),eopDelta_vs_cats:mx(en.eop.map((v,i)=>(v-en.bop[i])-cs[i])),flowLen:en.flow&&en.flow.length,linesVsCats,close:Math.round(en.eop[N-1]),min:Math.round(Math.min(...en.eop)),bop0:en.bop[0]}}
  // 4 IC
  o.ic_net=mx(Array.from({length:N},(_,i)=>E.reduce((a,e)=>a+((ed[e]&&ed[e].cats.ic)?+ed[e].cats.ic[i]||0:0),0)));
  o.ic_net_w=Array.from({length:N},(_,i)=>Math.round(E.reduce((a,e)=>a+((ed[e]&&ed[e].cats.ic)?+ed[e].cats.ic[i]||0:0),0)));
  // 5 sections
  o.sec_tot=mx(Array.from({length:N},(_,i)=>fc.sections.reduce((a,s)=>a+s.total[i]-s.lines.reduce((b,l)=>b+l.v[i],0),0)));
  o.sec_tot_by={};for(const s of fc.sections){const d=mx(s.total.map((t,i)=>t-s.lines.reduce((b,l)=>b+l.v[i],0)));if(d>0.5)o.sec_tot_by[s.id]=Math.round(d)}
  o.net_vs_sec=mx(fc.net.map((v,i)=>v-fc.sections.reduce((a,s)=>a+s.total[i],0)));
  o.net_vs_sec_w=fc.net.map((v,i)=>Math.round(v-fc.sections.reduce((a,s)=>a+s.total[i],0)));
  // lines by entity vs entity cats
  o.by_vs_line={};for(const s of fc.sections)for(const l of s.lines){if(!l.by)continue;const d=mx(l.v.map((v,i)=>v-l.by.reduce((a,b)=>a+(+b.v[i]||0),0)));if(d>0.5)o.by_vs_line[s.id+'/'+l.id]=Math.round(d)}
  // sec vs sum of entity cats (group by category)
  const CM={cobros:'cobros',pos:'pos',mkt:'mkt',log:'log',opex:'opex',int:'int',tax:'tax',one:'one',fund:'fund'};o.sec_vs_entcats={};
  for(const s of fc.sections){const d=s.total.map((t,i)=>t-E.reduce((a,e)=>a+((ed[e]&&ed[e].cats[s.id])?+ed[e].cats[s.id][i]||0:0),0));const m=mx(d);if(m>0.5)o.sec_vs_entcats[s.id]={max:Math.round(m),sum:Math.round(d.reduce((a,b)=>a+b,0))}}
  o.entcats_not_in_sections={};for(const e of E)for(const k of Object.keys(ed[e]?ed[e].cats:{}))if(!fc.sections.find(s=>s.id===k)){const t=ed[e].cats[k].reduce((a,b)=>a+(+b||0),0);if(Math.abs(t)>0.5)o.entcats_not_in_sections[e+'.'+k]=Math.round(t)}
  o.close=Math.round(fc.eop[N-1]);o.low=Math.round(Math.min(...fc.eop));o.lowW=d.weeks[fc.eop.indexOf(Math.min(...fc.eop))];
  // ebEnt
  const eb=window.__cfEbE(id);o.ebE={cols:eb.cols,un:(eb.rows.find(r=>r.k==='un')||{}).v.map(x=>Math.round(x)),end:(eb.rows.find(r=>r.k==='end')||{}).v.map(x=>Math.round(x)),ebc:(eb.rows.find(r=>r.k==='ebc')||{}).v.map(x=>Math.round(x)),eb0:(eb.rows.find(r=>r.k==='eb0')||{}).v.map(x=>Math.round(x)),nwc:(eb.rows.find(r=>r.k==='nwc')||{}).v.map(x=>Math.round(x))};
  const ebd=window.__cfEb(id);o.ebData_un=ebd.un.map(x=>Math.round(x));o.ebData_ebitda=Math.round(ebd.rows.find(r=>r.k==='ebitda').v.reduce((a,b)=>a+b,0));o.ebData_nwc=Math.round(ebd.rows.find(r=>r.k==='nwc').v.reduce((a,b)=>a+b,0));
  const wc=window.__cfWhere(id);const oth=wc.rows.find(r=>r.k==='oth');o.wc_oth=oth?oth.v.map(x=>Math.round(x)):null;o.wc_rows=wc.rows.map(r=>[r.k,Math.round(r.v.reduce((a,b)=>a+b,0)),(r.kids||[]).filter(k=>/^Other/.test(k.t)).map(k=>Math.round(k.v))]);
  return o});
 res[nm]=r;console.log('==',nm,JSON.stringify({close:r.close,low:r.low,lowW:r.lowW,g_roll:r.g_roll,g_cont:r.g_cont,g_vs_ent:r.g_vs_ent,bop0_vs_ent:r.bop0_vs_ent,ic_net:r.ic_net,sec_tot:r.sec_tot,sec_tot_by:r.sec_tot_by,net_vs_sec:r.net_vs_sec,by_vs_line:r.by_vs_line,sec_vs_entcats:r.sec_vs_entcats,ecns:r.entcats_not_in_sections}));
 for(const e in r.ent){const x=r.ent[e];if(x.roll>0.01||x.cont>0.01||x.eopDelta_vs_cats>0.5||Object.keys(x.linesVsCats).length)console.log('  ent',e,JSON.stringify(x))}
 console.log('  ebEnt',JSON.stringify(r.ebE));console.log('  ebData un',r.ebData_un.join(','),'ebitda',r.ebData_ebitda,'nwc',r.ebData_nwc);console.log('  wc oth',r.wc_oth&&r.wc_oth.join(','),JSON.stringify(r.wc_rows));
}
fs.writeFileSync('/tmp/audA/inv.json',JSON.stringify(res));console.log('errs',errs.slice(0,5));await b.close()})();
