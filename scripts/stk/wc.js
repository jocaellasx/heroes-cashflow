/* ---------- where the cash goes (Joanna 8 Dec: "dime donde se van los 5M y los 9M de Nexxus, hazme un bridge en otra tab"): cash today to the end of 2027, by source and use, live with every switch and edit ---------- */
const WC_P=[["Dec 2026","2026-01-01","2027-01-03"],["Q1 2027","2027-01-04","2027-04-04"],["Q2 2027","2027-04-05","2027-07-04"],["Q3 2027","2027-07-05","2027-10-03"],["Q4 2027","2027-10-04","2027-12-31"]];
function wcFam(it){const l=(it.label||"")+" "+(it.cat||"");if(/hedge/i.test(l))return "Hedge unwind";if(/bonus/i.test(l))return "Bonuses";if(/severance/i.test(l))return "Severances";if(it.cat==="CH Fees"||/crayhill/i.test(l))return "Crayhill / CH charges";if(/alix/i.test(l))return "AlixPartners";if(it.cat==="Sanlucar fees")return "Deal costs (legal, fees, insurance, closure)";if(it.kind==="tim")return "Timing (moved one-offs)";return "Other one-offs"}
function wcData(doc,X){
  const W=doc.weeks,P=WC_P.map(([lab,a,b])=>({lab,idx:W.map((w,i)=>w>=a&&w<=b?i:-1).filter(i=>i>=0)})).filter(p=>p.idx.length);
  const per=a=>P.map(p=>p.idx.reduce((s,i)=>s+(+((a||[])[i])||0),0));const Zp=()=>P.map(()=>0);const add=(x,y)=>x.map((v,i)=>v+y[i]);const tot=v=>v.reduce((a,b)=>a+b,0);
  const pa=it=>per(W.map(w=>+((it.pay||{})[w])||0));const ed=X.ed||{};const has=e=>!!ed[e];
  const ops=(e,skip)=>{const c=ed[e]?ed[e].cats:{};let v=Zp();const kids=[];for(const [k,lab] of CATS){if(skip.includes(k)||!c[k])continue;const x=per(c[k]);v=add(v,x);if(Math.abs(tot(x))>=0.5)kids.push({t:lab,v:tot(x),p:x})}return {v,kids}};
  const rows=[];
  /* money in from the sale and from funding */
  const nxIts=itemsOf(doc,"exc").filter(i=>i.cat==="Nexxus proceeds");const nxv=nxIts.reduce((a,it)=>add(a,pa(it)),Zp());
  const nxk={};for(const it of nxIts){const k=ENT[it.e]||it.e;nxk[k]=(nxk[k]||0)+tot(pa(it))}
  rows.push({k:"nx",g:"in",t:"Nexxus sale proceeds",v:nxv,kids:Object.entries(nxk).map(([t,v])=>({t,v}))});
  const fI=fundIts(doc);const fv=fI.reduce((a,it)=>add(a,pa(it)),Zp());
  rows.push({k:"fund",g:"in",t:"Funding (Funding tab: capital injections, loans)",v:fv,kids:fI.map(it=>({t:(it.label||it.cat||"Funding")+" · "+(ENT[it.e]||it.e||""),v:tot(pa(it)),id:it.id}))});
  /* exceptionals: every entity's one-offs block less the Nexxus proceeds, item by item by family */
  let onev=Zp();for(const e of ENT_ORDER)if(has(e))onev=add(onev,per(ed[e].cats.one));const excv=onev.map((v,i)=>v-nxv[i]);
  const fam={};const fp={};for(const it of itemsOf(doc,"exc").filter(i=>i.cat!=="Nexxus proceeds").concat(itemsOf(doc,"tim").filter(t=>t.sec==="one"))){const f=wcFam(it);const x=pa(it);fam[f]=(fam[f]||0)+tot(x);fp[f]=add(fp[f]||Zp(),x)}
  const famK=Object.entries(fam).filter(([t,v])=>Math.abs(v)>=0.5).map(([t,v])=>({t,v,p:fp[t]}));const famT=famK.reduce((a,x)=>a+x.v,0);if(Math.abs(tot(excv)-famT)>=0.5)famK.push({t:"Other one-offs in the model (not items)",v:tot(excv)-famT});
  rows.push({k:"exc",g:"out",t:"Exceptionals (one-offs, all entities)",v:excv,kids:famK});
  /* the brands that stay */
  for(const e of ["TUT","ILT","SMO"])if(has(e)){const o=ops(e,["one","ic","fund"]);rows.push({k:e,g:"ops",t:ENT[e]+" · operating cash (after its tax)",v:o.v,kids:o.kids})}
  /* the brands sold to Nexxus, until they close */
  {let v=Zp();const kids=[];for(const e of ["ONC","KGP","BOB"])if(has(e)){const o=ops(e,["one","ic","fund"]);v=add(v,o.v);kids.push({t:ENT[e],v:tot(o.v)})}rows.push({k:"sold",g:"ops",t:"Onco, KG Physio, Boba · operating cash until they close",v,kids})}
  /* HTL central */
  if(has("HTL")){const o=ops("HTL",["one","ic","fund","tax"]);const L=[];for(const [k] of CATS){if(["one","ic","fund","tax"].includes(k))continue;for(const l of ((ed.HTL.lines||{})[k]||[])){const s=tot(per(l.v));if(Math.abs(s)>=0.5)L.push({t:l.label,v:s})}}
    rows.push({k:"htl",g:"out",t:"HTL central · opex (payroll, contractors, overheads)",v:o.v,kids:L.length?L:o.kids});
    const tv=per(ed.HTL.cats.tax);rows.push({k:"htltax",g:"out",t:"HTL central · taxes",v:tv,kids:itemsOf(doc,"tax").filter(i=>i.e==="HTL").map(it=>({t:it.label,v:tot(pa(it)),id:it.id})).filter(x=>Math.abs(x.v)>=0.5)})}
  const fc=X.fc,last=P.map(p=>p.idx[p.idx.length-1]),first=P.map(p=>p.idx[0]);
  const start=P.map((p,j)=>j?fc.eop[last[j-1]]:fc.bop[first[0]]),end=last.map(i=>fc.eop[i]);
  const res=P.map((_,j)=>end[j]-start[j]-rows.reduce((a,r)=>a+r.v[j],0));
  if(res.some(x=>Math.abs(x)>=0.5))rows.push({k:"oth",g:"out",t:"Other (intercompany timing, rounding)",v:res,kids:[]});
  let lo=0;for(let i=1;i<=last[last.length-1];i++)if(fc.eop[i]<fc.eop[lo])lo=i;
  return {P,rows,start,end,tot,low:{v:fc.eop[lo],w:W[lo]},open:start[0],close:end[end.length-1],lastW:W[last[last.length-1]]}}
function vWhere(doc,X){
  const D=wcData(doc,X),T=D.tot,g=k=>D.rows.find(r=>r.k===k),v=k=>{const r=g(k);return r?T(r.v):0};
  const nx=v("nx"),fu=v("fund"),ex=v("exc"),br=["TUT","ILT","SMO"].reduce((a,k)=>a+v(k),0),so=v("sold"),ht=v("htl")+v("htltax"),inn=nx+fu;
  const steps=[{t:"Cash today (all entities)",v:D.open,tot:true},...D.rows.map(r=>({k:"wc:"+r.k,t:r.t,v:T(r.v),kids:r.kids.map(x=>({t:x.t,v:x.v,id:x.id}))})).filter(s=>Math.abs(s.v)>=0.5),{t:"Cash at "+dty(D.lastW),v:D.close,tot:true}];
  const sc=St.scen==="nosale"?"No Nexxus sale":"Nexxus sale",gr=St.grow==="flat"?"no growth in 2027":"FY27 budget growth";
  const M=x=>(Math.abs(x)>=1000?(x/1000).toFixed(1).replace(/\.0$/,"")+"M":Math.round(x)+"k");
  const msg=`<p style="margin:0 0 6px"><b>${inn>=0.5?`${M(inn)} comes in from the sale and funding`:"No sale or funding money comes in"}${nx>=0.5&&fu>=0.5?` (Nexxus ${M(nx)}, funding ${M(fu)})`:""}.</b> Exceptionals take ${M(-ex)}${inn>=0.5?` (${Math.round(-ex/inn*100)}% of it)`:""} and HTL central ${M(-ht)} (opex and taxes). Tutti Bambini, Il Tutto and Snuggle Me add ${M(br)}; Onco, KG Physio and Boba ${so>=0?"add":"use"} ${M(Math.abs(so))} until they close.</p><p style="margin:0">Cash goes from ${M(D.open)} today to <b>${M(D.close)}</b> at ${esc(dty(D.lastW))}. Lowest point ${M(D.low.v)} in the week of ${esc(dty(D.low.w))}${D.low.v<St.settings.minCash?` (below the ${M(St.settings.minCash)} minimum)`:""}.</p>`;
  const kp=(l,x,d,cls)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${cls||""}">${esc(fk(x))}</span><span class="d">${d}</span></div>`;
  const th=`<tr><th class="lab">USD'000</th>${D.P.map(p=>`<th class="n">${esc(p.lab)}</th>`).join("")}<th class="n tc">Total</th></tr>`;
  const cell=x=>`<td class="n ${x<-0.5?"neg":""}">${Math.abs(x)<0.5?"–":esc(fs(x))}</td>`;
  const row=(t,a,cls)=>`<tr${cls?` class="${cls}"`:""}><td class="lab">${esc(t)}</td>${a.map(cell).join("")}${cell(a.reduce((p,q)=>p+q,0))}</tr>`;
  const sub=(t,a)=>`<tr class="grand"><td class="lab">${esc(t)}</td>${a.map(x=>`<td class="n">${esc(fk(x))}</td>`).join("")}<td class="n tc"></td></tr>`;
  let body=sub("Cash at the start",D.start);
  for(const r of D.rows){body+=row(r.t,r.v);if(r.k==="exc")for(const k of r.kids.filter(x=>x.p))body+=row("   "+k.t,k.p,"kid")}
  body+=sub("Cash at the end",D.end);
  return `<section id="where"><div class="shead"><div><div class="eyebrow">${esc(sc)} · ${esc(gr)}</div><h2>Where the cash goes, today to ${esc(dty(D.lastW))}</h2></div><span class="small">Follows the Nexxus sale and 2027 growth switches and every edit</span></div>
  <div class="kpis" style="--k:5">${kp("Cash today",D.open,"All entities, start of this week")}${kp("Nexxus proceeds",nx,"Sale money in (ONC, KGP, BOB)")}${kp("Funding",fu,"Funding tab")}${kp("Exceptionals",ex,"One-offs paid, all entities",ex<0?"neg":"")}${kp("Cash at "+dt(D.lastW),D.close,"Low point "+fk(D.low.v)+" ("+dt(D.low.w)+")",D.close<St.settings.minCash?"neg":"")}</div>
  <div class="callout info">${msg}</div>
  <div class="card"><div class="shead"><h3>Bridge: from cash today to ${esc(dty(D.lastW))}</h3><span class="small">Open a bar to see what is inside</span></div>${wfHTML(steps)}</div>
  <div class="card"><div class="shead"><h3>When it happens</h3><span class="small">Same bridge by quarter; exceptionals by family</span></div><div class="tw"><table class="sx"><thead>${th}</thead><tbody>${body}</tbody></table></div></div>
  ${how(null,`<p>Sources and uses of cash for the whole group, from this week to the end of 2027. Nexxus proceeds are the One-off items of category "Nexxus proceeds"; funding is the Funding tab; exceptionals are every entity's One-offs block less the Nexxus proceeds. Operating cash of each brand is all its blocks except one-offs, funding and intercompany (its tax included). HTL central is shown as opex and taxes. Intercompany transfers cancel out in the group; what is left after rounding shows as Other.</p>`)}</section>`}
