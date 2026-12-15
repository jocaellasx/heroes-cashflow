const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of H.CASES){await H.setCase(p,D,s,lev);
const r=await p.evaluate(()=>{const St=window.__cfSt;const id="2026-12-14";const d=St.weeks.find(w=>w.id===id);const X=window.__cfC(id);const ed=X.ed,W=d.weeks,o={new13:{},tut:{}};
 for(const e in ed){for(const l of (ed[e].lines.pos||[])){if(!/^New POs|Estimated Freight|^Y$/i.test(l.label))continue;let t=0;for(let i=0;i<13;i++)t+=+l.v[i]||0;if(Math.abs(t)>0.5)o.new13[e+'|'+l.label]=Math.round(t)}}
 // TUT purchases vs collections Mar-Dec 2027
 const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,IV=/import vat|import gst/i,VATL=/(^|\W)(vat|gst)(\W|$)/i;
 for(const e of ['TUT','ILT','SMO']){let pur=0,col=0;W.forEach((w,i)=>{if(w<'2027-03-01'||w>'2027-12-31')return;for(const l of ed[e].lines.pos||[])if(!FIN.test(l.label)&&!IV.test(l.label))pur-=+l.v[i]||0;for(const l of ed[e].lines.cobros||[])if(!VATL.test(l.label))col+=+l.v[i]||0});o.tut[e]={pur:Math.round(pur),col:Math.round(col),ratio:+(pur/col).toFixed(3)}}
 return o});
console.log(nm,JSON.stringify(r))}
await b.close()})();
