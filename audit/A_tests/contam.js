const H=require('./h.js');
(async()=>{const D=H.loadDB();const {b,p}=await H.open();const end=async()=>p.evaluate(()=>{const X=window.__cfC("2026-12-14");return [Math.round(X.fc.eop[X.fc.eop.length-1]),Math.round(Math.min(...X.fc.eop))]});
for(const L of [{},{refi:true},{shopify:true},{goglobal:true},{hsbc:true},{flexport:true},{refi:true,shopify:true,goglobal:true,hsbc:true,flexport:true}]){
 await H.setCase(p,D,'harvest',L);console.log('Downside evaluated with buttons',JSON.stringify(L),await end())}
for(const L of [{},{nexxus:true},{nexxus:true,flexport:true},{flexport:true}]){await H.setCase(p,D,'sale',L);console.log('Base',JSON.stringify(L),await end())}
await b.close()})();
