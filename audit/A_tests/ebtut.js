const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();for(const [s,lev,nm] of [H.CASES[0],H.CASES[4]]){await H.setCase(p,D,s,lev);
const r=await p.evaluate(()=>{const eb=window.__cfEbE("2026-12-14");return eb.rows.map(r=>[r.k,r.v.map(x=>Math.round(x))])});console.log(nm,eb=JSON.stringify(r))}await b.close()})();
