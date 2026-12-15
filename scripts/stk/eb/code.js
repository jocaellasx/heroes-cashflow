/* ---------- EBITDA to cash 2027 (Joanna 9 Dec: "EBITDA bridge to cash de 2027 por mes") ----------
   EBITDA = FY27 budget (TTBG + HTL Lite budget pack, by brand, USD'000 per month). Cash = this view of the dashboard, weeks grouped by the month they start in. */
const EB27=__EB27__;
const EB_BR={TUT:"Tutti Bambini",ILT:"Il Tutto",SMO:"Snuggle Me",HTL:"HTL central (HTL Lite)"};
function ebData(doc,X){
  const W=doc.weeks,P=wcPeriods(W,{g:"m",f:"2027-01-01",t:"2027-12-31"}),np=P.length;
  const mi=P.map(p=>+p.k.slice(5,7)-1);
  const per=a=>P.map(p=>p.idx.reduce((s,i)=>s+(+((a||[])[i])||0),0));const Zp=()=>P.map(()=>0);const add=(x,y)=>x.map((v,i)=>v+y[i]);const neg=x=>x.map(v=>-v);
  const ed=X.ed||{};const pa=it=>per(W.map(w=>+((it.pay||{})[w])||0));
  const pl=g=>{let v=Zp();for(const e in EB27)v=add(v,mi.map(m=>EB27[e][g][m]||0));return v};
  const ebE=e=>mi.map(m=>["rev","cogs","log","mkt","ovh"].reduce((a,g)=>a+(EB27[e][g][m]||0),0));
  const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,TAXL=/import vat|import gst/i;
  const cash={rev:Zp(),cogs:Zp(),log:Zp(),mkt:Zp(),ovh:Zp(),amz:Zp(),tax:Zp(),fin:Zp(),one:Zp(),ic:Zp(),fund:Zp(),oth:Zp()};
  const amzK={};const finK={};const taxK={};
  for(const e of Object.keys(ed)){const d=ed[e],c=d.cats||{},L=d.lines||{};const sold=["ONC","KGP","BOB"].includes(e);
    for(const k of Object.keys(c)){const x=per(c[k]);
      if(k==="one"){cash.one=add(cash.one,x);continue}if(k==="ic"){cash.ic=add(cash.ic,x);continue}if(k==="fund"){cash.fund=add(cash.fund,x);continue}
      if(k==="int"){cash.fin=add(cash.fin,x);finK["Interest"]=add(finK["Interest"]||Zp(),x);continue}
      let rest=x;
      if(k==="pos"){for(const l of (L.pos||[])){const lx=per(l.v);if(FIN.test(l.label)){cash.fin=add(cash.fin,lx);const t=l.label.replace(/\s*·.*$/,"").replace(/\s+\d+\s+/," ");finK[t]=add(finK[t]||Zp(),lx);rest=rest.map((v,i)=>v-lx[i])}else if(TAXL.test(l.label)){cash.tax=add(cash.tax,lx);taxK["Import VAT/GST"]=add(taxK["Import VAT/GST"]||Zp(),lx);rest=rest.map((v,i)=>v-lx[i])}}}
      if(k==="tax"&&!sold){cash.tax=add(cash.tax,rest);taxK[(ENT[e]||e)]=add(taxK[(ENT[e]||e)]||Zp(),rest);continue}
      if(sold){cash.amz=add(cash.amz,rest);amzK[ENT[e]||e]=add(amzK[ENT[e]||e]||Zp(),rest);continue}
      const g={cobros:"rev",pos:"cogs",log:"log",mkt:"mkt",opex:"ovh"}[k]||"oth";cash[g]=add(cash[g],rest)}}
  const nxIts=itemsOf(doc,"exc").filter(i=>i.cat==="Nexxus proceeds");const nx=nxIts.reduce((a,it)=>add(a,pa(it)),Zp());const exc=cash.one.map((v,i)=>v-nx[i]);
  const fc=X.fc,first=P.map(p=>p.idx[0]),last=P.map(p=>p.idx[p.idx.length-1]);
  const start=first.map(i=>fc.bop[i]),end=last.map(i=>fc.eop[i]);
  const ebitda=["TUT","ILT","SMO","HTL"].reduce((a,e)=>add(a,ebE(e)),Zp());
  const D=(t,g,lc,lp)=>({t,v:cash[g].map((v,i)=>v-pl(g)[i]),kids:[{t:lc,p:cash[g]},{t:lp,p:pl(g)}]});
  const wc=[D("Collections vs revenue (receivables timing, VAT collected, commissions)","rev","Collected (cash)","Net revenue less commissions (P&L)"),
    D("Stock paid vs cost of goods sold (stock and supplier timing)","cogs","Stock and supplier payments (cash)","Cost of goods sold (P&L)"),
    D("Fulfilment & logistics: cash vs P&L","log","Paid (cash)","Fulfilment, 3PL & warehouse (P&L)"),
    D("Marketing: cash vs P&L","mkt","Paid (cash)","Marketing (P&L)"),
    D("Overheads incl. payroll: cash vs P&L","ovh","Paid (cash)","Overheads (P&L)")];
  if(cash.oth.some(v=>Math.abs(v)>=0.0005))wc.push({t:"Other operating cash",v:cash.oth,kids:[]});
  const op=wc.reduce((a,r)=>add(a,r.v),ebitda);
  const kk=o=>Object.entries(o).map(([t,p])=>({t,p})).filter(x=>x.p.some(v=>Math.abs(v)>=0.5));
  const below=[{k:"amz",t:"Onco, KG Physio, Boba · operating cash (no FY27 P&L budget)",v:cash.amz,kids:kk(amzK)},
    {k:"tax",t:"Taxes (VAT, sales tax, import VAT, corporation tax)",v:cash.tax,kids:kk(taxK)},
    {k:"fin",t:"Financing & interest (loan bond, ID facility, FXPC, Shopify Capital)",v:cash.fin,kids:kk(finK)},
    {k:"exc",t:"Exceptionals (one-offs, all entities)",v:exc,kids:[]},
    {k:"nx",t:"Nexxus sale proceeds",v:nx,kids:[]},
    {k:"fund",t:"Funding (Funding tab)",v:cash.fund,kids:[]},
    {k:"ic",t:"Intercompany (nets to zero in the group)",v:cash.ic,kids:[]}];
  const net=below.reduce((a,r)=>add(a,r.v),op);
  const res=P.map((_,j)=>end[j]-start[j]-net[j]);
  return {P,eb:["TUT","ILT","SMO","HTL"].map(e=>({t:EB_BR[e],p:ebE(e)})),ebitda,wc,op,below,net,res,start,end}}
function vEbitda(doc,X){
  const D=ebData(doc,X),T=v=>v.reduce((a,b)=>a+b,0),sc=scName();
  const th=`<tr><th class="lab">USD'000</th>${D.P.map(p=>`<th class="n">${esc(p.lab.slice(0,3))}</th>`).join("")}<th class="n tc">2027</th></tr>`;
  const cell=x=>`<td class="n ${x<-0.5?"neg":""}">${Math.abs(x)<0.5?"–":esc(fs(x))}</td>`;
  const row=(t,a,cls)=>`<tr${cls?` class="${cls}"`:""}><td class="lab">${esc(t)}</td>${a.map(cell).join("")}${cell(T(a))}</tr>`;
  const sub=(t,a,tot)=>`<tr class="grand"><td class="lab">${esc(t)}</td>${a.map(x=>`<td class="n">${esc(fk(x))}</td>`).join("")}<td class="n tc">${tot===undefined?"":esc(fk(tot))}</td></tr>`;
  let b=sub("EBITDA (FY27 budget)",D.ebitda,T(D.ebitda));for(const k of D.eb)b+=row("   "+k.t,k.p,"kid");
  for(const r of D.wc){b+=row(r.t,r.v);for(const k of r.kids)b+=row("   "+k.t,k.p,"kid")}
  b+=sub("Operating cash flow (Tutti Bambini, Il Tutto, Snuggle Me, HTL)",D.op,T(D.op));
  for(const r of D.below){if(!r.v.some(v=>Math.abs(v)>=0.5))continue;b+=row(r.t,r.v);for(const k of r.kids)b+=row("   "+k.t,k.p,"kid")}
  if(D.res.some(v=>Math.abs(v)>=0.5))b+=row("Other (rounding)",D.res);
  b+=sub("Net cash flow",D.net.map((v,i)=>v+D.res[i]),T(D.net)+T(D.res));
  b+=sub("Cash at the start of the month",D.start,D.start[0]);b+=sub("Cash at the end of the month",D.end,D.end[D.end.length-1]);
  const conv=T(D.ebitda)?Math.round(T(D.op)/T(D.ebitda)*100):0;
  const kp=(l,x,d,cls)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${cls||""}">${esc(fk(x))}</span><span class="d">${d}</span></div>`;
  return `<section id="ebitda"><div class="shead"><div><div class="eyebrow">${esc(sc)}</div><h2>EBITDA to cash, 2027 by month</h2></div><span class="small">Follows the scenario switch and every edit</span></div>
  <div class="kpis" style="--k:4">${kp("EBITDA 2027",T(D.ebitda),"FY27 budget, all brands and HTL")}${kp("Operating cash flow",T(D.op),conv+"% of EBITDA")}${kp("Net cash flow 2027",T(D.net)+T(D.res),"All entities",T(D.net)<0?"neg":"")}${kp("Cash at end 2027",D.end[D.end.length-1],"From "+fk(D.start[0])+" at the start of January")}</div>
  <div class="card"><div class="tw"><table class="sx"><thead>${th}</thead><tbody>${b}</tbody></table></div></div>
  ${how(null,`<p>EBITDA is the FY27 budget (Tutti Bambini, Il Tutto, Snuggle Me and HTL Lite budget pack, by brand). Each line below compares the cash in this view of the dashboard with the same budget P&L line, by month; weeks count in the month they start. Onco, KG Physio and Boba have no FY27 budget, so they show as cash only. Cash at the end of each month is the dashboard group balance.</p>`)}</section>`}
