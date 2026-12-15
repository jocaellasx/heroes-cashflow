/* 2027 by entity (Joanna 15 Dec "NECESITO QUE ILT, TUT SMO Y AMAZON BRANDS SE HABLEN CON SUS BUDGETS… EBITDA BUDGET, WORKING CAPITAL, EXCEPTIONALS, CORPORATE TAX… POR LEGAL ENTITY"):
   EBITDA budget (FY27 budget by legal entity; HTL Lite; Onco/KG Physio/Boba = her "Amazon brands Top 20 SKUs" file at stock-only cost) → sales and costs vs budget → EBITDA of this case
   → working capital, corporate tax, exceptionals, financing, intercompany → ending cash = dashboard. Live: follows every edit, case and button. */
const HERB={"ONC":{"rec":8049.7,"oar":907.0,"mkt":-1755.8,"ful":-76.6},"KGP":{"rec":5733.2,"oar":776.6,"mkt":-1347.5,"ful":0.0},"BOB":{"rec":6394.0,"oar":627.2,"mkt":-920.1,"ful":-66.8}};
function ebEnt(doc,X){
  const W=doc.weeks,yi=W.map((w,i)=>w>="2027-01-01"&&w<="2027-12-31"?i:-1).filter(i=>i>=0);const i0=yi[0],i1=yi[yi.length-1];
  const T=a=>yi.reduce((s,i)=>s+(+((a||[])[i])||0),0);const TP=it=>Object.entries(it.pay||{}).reduce((s,[w,v])=>s+(w>="2027-01-01"&&w<="2027-12-31"&&W.indexOf(w)>=0?(+v||0):0),0);
  const FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,IVAT=/import vat|import gst/i,VATL=/(^|\W)(vat|gst)(\W|$)/i,SOLD=["ONC","KGP","BOB"];
  const UKX=/export|smyth|ireland|exhibitions|vat|returns|commission|comission|tutti\.com/i;
  const herOn=St.scen==="nosale"||(typeof nxOffNow==="function"&&nxOffNow());
  const ed=X.ed||{},fe=(X.fc&&X.fc.entities)||{};const ord=["TUT","ILT","SMO","ONC","KGP","BOB","HTL"].filter(e=>ed[e]).concat(Object.keys(ed).filter(e=>!["TUT","ILT","SMO","HTL","ONC","KGP","BOB"].includes(e)));
  const ctIts=itemsOf(doc,"tax").filter(it=>EB_CT.test(it.label||""));const nxIts=itemsOf(doc,"exc").filter(i=>i.cat==="Nexxus proceeds");
  const cols=ord.map(e=>{const d=ed[e],cc=d.cats||{},L=d.lines||{},amz=SOLD.includes(e);const g=k=>T(cc[k]);const Ls=k=>(L[k]||[]);
    let fin=0,iv=0;for(const l of Ls("pos")){if(FIN.test(l.label))fin+=T(l.v);else if(IVAT.test(l.label))iv+=T(l.v)}
    const B=EBE27[e];const bs=k=>B&&B[k]?B[k].reduce((a,b)=>a+b,0):0;
    const ct=ctIts.filter(it=>it.e===e).reduce((a,it)=>a+TP(it),0);const nx=nxIts.filter(it=>it.e===e).reduce((a,it)=>a+TP(it),0);
    const other=Object.keys(cc).filter(k=>!["cobros","pos","log","mkt","opex","tax","one","ic","fund","int"].includes(k)).reduce((a,k)=>a+g(k),0);
    let vatc=0,ukv=0;for(const l of Ls("cobros")){if(VATL.test(l.label))vatc+=T(l.v);else if(e==="TUT"&&!UKX.test(l.label))ukv+=T(l.v)/6}
    let vatk=0;for(const k of ["log","mkt","opex"])for(const l of Ls(k))if(VATL.test(l.label))vatk+=T(l.v);
    const costs=g("log")+g("mkt")+g("opex")+other-vatk;const stkPaid=g("pos")-fin-iv;
    let eb0=0,sv=0,cv=0,kst=0,kar=0,cr=0;
    if(amz){const H=HERB[e],K=STK_K[e]||0.5,oar=herOn&&H?H.oar:0;const net=g("cobros")-vatc-oar;cr=K;
      if(herOn&&H){eb0=H.rec*(1-K)+H.mkt+H.ful;sv=(net-H.rec)*(1-K);cv=costs-(H.mkt+H.ful)}else{eb0=0;sv=net*(1-K);cv=costs}
      kst=stkPaid+K*net;kar=oar}
    else if(B&&bs("rev")){cr=-bs("cogs")/bs("rev");const net=g("cobros")-vatc-ukv;eb0=bs("rev")+bs("cogs")+bs("log")+bs("mkt")+bs("ovh");
      sv=(net-bs("rev"))*(1-cr);cv=costs-(bs("log")+bs("mkt")+bs("ovh"));kst=stkPaid+cr*net}
    else if(B){eb0=bs("ovh")+bs("log")+bs("mkt");cv=costs-eb0;sv=g("cobros")-vatc;kst=stkPaid}
    else{sv=g("cobros")-vatc;cv=costs;kst=stkPaid}
    const kvat=vatc+ukv+vatk+iv+(g("tax")-ct);
    const en=fe[e]||{};const start=en.bop?+en.bop[i0]||0:0,end=en.eop?+en.eop[i1]||0:0;
    const v={start,eb0,sv,cv,ebc:eb0+sv+cv,k:{stk:kst,vat:kvat,ar:kar},ct,exc:g("one")-nx,nx,fin,int:g("int"),fund:g("fund"),ic:g("ic"),end};
    v.nwc=kst+kvat+kar;v.calc=start+v.ebc+v.nwc+ct+v.exc+nx+fin+v.int+v.fund+v.ic;v.un=end-v.calc;return {e,t:ENT[e]||e,v}});
  const R=[["start","Starting cash (4 Jan 2027)",{b:true}],["eb0","EBITDA budget 2027 (FY27 budget by legal entity; HTL Lite; Onco/KG Physio/Boba: Joanna's top-20 SKUs file)"],
    ["sv","Sales vs budget × margin after cost of sales (case cuts, 2026 level in Downside, Tutti EU/US in Onco/Boba)"],["cv","Costs vs budget (fulfilment, 3PL, marketing, overheads; HTL as today vs HTL Lite)"],["ebc","EBITDA of this case",{b:true}],
    ["nwc","Change in working capital"],["k.stk","Stock: paid to suppliers vs cost of sales",{kid:true}],["k.vat","VAT / GST: collected vs paid (incl. import VAT; Tutti UK VAT inside receipts estimated at 1/6)",{kid:true}],["k.ar","Receivables 2026 collected in 2027 (her file)",{kid:true}],
    ["ct","Corporate tax paid"],["exc","Exceptionals paid"],["nx","Nexxus sale proceeds"],["fin","Change in HSBC, Flexport, Shopify balance"],["int","Net interest paid"],["fund","CH Capital Injection"],["ic","Intercompany (sweeps to HTL)"],
    ["calc","Ending Balance (Calc)",{b:true}],["end","Ending Balance (Reported, excl. restricted cash)",{b:true,g:true}],["un","Unreconciled"]];
  const gv=(c,k)=>k.startsWith("k.")?c.v.k[k.slice(2)]:c.v[k];
  const rows=R.map(([k,t,o])=>{const v=cols.map(c=>gv(c,k));return Object.assign({k,t,v:v.concat([v.reduce((a,b)=>a+b,0)])},o||{})}).filter(r=>!(["nx","fund","ic","k.ar"].includes(r.k)&&r.v.every(x=>Math.abs(x)<0.5)));
  return {cols:cols.map(c=>c.t).concat(["Group"]),rows}}
