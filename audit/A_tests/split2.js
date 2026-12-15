const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of [H.CASES[0],H.CASES[4]]){await H.setCase(p,D,s,lev);
const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const d=St.weeks.find(w=>w.id===id);const fc=d.forecast;const out={};
 for(const it of St.items.filter(i=>i.week===id&&i.kind==='adj'&&i.split&&i.split.length)){const s=fc.sections.find(x=>x.id===it.sec);if(!s)continue;
  const L0=(s.lines.find(l=>l.id===it.line))||s.lines[0];
  for(const p of it.split){if(s.lines.find(l=>l.id===p.cl))continue;const vals=p.v?Object.values(p.v):Object.values(it.pay||{}).map(x=>x*(+p.sh||0));const g=vals.reduce((a,b)=>a+Math.abs(+b||0),0);const k=it.sec+'->'+L0.id+' | el='+(p.el||'').slice(0,28);out[k]=(out[k]||0)+g}}
 for(const k in out)out[k]=Math.round(out[k]);return out});
console.log('==',nm,'GROSS');for(const [k,v] of Object.entries(r).sort((a,b)=>b[1]-a[1]).slice(0,25))console.log('  ',k,v)}
await b.close()})();
