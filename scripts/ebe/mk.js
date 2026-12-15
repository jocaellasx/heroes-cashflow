global.window={};require("/tmp/bz/data.js");const B=window.BUD;
const EB27=JSON.parse(require("fs").readFileSync("/tmp/cont/budget_fy27_by_brand_usd_k_month.json"));
const S=a=>a.reduce((x,y)=>x+y,0);
// contribution of a set of rev rows, USD k: rev=nr+comm, cogs, log=fulfil, mkt
const sum=(f)=>{const o={rev:0,cogs:0,log:0,mkt:0};for(const r of B.rev)if(f(r)){o.rev+=(r[9]+r[12])/1000;o.cogs+=r[10]/1000;o.log+=r[13]/1000;o.mkt+=r[15]/1000}return o};
const ph=(br,g,amt)=>{const a=EB27[br][g],t=S(a);return a.map(v=>t?amt*v/t:amt/12)};
const E=JSON.parse(JSON.stringify(EB27));
const mv=(from,to,o)=>{for(const g of ["rev","cogs","log","mkt"]){const p=ph(from,g,o[g]);E[from][g]=E[from][g].map((v,i)=>v-p[i]);if(to){E[to]=E[to]||{rev:Array(12).fill(0),cogs:Array(12).fill(0),log:Array(12).fill(0),mkt:Array(12).fill(0),ovh:Array(12).fill(0)};E[to][g]=E[to][g].map((v,i)=>v+p[i])}}};
const tAU=sum(r=>r[0]==="TUT"&&r[18]==="HEROES AUSTRALIA PTY LTD");
const tUS=sum(r=>r[0]==="TUT"&&r[18]==="BOBA INC");
const tEU=sum(r=>r[0]==="TUT"&&r[18]==="ONCO GROUP LIMITED");
const iUK=sum(r=>r[0]==="ILT"&&r[18]==="TUTTI FRUTTI DIRECT LIMITED");
console.log({tAU,tUS,tEU,iUK});
mv("TUT","ILT",tAU);mv("ILT","TUT",iUK);mv("TUT",null,tUS);mv("TUT",null,tEU);
const r1=x=>Math.round(x*10)/10;
for(const e of Object.keys(E))for(const g of Object.keys(E[e]))E[e][g]=E[e][g].map(r1);
const eb=e=>S(["rev","cogs","log","mkt","ovh"].map(g=>S(E[e][g])));const eb0=e=>S(["rev","cogs","log","mkt","ovh"].map(g=>S(EB27[e][g])));
for(const e of ["TUT","ILT","SMO","HTL"])console.log(e,"brand",Math.round(eb0(e)),"entity",Math.round(eb(e)),"rev",Math.round(S(E[e].rev)));
require("fs").writeFileSync("ebe.json",JSON.stringify(E));
