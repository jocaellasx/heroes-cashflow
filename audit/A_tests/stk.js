const H=require('./h.js');const fs=require('fs');
const src=fs.readFileSync('/tmp/audA/app.js','utf8');const gi=n=>{const i=src.indexOf('const '+n+'=');const j=src.indexOf('}}',i)+2;return eval('('+src.slice(i+7+n.length,j)+')')};const STK26=gi('STK26');const K={TUT:0.487,ILT:0.465,SMO:0.443,ONC:0.39,KGP:0.435,BOB:0.58};
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of H.CASES){await H.setCase(p,D,s,lev);
const ed=await p.evaluate(()=>{const X=window.__cfC("2026-12-14");const d=window.__cfSt.weeks.find(w=>w.id==="2026-12-14");const o={W:d.weeks,e:{}};for(const e in X.ed)o.e[e]={cob:X.ed[e].lines.cobros||[],pos:X.ed[e].lines.pos||[],cc:X.ed[e].cats.cobros};return o});
const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,IV=/import vat|import gst/i,V=/(^|\W)(vat|gst)(\W|$)/i;const M27=["2026-12"].concat([1,2,3,4,5,6,7,8,9,10,11,12].map(m=>"2027-"+String(m).padStart(2,"0")));
const out={};for(const e of Object.keys(K)){const A=STK26[e];const col=M27.map(()=>0),colN=M27.map(()=>0),pur=M27.map(()=>0);ed.W.forEach((w,i)=>{const k=M27.indexOf(w.slice(0,7));if(k<0)return;col[k]+=+ed.e[e].cc[i]||0;for(const l of ed.e[e].cob)if(!V.test(l.label)&&l.label!=='TUT- ILT')colN[k]+=+l.v[i]||0;for(const l of ed.e[e].pos){if(FIN.test(l.label)||IV.test(l.label))continue;pur[k]-=+l.v[i]||0}});
 let st=A.stock[A.stock.length-1],st2=st,clamp=0,minRaw=Infinity;const comp=nm.includes('NxOn')?(nm.startsWith('Up')?'2027-01':'2027-02'):null;
 M27.forEach((m,k)=>{const raw=st+pur[k]-K[e]*col[k];if(raw<0)clamp+=-raw;minRaw=Math.min(minRaw,raw);st=Math.max(0,raw);if(comp&&['ONC','KGP','BOB'].includes(e)&&m>=comp)st=0;st2=Math.max(0,st2+pur[k]-K[e]*colN[k]);if(comp&&['ONC','KGP','BOB'].includes(e)&&m>=comp)st2=0});
 out[e]={dec27:Math.round(st),dec27_netVAT:Math.round(st2),clamped:Math.round(clamp),minRaw:Math.round(minRaw),vatInCol:Math.round(col.reduce((a,b)=>a+b,0)-colN.reduce((a,b)=>a+b,0))}}
console.log(nm,JSON.stringify(out))}
await b.close()})();
