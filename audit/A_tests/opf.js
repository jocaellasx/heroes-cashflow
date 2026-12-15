const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();await H.setCase(p,D,'sale',{});
const r=await p.evaluate(()=>{const X=window.__cfC("2026-12-14");const fc=X.fc;const ops=fc.sections.filter(s=>s.id!=='one'&&s.id!=='fund');let m=0,mi=0;fc.opfcf.forEach((v,i)=>{const d=v-ops.reduce((a,s)=>a+s.total[i],0);if(Math.abs(d)>Math.abs(m)){m=d;mi=i}});return {maxOpfcfGap:m,week:mi}});console.log(JSON.stringify(r));await b.close()})();
