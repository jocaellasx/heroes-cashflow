global.window={};require('/tmp/bz/data.js');const B=window.BUD;
const A=require('/tmp/stk/aud3.json');const a=A.sale_budget;const W=a.W;
const FIN=/HSBC Loan Bond|FXPC|Shopify Capital|HSBC ID/;const CT=/corporat|Corporation tax|income tax/i;
const segE={TUT:'TUT',ILT:'ILT',SMO:'SMO'};
const adj={TUT:(324-1478)*1000,ILT:(1478-324)*1000,SMO:0};
const out={};
for(const E of ['TUT','ILT','SMO']){
 const eb=B.mon[segE[E]].bu['EBITDA'];const tot=eb.reduce((s,x)=>s+x,0);
 const ebE=eb.map(x=>(x+adj[E]*x/tot)/1000);
 const m=Array(12).fill(0),pur=Array(12).fill(0),col=Array(12).fill(0),tax=Array(12).fill(0);
 const L=a.ent[E].lines;
 for(const c of ['cobros','pos','log','mkt','opex','tax'])for(const [lab,arr] of (L[c]||[])){
   if(c==='pos'&&FIN.test(lab))continue; if(c==='tax'&&CT.test(lab))continue;
   arr.forEach((x,i)=>{if(W[i]>='2027-01-04'){const k=+W[i].slice(5,7)-1;m[k]+=x;if(c==='pos')pur[k]+=x;if(c==='cobros')col[k]+=x;if(c==='tax')tax[k]+=x}})}
 out[E]={ebitda:ebE,op:m,wc:m.map((x,i)=>x-ebE[i]),pur,col,tax};
 const q=v=>[0,1,2,3].map(j=>v.slice(3*j,3*j+3).reduce((s,x)=>s+x,0));
 const r=v=>v.map(x=>Math.round(x)).join(' ');
 console.log(E,'EBITDA',r(ebE),'| Q',r(q(ebE)),'tot',Math.round(ebE.reduce((s,x)=>s+x,0)));
 console.log(E,'opcash',r(m),'| Q',r(q(m)),'tot',Math.round(m.reduce((s,x)=>s+x,0)));
 console.log(E,'WC    ',r(out[E].wc),'| Q',r(q(out[E].wc)),'tot',Math.round(out[E].wc.reduce((s,x)=>s+x,0)));
 console.log(E,'purch ',r(pur),'| Q',r(q(pur)));
 const cogs=B.mon[segE[E]].bu['Inventory Cost'];console.log(E,'COGSsg',r(cogs.map(x=>x/1000)),'| Q',r(q(cogs.map(x=>x/1000))));
 console.log(E,'tax/VAT',r(tax));
}
require('fs').writeFileSync('/tmp/stk/ilt9/wc.json',JSON.stringify(out));
