const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();
for(const [s,lev,nm] of [["sale",{nexxus:true},"Base_NxOn"],["upside",{nexxus:true},"Up_NxOn"]]){await H.setCase(p,D,s,lev,{write:true});
const r=await p.evaluate(()=>{const St=window.__cfSt;St.cur="2026-12-14";St.sec="nexxus";window.__cfTest&&0;document.querySelector('[data-sec="nexxus"]')&&document.querySelector('[data-sec="nexxus"]').click();
 const g=id=>{const e=document.getElementById(id);return e?e.value:null};const o={total:g('nx-total')};for(let j=0;j<5;j++)if(document.getElementById('nx-pa-'+j))o['p'+j]=g('nx-pa-'+j)+'@'+g('nx-pw-'+j);o.secs=[...document.querySelectorAll('[data-sec]')].map(x=>x.dataset.sec).join(',');return o});
console.log(nm,JSON.stringify(r))}
await b.close()})();
