/* ---------- EBITDA to cash 2027, month-end close bridge format, 2026 alongside (Joanna 9 Dec) ----------
   EBITDA 2027 = FY27 budget (TTBG + HTL Lite pack, by brand, USD'000/month). Everything else = this view of the dashboard, weeks in the month they start.
   2026 = the Cash bridge (month-end close, Nov–Dec live from the dashboard). */
const EB27=__EB27__;
const EB_BR={TUT:"Tutti Bambini",ILT:"Il Tutto",SMO:"Snuggle Me",HTL:"HTL central (HTL Lite)"};
const EB_CT=/corporat|income tax|^SMO extra/i;
function ebData(doc,X){
  const W=doc.weeks,P=wcPeriods(W,{g:"m",f:"2027-01-01",t:"2027-12-31"});
  const mi=P.map(p=>+p.k.slice(5,7)-1);
  const per=a=>P.map(p=>p.idx.reduce((s,i)=>s+(+((a||[])[i])||0),0));const Zp=()=>P.map(()=>0);const add=(x,y)=>x.map((v,i)=>v+y[i]);const sub=(x,y)=>x.map((v,i)=>v-y[i]);
  const ed=X.ed||{};const pa=it=>per(W.map(w=>+((it.pay||{})[w])||0));
  const ebE=e=>mi.map(m=>["rev","cogs","log","mkt","ovh"].reduce((a,g)=>a+(EB27[e][g][m]||0),0));
  const plG=g=>["TUT","ILT","SMO","HTL"].reduce((a,e)=>add(a,mi.map(m=>EB27[e][g][m]||0)),Zp());
  const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,IVAT=/import vat|import gst/i;
  const c={rev:Zp(),cogs:Zp(),opx:Zp(),tax:Zp(),amz:Zp(),fin:Zp(),int:Zp(),one:Zp(),ic:Zp(),fund:Zp()};const amzK={};
  for(const e of Object.keys(ed)){const d=ed[e],cc=d.cats||{},L=d.lines||{};const sold=["ONC","KGP","BOB"].includes(e);
    for(const k of Object.keys(cc)){const x=per(cc[k]);
      if(k==="one"||k==="ic"||k==="fund"||k==="int"){c[k]=add(c[k],x);continue}
      let rest=x;
      if(k==="pos")for(const l of (L.pos||[])){const lx=per(l.v);if(FIN.test(l.label)){c.fin=add(c.fin,lx);rest=sub(rest,lx)}else if(IVAT.test(l.label)&&!sold){c.tax=add(c.tax,lx);rest=sub(rest,lx)}}
      if(sold){c.amz=add(c.amz,rest);amzK[ENT[e]||e]=add(amzK[ENT[e]||e]||Zp(),rest);continue}
      const g={cobros:"rev",pos:"cogs",tax:"tax"}[k]||"opx";c[g]=add(c[g],rest)}}
  /* corporation tax = tax items named as such (entities that stay); the rest of the tax block is VAT / sales tax = working capital */
  const ctIts=itemsOf(doc,"tax").filter(it=>EB_CT.test(it.label||"")&&!["ONC","KGP","BOB"].includes(it.e));const ct=ctIts.reduce((a,it)=>add(a,pa(it)),Zp());
  const nx=itemsOf(doc,"exc").filter(i=>i.cat==="Nexxus proceeds").reduce((a,it)=>add(a,pa(it)),Zp());
  const fc=X.fc,first=P.map(p=>p.idx[0]),last=P.map(p=>p.idx[p.idx.length-1]);
  const start=first.map(i=>fc.bop[i]),end=last.map(i=>fc.eop[i]);
  const ebitda=["TUT","ILT","SMO","HTL"].reduce((a,e)=>add(a,ebE(e)),Zp());
  const kCust=sub(c.rev,add(plG("rev"),Zp())),kStock=sub(c.cogs,plG("cogs")),kVat=sub(c.tax,ct),kOpx=sub(c.opx,add(add(plG("log"),plG("mkt")),plG("ovh")));
  const nwc=add(add(kCust,kStock),add(kVat,kOpx));
  const rows=[
    {k:"ct",t:"Corporate Tax paid",v:ct},
    {k:"ebitda",t:"EBITDA Generation",v:ebitda,kids:["TUT","ILT","SMO","HTL"].map(e=>({t:EB_BR[e],p:ebE(e)}))},
    {k:"amz",t:"Onco, KG Physio, Boba · cash generated (no FY27 budget P&L)",v:c.amz,kids:Object.entries(amzK).map(([t,p])=>({t,p}))},
    {k:"nwc",t:"Change in Net Working Capital",v:nwc,kids:[{t:"Stock, net of goods payables (stock paid vs cost of sales)",p:kStock},{t:"Customers (collected vs revenue, incl. VAT collected)",p:kCust},{t:"VAT and sales tax paid",p:kVat},{t:"Payables and accruals, opex (paid vs P&L)",p:kOpx}]},
    {k:"fin",t:"Change in HSBC, Flexport, Shopify Balance",v:c.fin},
    {k:"exc",t:"Exceptionals paid",v:sub(c.one,nx)},
    {k:"nx",t:"Nexxus sale proceeds",v:nx},
    {k:"int",t:"Net interest paid",v:c.int},
    {k:"fund",t:"CH Capital Injection",v:c.fund},
    {k:"ic",t:"Intercompany (nets to zero in the group)",v:c.ic}];
  const calc=start.map((s,j)=>s+rows.reduce((a,r)=>a+r.v[j],0));
  return {P,rows,start,end,calc,un:end.map((v,j)=>v-calc[j])}}
/* the 2026 close bridge, mapped on the same rows */
function eb26(){const m=St.months&&St.months[0];if(!m||!m.bridge)return null;let B;try{B=bridgeLive(m)}catch(_){B=m.bridge}
  const g=re=>{const r=B.rows.find(x=>re.test(x.label));return r?r.v.slice():B.cols.map(()=>0)};const sum=(...a)=>a.reduce((x,y)=>x.map((v,i)=>v+(+y[i]||0)),B.cols.map(()=>0));
  const wc=m.wc;const wcR=re=>{if(!wc)return null;const r=wc.rows.find(x=>re.test(x.label));if(!r)return null;const v=r.v;/* wc cols ene..oct, Ene–oct → bridge cols Jan–Apr, May..Oct, Jan–Oct, Nov–Dec, FY */
    return [v[0]+v[1]+v[2]+v[3],v[4],v[5],v[6],v[7],v[8],v[9],v[10],null,null]};
  const prep=wcR(/^PREPAYMENTS/),pay=wcR(/^PAYABLES AND ACCRUALS/);
  return {cols:B.cols,start:g(/^Starting Cash/),rows:{
    ct:g(/^Corporate Tax/),ebitda:g(/^EBITDA/),nwc:g(/^Change in Net Working/),fin:g(/^Change in HSBC/),
    exc:sum(g(/^Il Tutto Earnout/),g(/^GS Hedge/),g(/^Alix/),g(/^Exceptionals paid/),g(/^Exceptionals deferred/)),
    int:g(/^Net interest/),capex:g(/^Capex/),fx:g(/^FX translation/),fund:g(/^CH Capital/)},
    kids:{nwc:[wcR(/^STOCK, NET/),wcR(/^CUSTOMERS/),wcR(/^VAT, RECOVERABLE/),pay&&prep?pay.map((v,i)=>v===null?null:v+prep[i]):null]},
    calc:g(/^Ending Balance \(Calc/),end:g(/^Ending Balance \(Reported/),un:g(/^Unreconciled/)}}
function ebTable(doc,X){
  const D=ebData(doc,X),A=eb26();const T=v=>v.reduce((a,b)=>a+b,0);
  const c26=A?A.cols.map(x=>x.replace("(forecast)","fc").replace("(fc WK49)","fc")):[];
  const lab27=D.P.map(p=>p.lab.slice(0,3)+" 27");
  const add27=(v,kind)=>kind==="start"?v.concat([v[0]]):kind==="end"?v.concat([v[v.length-1]]):v.concat([T(v)]);
  const L=[];const mk=(t,v26,v27,o)=>L.push(Object.assign({t,v26:v26||c26.map(()=>null),v27},o||{}));
  const z=()=>D.P.map(()=>0);
  mk("Starting Cash (excl. restricted cash)",A&&A.start,add27(D.start,"start"),{b:true});
  for(const r of D.rows){const v26=A?(A.rows[r.k]||null):null;if(!r.v.some(x=>Math.abs(x)>=0.5)&&!(v26&&v26.some(x=>Math.abs(+x||0)>=0.5)))continue;
    mk(r.t,v26,add27(r.v),{k:r.k});
    if(r.kids)r.kids.forEach((k,i)=>mk("   "+k.t,A&&A.kids[r.k]?A.kids[r.k][i]:null,add27(k.p),{kid:true}))}
  for(const [k,t] of [["capex","Capex, leases and other non-current"],["fx","FX translation on USD reporting"]])if(A&&A.rows[k].some(x=>Math.abs(x)>=0.5))mk(t,A.rows[k],add27(z()),{k});
  mk("Ending Balance (Calc)",A&&A.calc,add27(D.calc,"end"),{b:true});
  mk("Ending Balance (dashboard)",A&&A.end,add27(D.end,"end"),{b:true,g:true});
  mk("Unreconciled",A&&A.un,add27(D.un),{});
  return {c26,lab27,L,D}}
function vEbitda(doc,X){
  const R=ebTable(doc,X),sc=scName();const D=R.D,T=v=>v.reduce((a,b)=>a+b,0);
  const n26=R.c26.length;
  const th=`<tr><th class="lab">USD'000</th>${R.c26.map((c,i)=>`<th class="n${i===n26-1?" tc":""}">${esc(c)}</th>`).join("")}${R.lab27.map(c=>`<th class="n">${esc(c)}</th>`).join("")}<th class="n tc">FY2027</th></tr>`;
  const cell=(x,cls)=>x===null||x===undefined||x===""?`<td class="n ${cls||""}"></td>`:`<td class="n ${cls||""} ${x<-0.5?"neg":""}">${Math.abs(x)<0.5?"–":esc(f0?f0(x):fs(x))}</td>`;
  const body=R.L.map(r=>`<tr class="${r.g?"grand":r.b?"sub":""}${r.kid?" kid":""}"><td class="lab">${esc(r.t)}</td>${r.v26.map((x,i)=>cell(x,i===n26-1?"tc":"")).join("")}${r.v27.map((x,i)=>cell(x,i===r.v27.length-1?"tc":"")).join("")}</tr>`).join("");
  const g=k=>{const r=D.rows.find(x=>x.k===k);return r?T(r.v):0};const eb=g("ebitda"),nwc=g("nwc");
  const A=eb26();const fy=(k)=>A&&A.rows[k]?A.rows[k][A.cols.length-1]:null;
  const kp=(l,x,d,cls)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${cls||""}">${esc(fk(x))}</span><span class="d">${d}</span></div>`;
  return `<section id="ebitda"><div class="shead"><div><div class="eyebrow">${esc(sc)}</div><h2>EBITDA to cash · 2026 and 2027 by month</h2></div><span class="small">Month-end close bridge format · follows the scenario switch and every edit</span></div>
  <div class="kpis" style="--k:4">${kp("EBITDA 2027",eb,fy("ebitda")!==null?"FY2026 "+fk(fy("ebitda")):"FY27 budget")}${kp("Change in NWC 2027",nwc,fy("nwc")!==null?"FY2026 "+fk(fy("nwc")):"",nwc<0?"neg":"")}${kp("Cash generated 2027",D.end[D.end.length-1]-D.start[0],"Start Jan "+fk(D.start[0]))}${kp("Cash at end 2027",D.end[D.end.length-1],"Dashboard group balance",D.end[D.end.length-1]<St.settings.minCash?"neg":"")}</div>
  <div class="card"><div class="tw"><table class="sx"><thead>${th}</tbody></thead><tbody>${body}</tbody></table></div></div>
  ${how(null,`<p>Same rows as the month-end close Cash bridge. 2026 columns are that bridge (Jan–Oct closed, Nov–Dec from the dashboard). 2027: EBITDA is the FY27 budget by brand; the other rows are this view of the dashboard by month, so Change in Net Working Capital is cash from operations less EBITDA (stock paid vs cost of sales, collections vs revenue, VAT, opex paid vs P&L). Onco, KG Physio and Boba have no FY27 budget, so their 2027 cash shows on its own row. 2026 working-capital detail is from the closed balance sheets (Jan–Oct).</p>`)}</section>`}
