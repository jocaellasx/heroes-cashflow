const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of H.CASES){await H.setCase(p,D,s,lev);
const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const d=St.weeks.find(w=>w.id===id);const X=window.__cfC(id);const fc=d.forecast;const out={};
 for(const it of St.items.filter(i=>i.week===id&&i.kind==='adj'&&i.split&&i.split.length)){const s=fc.sections.find(x=>x.id===it.sec);if(!s)continue;
  const L0=(s.lines.find(l=>l.id===it.line))||s.lines[0];
  for(const p of it.split){if(s.lines.find(l=>l.id===p.cl))continue;const amt=p.v?Object.values(p.v).reduce((a,b)=>a+(+b||0),0):Object.values(it.pay||{}).reduce((a,b)=>a+(+b||0),0)*(+p.sh||0);const k=it.e+' '+it.sec+' cl='+p.cl+' -> '+L0.id+(L0.id===it.line?'(it.line)':'(FIRST LINE)');out[k]=(out[k]||0)+amt}}
 for(const k in out)out[k]=Math.round(out[k]);return out});
console.log('==',nm);for(const [k,v] of Object.entries(r).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,14))console.log('  ',k,v)}
await b.close()})();
