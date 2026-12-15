
(function(){
"use strict";
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ENT={HTL:"HTL central",ONC:"Onco Group",KGP:"KG Physio",BOB:"Boba",SMO:"Snuggle Me",ILT:"Il Tutto",TUT:"Tutti Bambini"};
const ENT_ORDER=["HTL","ONC","KGP","BOB","SMO","ILT","TUT"];
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CATS=[["cobros","Collections"],["mkt","Marketing"],["pos","Inventory & POs"],["log","Logistics & warehousing"],["opex","Opex"],["int","Interest"],["tax","Tax"],["oth","Other operating"],["one","One-offs & financing"],["fund","Funding"],["ic","Intercompany"]];
const SEC_EN={cobros:"Collections",pos:"Trade payments & financing (POs)",mkt:"Marketing",log:"Logistics & fulfilment",opex:"Opex",int:"Interest",tax:"Tax",one:"One-offs"};
/* subtotal names exactly as in the Consol. FCF sheet */
const SEC_XL={cobros:"Total Collections",pos:"Net Trade Payments - POs",mkt:"Marketing",log:"Trade Payments - Logistics",opex:"Total Opex Payments",int:"Total Interest",tax:"Total Tax",one:"One-offs"};
const LINE_FIX={"Amazong Lending Repayment":"Amazon Lending Repayment"};
const EXC_CATS=["Other","Hedge Unwind","Sanlucar fees","CH Fees","AlixPartners","Stock Clearance","Nexxus proceeds"];
const PAL=["var(--c1)","var(--c2)","var(--c3)","var(--c4)","var(--c5)","var(--c6)","var(--c7)","var(--c8)"];
const GROW_FIXED="budget";
try{if(localStorage.getItem("cf-scen")==="bleed")localStorage.setItem("cf-scen","harvest")}catch(_){}
const St={srcDocs:{},scen:(()=>{try{const v=localStorage.getItem("cf-scen");return v==="nosale"||v==="harvest"||v==="bleed"?"nosale":"sale"}catch(_){return "sale"}})(),harv:(()=>{try{const v=localStorage.getItem("cf-scen");return v==="bleed"}catch(_){return false}})(),bleed:(()=>{try{return localStorage.getItem("cf-scen")==="bleed"}catch(_){return false}})(),up:(()=>{try{return localStorage.getItem("cf-scen")==="upside"}catch(_){return false}})(),lev:{refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},levBy:(()=>{try{return JSON.parse(localStorage.getItem("cf-lev3")||"{}")||{}}catch(_){return {}}})(),grow:GROW_FIXED,scenDocs:{},scope:"GRP",sec:"overview",weeks:[],notes:{},items:[],entdetail:{},recon:{},months:[],cur:null,horizon:13,open:{},db:null,canWrite:null,settings:{minCash:3000,entityMin:100},msub:"bridge",mcol:7,xf:{exc:{c:[],q:"",t:"all"},tax:{c:[],q:"",t:"all"}},mid:null,downloads:null,yy:false,kids:true};

/* ---------- formatting ---------- */
function grp(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",")}
function f0(v){if(v===null||v===undefined||isNaN(v))return "–";const r=Math.round(v);if(r===0)return "–";return r<0?"("+grp(-r)+")":grp(r)}
function fs(v){if(isNaN(v))return "–";const r=Math.round(v);return (r>0?"+":r<0?"−":"")+grp(Math.abs(r))}
function fk(v){if(isNaN(v))return "–";const r=Math.round(v);return (r<0?"−":"")+grp(Math.abs(r))}
/* year of a week column: 2027 weeks get their own header colour, and the first week of a year a gold divider with the year */
function yc(iso){const d=new Date(iso+"T00:00:00Z"),y=d.getUTCFullYear();return (y>2026?" y27":"")+(d.getUTCMonth()===0&&d.getUTCDate()<=7?" ys":"")}
function yt(iso){const d=new Date(iso+"T00:00:00Z");return d.getUTCMonth()===0&&d.getUTCDate()<=7?`<span class="ytag">${d.getUTCFullYear()}</span>`:""}
function dt(iso){const d=new Date(iso+"T00:00:00Z");return d.getUTCDate()+" "+MON[d.getUTCMonth()]+(St.yy?" "+String(d.getUTCFullYear()).slice(2):"")}
function dty(iso){const d=new Date(iso+"T00:00:00Z");return d.getUTCDate()+" "+MON[d.getUTCMonth()]+" "+d.getUTCFullYear()}
function addDays(iso,n){const d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function range(iso){const e=addDays(iso,6);const a=new Date(iso+"T00:00:00Z"),b=new Date(e+"T00:00:00Z");return a.getUTCMonth()===b.getUTCMonth()?`${a.getUTCDate()}–${b.getUTCDate()} ${MON[b.getUTCMonth()]}`:`${a.getUTCDate()} ${MON[a.getUTCMonth()]} – ${b.getUTCDate()} ${MON[b.getUTCMonth()]}`}
const lc=t=>/^[A-Z][a-z]/.test(t)?t[0].toLowerCase()+t.slice(1):t;
const sum=(a,n)=>(a||[]).slice(0,n).reduce((x,y)=>x+(+y||0),0);
const Z=n=>new Array(n).fill(0);
function status(k,t){$("dot").className="dot "+(k||"");$("stxt").textContent=t}
function dcls(d){return d<-0.5?"neg":d>0.5?"pos":""}
/* accepts 1,250 · 1250.5 · -250 · (250) · 1.250,5 */
function parseNum(s){s=String(s||"").trim().replace(/\s/g,"");if(!s)return NaN;let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}s=s.replace(/^[−–]/,"-");
  if(s.includes(",")&&s.includes(".")){if(s.lastIndexOf(",")>s.lastIndexOf("."))s=s.replace(/\./g,"").replace(",",".");else s=s.replace(/,/g,"")}
  else if(s.includes(",")){s=/^-?\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,""):s.replace(",",".")}
  const v=parseFloat(s);return isNaN(v)?NaN:(neg?-Math.abs(v):v)}
let toastT;function toast(t){let el=$("toast");if(!el){el=document.createElement("div");el.id="toast";el.className="toast";el.setAttribute("role","status");document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{el.hidden=true},2600)}
function how(title,body){return `<details class="how"><summary>${esc(title||"How to read this")}</summary><div>${body}</div></details>`}

/* ---------- data and recalculation ---------- */
function prevOf(doc){const i=St.weeks.findIndex(w=>w.id===doc.id);return i>=0?St.weeks[i+1]||null:null}
function align(src,srcWeeks,weeks){return weeks.map(w=>{const i=srcWeeks.indexOf(w);return i<0?NaN:(+src[i]||0)})}
function horizonEnd(doc){return Math.min(13,doc.weeks.length)}
const HZ_END="2027-12-27";
function isoWeek(iso){const d=new Date(iso+"T00:00:00Z");const t=new Date(d);t.setUTCDate(d.getUTCDate()+3-((d.getUTCDay()+6)%7));const y=new Date(Date.UTC(t.getUTCFullYear(),0,4));return 1+Math.round(((t-y)/864e5-3+((y.getUTCDay()+6)%7))/7)}
function enLabels(fc){for(const s of fc.sections||[]){s.label=SEC_EN[s.id]||s.label;for(const l of s.lines||[]){const o=l.orig||l.label;l.label=LINE_FIX[o]||o}}return fc}
/* extends the forecast to the end of 2027: each line repeats the average of its last 13 weeks; one-offs at zero */
const extMemo=new Map();
function extendDoc(doc,X){
  const N0=doc.weeks.length;const extra=[];let w=doc.weeks[N0-1];while((w=addDays(w,7))<=HZ_END)extra.push(w);
  if(!extra.length)return {doc,X,extFrom:N0};
  const k=extMemo.get(doc.id);if(k&&k.X===X&&k.doc===doc)return k.v;
  const E=extra.length,avg=a=>{const s=a.slice(Math.max(0,N0-13),N0);return s.reduce((x,y)=>x+(+y||0),0)/(s.length||1)};
  const ext=(a,zero)=>{const m=zero?0:avg(a);return a.slice(0,N0).concat(new Array(E).fill(m))};
  const fc=JSON.parse(JSON.stringify(X.fc));const T=N0+E;
  /* entities with no collections in the last 13 weeks (the US entities sold to Nexxus) stay at zero */
  let ed=null;const dead=new Set();
  if(X.ed){ed=JSON.parse(JSON.stringify(X.ed));for(const e of Object.keys(ed)){const c=ed[e].cats;const live=Math.abs(avg(c.cobros||[]))>0.5||e==="HTL";if(!live)dead.add(e);
    for(const key of Object.keys(c))c[key]=ext(c[key],key==="one"||key==="fund"||!live);for(const key of Object.keys(ed[e].lines||{}))ed[e].lines[key].forEach(l=>{l.v=ext(l.v,!live)})}}
  for(const s of fc.sections){const z=s.id==="one"||s.id==="fund";for(const l of s.lines){l.v=ext(l.v,z);if(l.by)for(const b of l.by)b.v=ext(b.v,z||dead.has(b.e))}}
  /* loans (Shopify Capital): the extrapolated repayment stops once the balance left at the end of her model (doc.loanEnd) is repaid (Joanna 7 Dec) */
  if(ed&&doc.loanEnd)for(const [e,L] of Object.entries(doc.loanEnd)){const xe=ed[e];if(!xe||!xe.lines||!xe.lines[L.cat])continue;const ln=xe.lines[L.cat].find(l=>l.label===L.label);if(!ln)continue;
    let left=+L.bal||0;const sec=fc.sections.find(s=>s.lines.some(l=>l.id===L.line));const cl=sec&&sec.lines.find(l=>l.id===L.line);
    for(let i=N0;i<T;i++){const r=+ln.v[i]||0;const nv=-Math.min(-r,Math.max(0,left));const d=nv-r;left-= -nv;if(Math.abs(d)<1e-9)continue;ln.v[i]=nv;xe.cats[L.cat][i]=(+xe.cats[L.cat][i]||0)+d;
      if(cl){cl.v[i]+=d;const bb=cl.by&&cl.by.find(x=>x.e===e);if(bb)bb.v[i]+=d}}}
  const entFlow=e=>Z(T).map((_,i)=>Object.values(ed[e].cats).reduce((a,v)=>a+(+v[i]||0),0));
  if(ed&&fc.entities){ /* group = sum of entities */
    const tot=Z(T);for(const e of Object.keys(fc.entities))if(ed[e]){const f=entFlow(e);for(let i=N0;i<T;i++)tot[i]+=f[i]}
    const secSum=i=>fc.sections.reduce((a,s)=>a+s.lines.reduce((b,l)=>b+l.v[i],0),0);
    const adj=Z(T);for(let i=N0;i<T;i++)adj[i]=tot[i]-secSum(i);
    if(adj.some(x=>Math.abs(x)>=0.5)){const ps=fc.sections.find(s=>s.id==="pos")||fc.sections[0];ps.lines.push({id:"__ext",label:"Extrapolation adjustment: entities with no activity (US)",v:adj})}}
  for(const s of fc.sections)s.total=s.lines.reduce((acc,l)=>acc.map((x,i)=>x+l.v[i]),Z(T));
  const one=fc.sections.find(s=>s.id==="one");
  const net=Z(T).map((_,i)=>i<N0?fc.net[i]:fc.sections.reduce((a,s)=>a+s.total[i],0));
  const fnd=fc.sections.find(s=>s.id==="fund");const op=net.map((v,i)=>i<N0?fc.opfcf[i]:v-(one?one.total[i]:0)-(fnd?fnd.total[i]:0));
  const roll=(bop0,eop,flows)=>{const e2=eop.slice(0,N0),b2=[];for(let i=N0;i<T;i++)e2.push(e2[i-1]+flows[i]);for(let i=0;i<T;i++)b2.push(i?e2[i-1]:bop0);return {eop:e2,bop:b2}};
  const g=roll(fc.bop[0],fc.eop,net);fc.net=net;fc.opfcf=op;fc.eop=g.eop;fc.bop=g.bop;
  if(fc.entities)for(const e of Object.keys(fc.entities)){const en=fc.entities[e];const fl=ed&&ed[e]?entFlow(e):Z(T);const r=roll(en.bop[0],en.eop,fl);en.eop=r.eop;en.bop=r.bop;en.flow=(en.flow||Z(N0)).slice(0,N0).concat(fl.slice(N0))}
  const d2=Object.assign({},doc,{weeks:doc.weeks.concat(extra),weekNums:(doc.weekNums||doc.weeks.map(isoWeek)).concat(extra.map(isoWeek))});
  const v={doc:d2,X:{fc,ed,dG:X.dG.concat(Z(E)),changed:X.changed},extFrom:N0};extMemo.set(doc.id,{X,doc,v});return v;
}
/* ---------- entity line assumptions (Joanna 4 Dec): every line of every entity can follow its own assumption (amount + frequency) or a value typed in one week.
   Stored as adj items with eline {cat,idx,label}: mode "rule" (rule {amt,ccy,sign,freq,day,start,end}) or "man" (w, val in USD'000).
   Their weekly effect is always recomputed here as (assumption or typed value) − model line, so it stays live. A typed week wins over the assumption. ---------- */
const EL_CATS=new Set(["cobros","pos","mkt","log","opex","int"]);
const FREQS=[["W","Weekly"],["2W","Every 2 weeks"],["M","Monthly"],["Q","Quarterly"],["Y","Annual"],["1","One-off"]];
const ELK=(e,cat,idx)=>e+"|"+cat+"|"+idx;
/* Joanna 8 Dec ("2027 tiene que tener las mismas líneas que 2026"): which consolidated line an entity line belongs to (same grouping as her Consol. FCF; checked against the cobros entity splits) */
const CL_AMZ={BOB:/^(Beco|Boba)$/,ONC:/^(Baby Uma|Bumco|Cherish|Cradle Star|Onco|Trunki|Beco|Event Uplift)/,SMO:/^(Snuggle Me Organic|Prime Day|Black Friday)/,TUT:/^Tutti Bambini$/};
function clOfLabel(doc,e,cat,lab,idx){
  if(cat==="cobros"){const d=St.entdetail[doc.id],ls=(d&&d.entities[e]&&d.entities[e].lines&&d.entities[e].lines.cobros)||[];
    const one=l=>{if(e==="KGP"||(CL_AMZ[e]&&CL_AMZ[e].test(l)))return "amz-collections";if(/^(Collections D2C|\(-\) Returns|Tutti\.com|\(-\) D2C Comm|\(-\) Payment Com|- Returns|- Commissions|D2C Sales|\(-\) Commissions)/.test(l))return "d2c-collections";if(/^(Exhibitions|Expos)/.test(l))return "expo-other-collections";return "b2b-collections"};
    if(/^\(\+\) (VAT|GST)/.test(lab)){let j=(idx!=null&&ls[idx]&&ls[idx].label===lab?idx:ls.findIndex(x=>x.label===lab))-1;while(j>=0&&/^\(\+\)/.test(ls[j].label))j--;return j>=0?one(ls[j].label):"b2b-collections"}return one(lab)}
  if(cat==="mkt")return /PPC/i.test(lab)?"marketing-amz":/^Other/.test(lab)?"marketing-other":"marketing-d2c";
  if(cat==="log")return e==="TUT"?"tut-fulfilment":e==="ILT"?"ilt-fulfilment":e==="SMO"?"smo-fulfilment":"3pl-warehousing";
  if(cat==="pos"){const R=[[/^FXPC Repayment/,"fxpc-repayment"],[/^FXPC Drawdown/,"fxpc-drawdown"],[/HSBC Loan Bond Repayment/,"hsbc-repayment"],[/HSBC Loan Bond Draw/,"hsbc-drawdown"],[/Shopify Capital.*Repayment/,"shopify-capital-repayment"],[/Shopify Capital.*Draw/,"shopify-capital-drawdown"],[/^Live POs? - Deposit/,"live-pos-deposit"],[/^Live POs?.*Balance/,"live-pos-balance"],[/^Live POs? - Freight/,"live-pos-freight"],[/^Closed POs/,"closed-pos-freight-duty"],[/Import VAT/,"import-vat-gst"],[/^New POs - Deposit/,"new-pos-deposit"],[/^New POs - Balance/,"new-pos-balance"],[/^New POs - Freight|Estimated Freight/,"new-pos-freight-duty"]];for(const [r,id] of R)if(r.test(lab))return id;return "other"}
  if(cat==="opex"){if(/Payroll|^NI |PAYE|Superannuation|Agency|Contractor|Personnel|Pension|Sanitas|Healthcare|Medical|Benefits|^VAs/i.test(lab))return "payroll";if(/^Office/.test(lab))return "office";if(/Insurance/.test(lab))return "insurance";if(/Software|Netsuite|Oracle|Google|G-Suite|Shopify|Loop|Attentive|Northbeam|DoiT|Softcat|PayFit|SPS|Website|Orderwise|Hard &/i.test(lab))return "software";if(/Audit|BDO|EY |GRANT|Grant Thornton|Accounting|Tax Compliance|Galan|^IP |Consult|CountX|S&W|Legal|Advisory/i.test(lab))return "professional";return "other-opex"}
  if(cat==="int")return "interest";if(cat==="tax")return "vat-sales-tax-corp-tax";return null}
function clLine(doc,fc,it){const s=fc.sections.find(x=>x.id===it.sec);if(!s)return null;const el=it.eline||{};const id=it.cl||clOfLabel(doc,it.e,el.cat||it.sec,el.label||"",el.idx);return id&&s.lines.some(l=>l.id===id)?id:null}
function elIdx(doc,e,cat,el){const d=St.entdetail[doc.id],ls=d&&d.entities[e]&&d.entities[e].lines&&d.entities[e].lines[cat];if(!ls)return -1;if(ls[el.idx]&&ls[el.idx].label===el.label)return el.idx;const hit=ls.reduce((a,l,i)=>l.label===el.label?a.concat(i):a,[]);return hit.length===1?hit[0]:-1}
function elModel(doc,e,cat,idx){const d=St.entdetail[doc.id],l=d&&d.entities[e]&&d.entities[e].lines&&d.entities[e].lines[cat]&&d.entities[e].lines[cat][idx];return l?l.v:null}
function ruleSched(doc,r){const fx=r.ccy==="USD"?1:(+r.fx||fxOf(r.ccy)),amt=Math.abs(+r.amt||0)*fx;
  if(!amt)return {};if(r.freq==="1")return doc.weeks.includes(r.start)?{[r.start]:Math.round(r.sign*amt*1000)/1000}:{};
  return schedPays(doc,{freq:r.freq,start:r.start,end:r.end,amt,sign:r.sign,day:r.day})}
const elMemo=new Map();
/* HSBC ID facility schedule by week (local currency) for an idf item */
/* customer name from a NetSuite line label: drop the account codes */
function custName(l){const t=String(l||"").split(/\s+:\s+/).pop();return t.replace(/\b[A-Z]{4,6}\d{3}\s+/g,"").trim()||String(l||"")}
/* customers of the financed collections, in the order of the lines: collections (v) and new invoices (inv) by week */
function idfCust(S){const m=[];S.forEach((x,i)=>(x.byc||[]).forEach((c,k)=>{if(!m[k])m[k]={l:c.l,t:c.t,v:S.map(()=>0),inv:S.map(()=>0)};m[k].v[i]=c.v;m[k].inv[i]=c.inv}));return m}
/* weeks from invoice to cash, from the NetSuite payment terms (same as TUT Terms): 90 days 13, 60 days 8, 40 days 6, 35 days 5, Boots end of next month ~6, 30 days 4 */
const IDF_TERMS={ARGOS:13,COSTC:13,DUNEL:8,SHOPD:8,ASDAS:8,HALFO:8,NEXTP:6,BOOTS:6,ROBER:5,WAYFA:1,TESCO:1};
function idfTerm(l,ov){const k=String(l||"").slice(0,5);if(ov&&ov[k]!=null)return +ov[k];return IDF_TERMS[k]!=null?IDF_TERMS[k]:4}
function idfSched(doc,id){elPays(doc);const m=elMemo.get(doc.id);return m&&m.idf?m.idf.get(id)||null:null}
function elPays(doc){const its=St.items.filter(i=>i.week===doc.id&&i.kind==="adj"&&(i.eline||i.mode==="idf"));if(!its.length)return null;
  const sig=JSON.stringify(its);const m=elMemo.get(doc.id);if(m&&m.sig===sig&&m.ed===St.entdetail[doc.id])return m.v;
  const W=doc.weeks,out=new Map(),g={},LD={},IDF=new Map();
  for(const it of its){if(!it.eline)continue;const ix=elIdx(doc,it.e,it.eline.cat,it.eline);const k=ELK(it.e,it.eline.cat,ix);(g[k]=g[k]||[]).push(it)}
  const addLD=(k,p)=>{const a=LD[k]=LD[k]||Z(W.length);for(const w in p){const i=W.indexOf(w);if(i>=0)a[i]+=p[w]}};
  for(const k in g){const [e,cat,ix]=k.split("|");const mv=+ix>=0?elModel(doc,e,cat,+ix):null;if(!mv){g[k].forEach(it=>out.set(it.id,{}));continue}
    const man=g[k].filter(i=>i.mode==="man"),rule=g[k].find(i=>i.mode==="rule"),set=g[k].find(i=>i.mode==="set"),mw=new Set(man.map(i=>i.w));
    for(const it of man){const i=W.indexOf(it.w),p={};if(i>=0){const d=Math.round(((+it.val||0)-(+mv[i]||0))*1000)/1000;if(d)p[it.w]=d}out.set(it.id,p);addLD(k,p)}
    let ri0=-1,ri1=-2;
    if(rule){const r=rule.rule,sch=ruleSched(doc,r),p={};ri0=W.indexOf(r.start);ri1=W.indexOf(r.end);
      if(ri0>=0&&ri1>=ri0)for(let i=ri0;i<=ri1;i++){if(mw.has(W[i]))continue;const d=Math.round(((sch[W[i]]||0)-(+mv[i]||0))*1000)/1000;if(d)p[W[i]]=d}
      out.set(rule.id,p);addLD(k,p)}
    /* weekly values (e.g. collections phased by payment terms): typed weeks and a line assumption win over them */
    if(set){const p={};for(const [w,v] of Object.entries(set.set||{})){const i=W.indexOf(w);if(i<0||mw.has(w)||(ri0>=0&&i>=ri0&&i<=ri1))continue;const d=Math.round(((+v||0)-(+mv[i]||0))*1000)/1000;if(d)p[w]=d}out.set(set.id,p);addLD(k,p)}}
  /* HSBC ID facility: what is still owed is repaid from that week's financed collections (model line + any change made to it) until it is 0 */
  /* Joanna 7 Dec: redraws typed by week (local currency, f.draws) go back on the facility and are repaid the same way; available to redraw = limit (f.lim) − owed */
  /* Joanna 7 Dec: what can be drawn also needs new invoices. Borrowing base = advance rate (f.adv, 80%) × eligible invoices: those still unpaid at the start (f.book, NetSuite Open AR not yet due) + new invoices − invoices collected of the financed customers.
     New invoices of a week = that customer's forecast collections one payment term later (idfTerm), so they follow the sales we forecast and any edit to those lines. Can draw up to the lower of the base and the limit, less what is owed. */
  for(const it of its){if(it.mode!=="idf")continue;const f=it.idf||{},p={},fx=+f.fx||1,dr=f.draws||{},lim=+f.lim||0,adv=f.adv!=null&&f.adv!==""?+f.adv:0.8,hasB=f.book!=null&&f.book!=="";let bal=(+f.bal||0)*fx,base=hasB?adv*(+f.book):0;const S=[];
    const CL0=[];for(const el of f.lines||[]){const ix=elIdx(doc,it.e,f.cat,el);if(ix<0)continue;const mv=elModel(doc,it.e,f.cat,ix)||[];const ld=LD[ELK(it.e,f.cat,ix)];CL0.push({l:custName(el.label),t:idfTerm(el.label,f.terms),v:W.map((_,i)=>(+mv[i]||0)+(ld?ld[i]:0))})}
    for(let i=0;i<W.length;i++){let fin=0,inv=0;const byc=[];for(const c of CL0){const v=c.v[i],L=W.length,nv=i+c.t<L?c.v[i+c.t]:c.v.slice(Math.max(0,L-4)).reduce((a,b)=>a+b,0)/Math.min(4,L);fin+=v;inv+=nv;byc.push({l:c.l,t:c.t,v:v/fx,inv:nv/fx})}
      const o=bal,d=(+dr[W[i]]||0)*fx;bal+=d;const r=Math.min(Math.max(0,bal),Math.max(0,fin));bal-=r;const net=Math.round((d-r)*1000)/1000;if(net)p[W[i]]=net;
      const bo=base;if(hasB)base+=adv*(inv-fin)/fx;const upTo=hasB?(lim?Math.min(lim,base):base):lim;
      S.push({w:W[i],open:o/fx,draw:d/fx,fin:fin/fx,inv:inv/fx,repay:r/fx,close:bal/fx,adv,hasB,bopen:hasB?bo:null,bclose:hasB?base:null,upTo,lim,avail:(hasB||lim)?upTo-bal/fx:null,byc,cash:d-r})}
    out.set(it.id,p);IDF.set(it.id,S)}
  elMemo.set(doc.id,{sig,ed:St.entdetail[doc.id],v:out,idf:IDF});return out}
/* the Exceptionals rows show the exceptional items plus every potential uplift that is included (it sits in Funding in the cashflow) */
const timAs=(doc,kind)=>kind!=="exc"&&kind!=="tax"?[]:itemsOf(doc,"tim").filter(t=>t.sec===(kind==="tax"?"tax":"one")&&Object.keys(t.pay||{}).length).map(t=>({...t,cat:"Timing",paid:true,label:(t.label||"Timing")+" (timing)"}));
const excIts=(doc,kind)=>kind!=="exc"?[...itemsOf(doc,kind),...timAs(doc,kind)]:[...itemsOf(doc,"exc"),...timAs(doc,"exc"),...itemsOf(doc,"upl").filter(u=>u.inc&&!u.removed).map(u=>({...u,label:(u.label||"Potential uplift")+" (uplift · "+(u.lik||"Medium")+")"}))];
/* timing items (Timing tab): amt = cash effect when it happens (+ in, − out); fcw = week where the forecast already has it ("" = not in the forecast); w = your decision: "" leave as forecast, a week = it happens that week (moved out of fcw), "x" = take it out of fcw (already paid / will not happen) */
/* entity flow before transfers: the model flow already excludes sweeps; transfers booked on the page come out too */
function flowX(doc,fc,e,n){const en=fc.entities[e],W=doc.weeks,f=(en.flow||Z(n)).slice(0,n).map(v=>+v||0);while(f.length<n)f.push(0);for(const it of itemsOf(doc,"ic"))for(const [iso,amt] of Object.entries(it.pay||{})){const i=W.indexOf(iso);if(i<0||i>=n)continue;if(it.from===e)f[i]+=+amt||0;if(it.to===e)f[i]-=+amt||0}return f}
function timPay(it){const p={},a=+it.amt||0,f=it.fcw||"";if(!a)return p;const add=(w,v)=>{if(w)p[w]=Math.round(((p[w]||0)+v)*1000)/1000};
  if(it.type==="early"){const w=it.w==="x"?f:it.w;if(w)add(w,-a)}else if(it.w==="x"){if(f)add(f,-a)}else if(it.w&&it.w!==f){add(it.w,a);if(f)add(f,-a)}for(const k in p)if(!p[k])delete p[k];return p}
/* Scenarios: "sale" = the forecast as loaded (with the Nexxus sale). "nosale" = her model recalculated without the sale,
   stored in scen/<weekId> as the difference against the sale case line by line (fc for the group lines, ent for each entity);
   one-offs are handled by leaving out the sale-only items (Nexxus proceeds, AMZ severance, the no-new-POs assumptions, the weekly sweeps). */
/* Joanna 9 Dec: third view. "Hold & grow" = no sale, ONC/KGP/BOB keep buying (St.scen nosale). "Hold & harvest" = no sale, Amazon brands stop buying from Q2 and sell down their stock (St.scen nosale + St.harv). Item field hscen: "harvest" = only in Hold & harvest, "hold" = only in Hold & grow. */
/* 10 Dec (Joanna): refi and Shopify loan switch on/off with their own buttons. Item field lever: "refi" | "shopify" */
function lvHid(i,lv){return !!(i&&((i.lever&&!(lv&&lv[i.lever]===true))||(i.leverOff&&lv&&lv[i.leverOff]===true)))}
/* 10 Dec: Crayhill cases. hscen "up" = only in Upside (sale view + St.up), "base" = only in Base (sale view, not Upside) */
function hHid(i,mode,harv,up,bl){if(!i||!i.hscen)return false;if(i.hscen==="nodown")return mode==="nosale"&&!harv;if(i.hscen==="down")return !(mode==="nosale"&&!harv);if(i.hscen==="bleed")return !(mode==="nosale"&&!!harv);if(i.hscen==="up")return !(mode==="sale"&&!!up);if(i.hscen==="base")return !(mode==="sale"&&!up);const H=mode==="nosale"&&!!harv;return i.hscen==="harvest"?!H:(i.hscen==="hold"?H:false)}
/* 15 Dec (Joanna "LAS EXPLICACIONES DEL OVERVIEW… MAS BREVE MAIN BULLETS… Y QUE CAMBIEN CUANDO CAMBIO ALGO"): short bullets, numbers computed live from the case (EBITDA to cash by entity, exceptionals, Nexxus proceeds) */
/* 15 Dec (Joanna "con shopify loan quiero poder poner cuando se recibe"): week received chosen on the page; repayments recalculated = pct of Il Tutto D2C (incl. GST, AUD) from the next week until amount + fee is repaid */
function shpItem(){const wk=St.cur||((St.weeks||[])[0]||{}).id;const L=(St.items||[]).filter(i=>i.kind==="fund"&&i.lever==="shopify"&&i.shp);const f=L.find(i=>i.week===wk)||L.slice().sort((a,b)=>a.week<b.week?1:-1)[0];return f?shpOv(f):f}
function shpApply(it,rcv){const sh=it.shp;sh.rcv=rcv;const lc={[rcv]:+sh.aud||0};let owed=(+sh.aud||0)+(+sh.fee||0);
  for(const w of Object.keys(sh.d2c||{}).sort()){if(w<=rcv||owed<=1e-6)continue;const r=Math.min(owed,(+sh.pct||0)*(+sh.d2c[w]||0));if(r>0){lc[w]=-Math.round(r*1000)/1000;owed-=r}}
  it.lcpay=lc;const fx=+it.fx||1;it.pay={};for(const w in lc)it.pay[w]=Math.round(lc[w]*fx*1000)/1000;
  it.label="Shopify loan Il Tutto, AUD "+((+sh.aud||0)/1000).toLocaleString("en-GB")+"M (week of "+dty(rcv)+") + AUD "+(+sh.fee||0)+"k fixed fee, repaid from D2C sales"+(owed>1e-3?" (AUD "+Math.round(owed)+"k still owed after 27 Dec 2027)":"");return it}
function shpUI(){const sel=$("shpw");if(!sel)return;const it=shpItem();if(!it){sel.hidden=true;return}sel.hidden=false;
  const ws=[];for(let d=new Date("2027-01-04T00:00:00Z");d<=new Date("2027-12-27T00:00:00Z");d=new Date(d.getTime()+7*864e5))ws.push(d.toISOString().slice(0,10));
  const key=ws.join()+"|"+it.shp.rcv+"|"+ro();if(sel.dataset.k!==key){sel.innerHTML=ws.map(w=>`<option value="${w}"${w===it.shp.rcv?" selected":""}>Received w/c ${esc(dty(w))}</option>`).join("");sel.dataset.k=key}
  sel.disabled=ro()}
const CASELIVE=new Map();
function caseLive(c,L){const key=[St.cur,c,JSON.stringify(L||{})].join("|");if(CASELIVE.has(key))return CASELIVE.get(key);
  const K=CASES[c];let out=null;if(!K||!Object.keys(St.scenDocs||{}).length)return null;
  const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev,svH=St.horizon,svY=St.yy;
  try{St.horizon="Y27";St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},L||{});scenSync();
    const d=St.weeks.find(w=>w.id===St.cur);if(d&&St.scenDocs[d.id]){const ent=[],R={};
      const nx=[],one={};for(const it of excIts(d,"exc")){const isNx=it.cat==="Nexxus proceeds"||/^Nexxus proceeds/i.test(it.label||"");
        for(const [w,v] of Object.entries(it.pay||{})){const x=+v||0;if(Math.abs(x)<0.5||w>"2027-12-31")continue;
          if(isNx){if(x>0)nx.push([w,x])}else{const l=(it.label||it.cat||"").replace(/\s*\(.*$/,"").split(" · ")[0].trim();const o=one[l]||(one[l]={v:0,w});o.v+=x;if(w<o.w)o.w=w}}}
      out={ent,R,nx:nx.sort((a,b)=>a[0]<b[0]?-1:1),one:Object.entries(one).map(([l,o])=>({l,v:o.v,w:o.w})).filter(o=>Math.abs(o.v)>=50).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))}}}
  catch(err){console.error(err);out=null}finally{St.horizon=svH;St.yy=svY;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}
  CASELIVE.set(key,out);return out}
function caseNote(cc,raw){
const nos=cc?(CASES[cc]&&CASES[cc].scen==="nosale"):St.scen==="nosale",c=cc||(nos?(St.harv?"bleed":"down"):(St.up?"up":"base")),L=cc?Object.assign({},(St.levBy||{})[cc]||{}):(St.lev||{});
const T={base:"Base case",up:"Upside",down:"Downside",bleed:"Amazon bleed-down"};
const ck=cc||Object.keys(CASES).find(k=>CASES[k].scen===(nos?"nosale":"sale")&&!!CASES[k].up===!!St.up&&!!CASES[k].harv===!!St.harv)||c;
const Z=caseLive(ck,L);const M=v=>(v<0?"−":v>0?"+":"")+(Math.abs(v)/1000).toFixed(1)+"M",Mn=v=>(v<0?"−":"")+(Math.abs(v)/1000).toFixed(1)+"M",mon=w=>new Date(w+"T00:00:00Z").toLocaleString("en-GB",{month:"short",timeZone:"UTC"})+" "+w.slice(2,4);
const G=k=>Z&&Z.R[k]?Z.R[k][Z.R[k].length-1]:0;
const top=(k,n)=>{if(!Z||!Z.R[k])return "";const a=Z.ent.map((e,i)=>[e,Z.R[k][i]]).filter(x=>Math.abs(x[1])>=100).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(0,n);return a.length?" ("+a.map(x=>x[0]+" "+M(x[1])).join(", ")+")":""};
const nxOn=!nos&&L.nexxus===true;let b=[];
if(nos)b.push("No Nexxus sale: Onco, KG Physio, Boba keep trading on Joanna's top-20 SKUs file.");
else if(!nxOn)b.push("Nexxus button: off. No sale: Onco, KG Physio, Boba trade as in the Downside.");
else{const t=Z?Z.nx.reduce((a,x)=>a+x[1],0):0;b.push("Nexxus button: ON. Sale proceeds "+(Z&&Z.nx.length?(t/1000).toFixed(2)+"M ("+[...new Set(Z.nx.map(x=>x[0]))].map(w=>esc(dty(w))).join(", ")+")":"n/a")+" + 0.5M holdback in 2028; KG Physio leaves the group.")}
const AMZT=nxOn?" Amazon team leaves in December.":" HTL exactly as today (Amazon team kept).";const R={base:"Sales: Tutti Q1 −5%, Snuggle Me H1 −5%, Il Tutto on budget."+AMZT,up:"Sales: on budget except Snuggle Me Q1 −5%."+AMZT,down:"Sales: Tutti, Il Tutto, Snuggle Me at 2026 level from April. HTL exactly as today (Amazon team kept).",bleed:"Onco, KG Physio, Boba stop buying from April 2027 and sell down their stock."};
b.push(R[c]);
const A={[c]:b};
const mn=+((St.settings||{}).minCash)||0;
const common=["First 13 weeks (to 7 Mar): only POs already placed. Changes to 2027 start on 8 Mar.","Stock: Tutti buys at budget cost of sales; cover ≥2.5 months (Il Tutto, Snuggle Me ≥3).","Flexport: 1.5M facility on freight only (Onco, KG Physio, Boba, Snuggle Me); lost at the Nexxus completion.","Tax: no UK corporation tax; AU 25% of Il Tutto profit; Tutti VAT £100k a month, £500k at quarter end.",`Sweeps to HTL above each entity's minimum; Tutti never sweeps; group minimum ${Mn(mn)}; no automatic funding.`,"HTL as today (HTL Lite savings only as a memo); Tutti HSBC interest 6.5% (assumed)."];
const lv=[["refi","Refi: "+(nos?"20M into HTL, w/c 28 Jun 2027":"25M into HTL, w/c 26 Apr 2027")+" (terms pending)."],["shopify","Shopify loan: AUD 3M into Il Tutto w/c "+(shpItem()?dty(shpItem().shp.rcv):"22 Mar 2027")+", fee AUD 222k, repaid with 17.5% of D2C."],["goglobal","GoGlobal: deal 1 May 2027; 0.9M costs at closing, 1M success fees in June."]];
if(!nos)lv.unshift(["nexxus","Nexxus: ON = sale; off = Onco, KG Physio, Boba as in the Downside."]);
lv.push(["flexport","Lose Flexport: no freight-facility draws from 4 Jan 2027; freight paid direct."]);
lv.push(["hsbc","HSBC +1M GBP: Tutti loan-bond limit 2.5M GBP from 4 Jan 2027, 10-week bonds, 6.5%."]);
const li=a=>a.map(x=>`<li>${x}</li>`).join("");
const TODO=[];
if(raw)return {T:T[c],A:A[c],common,lv,L};
const todoBox=TODO.length?`<div class="scnbar" style="border-color:#FEC84B;background:#FFFAEB;color:#93370D;margin-top:8px"><b>To update (not in the numbers yet)</b><ul style="margin:6px 0 0 18px;padding:0">${li(TODO)}</ul></div>`:"";
return `<div class="scnbar" style="border-color:#D0D5DD;background:#F9FAFB;color:#344054"><b>${T[c]}</b><ul style="margin:6px 0 4px 18px;padding:0">${li(A[c])}</ul><b>All cases</b><ul style="margin:4px 0 4px 18px;padding:0">${li(common)}</ul><b>Buttons</b> (only included when pressed)<ul style="margin:4px 0 0 18px;padding:0">${lv.map(([k,t])=>`<li>${L[k]===true?"<b>ON</b> · ":"off · "}${t}${L[k]===true?levImpTxt(c,L,k):""}</li>`).join("")}</ul></div>${todoBox}`}
/* 15 Dec (Joanna "cuando le de a on a algún botón salga el impacto de cada botón"): impact of each button that is ON = group cash with the case's buttons as they are minus the same with that one button off, to end of 2027 */
const LEVIMP=new Map();
function levEop(c,L){let doc0=St.weeks.find(w=>w.id===St.cur);if(!doc0||!CASES[c]||!Object.keys(St.scenDocs||{}).length)return null;const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev,svH=St.horizon,svY=St.yy;let out=null;
  try{St.horizon="Y27";St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},L);scenSync();doc0=St.weeks.find(w=>w.id===St.cur);if(doc0&&St.scenDocs[doc0.id]){const X0=C(doc0);const ex=extendDoc(doc0,X0);out={w:ex.doc.weeks.slice(),e:ex.X.fc.eop.slice(0,ex.doc.weeks.length)}}}
  catch(err){console.error(err);out=null}finally{St.horizon=svH;St.yy=svY;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}return out}
function levImpact(c,L,k){const key=[St.cur,c,JSON.stringify(L),k,JSON.stringify((St.items||[]).map(i=>i.id+(i.updatedAt||"")+(i.__v||""))).length,(St.items||[]).length].join("|");if(LEVIMP.has(key))return LEVIMP.get(key);
  const on=levEop(c,L),off=levEop(c,Object.assign({},L,{[k]:false}));let r=null;
  if(on&&off&&on.e.length&&off.e.length){const n=Math.min(on.e.length,off.e.length);let li=0,lo=0;for(let i=0;i<n;i++){if(on.e[i]<on.e[li])li=i;if(off.e[i]<off.e[lo])lo=i}
    r={end:on.e[n-1]-off.e[n-1],endW:on.w[n-1],low:on.e[li]-off.e[lo],lowOn:on.e[li],lowW:on.w[li]}}
  if(LEVIMP.size>200)LEVIMP.clear();LEVIMP.set(key,r);return r}
function levImpTxt(c,L,k){const r=levImpact(c,L,k);if(!r)return "";const m=v=>(v>=0?"+":"−")+(Math.abs(v)/1000).toFixed(2)+"M";
  return ` <span style="display:inline-block;margin-left:4px;padding:1px 8px;border-radius:999px;background:#F4EBFF;color:#5925DC;font-weight:600">Impact on group cash: ${m(r.end)} at ${esc(dty(r.endW))} · lowest point ${m(r.low)} (now ${esc(fk(r.lowOn))}, ${esc(dty(r.lowW))})</span>`}

/* 11 Dec (Joanna "una TAB SUPER visual… vertical con el saldo de grupo por semana… base, upside, downside, main assumptions en cada uno") */
/* data of the Overview tab, shared with the board Excel Overview sheet */
function ovData(doc0){const svH=St.horizon,svY=St.yy;let W=[],S={};
  try{St.horizon="Y27";const X0=C(doc0);const ex=extendDoc(doc0,X0);W=ex.doc.weeks.slice();const n=W.length;for(const c of Object.keys(CASES))S[c]=altGroupEop(doc0.id,n,c)||[]}
  finally{St.horizon=svH;St.yy=svY}
  const E={};for(const c of Object.keys(CASES))E[c]=altExc(doc0.id,c);
  const NX={};for(const c of Object.keys(CASES)){const ws=Object.keys(E[c]||{}).filter(w=>(E[c][w]||[]).some(x=>/^Nexxus proceeds/i.test(x.l)&&x.v>0)).sort();NX[c]={};ws.forEach((w,k)=>{NX[c][w]={k:k+1,v:E[c][w].filter(x=>/^Nexxus proceeds/i.test(x.l)).reduce((t,x)=>t+x.v,0)}})}
  const ORD=k=>k+(k===1?"st":k===2?"nd":k===3?"rd":"th");
  const MI=St.items.filter(i=>i.week===doc0.id&&i.kind==="memo").sort((a,b)=>(a.ord||0)-(b.ord||0));let hcum=0;
  const HL=W.map(w=>{const t=MI.reduce((a,it)=>a+(+((memoPay(it)||{})[w])||0),0);hcum+=t;return {t,cum:hcum}});
  return {W,S,E,NX,ORD,HL,ks:Object.keys(CASES),mn:+St.settings.minCash||0}}
function vOverview(doc0){
  const svH=St.horizon,svY=St.yy;let W=[],S={};
  try{St.horizon="Y27";const X0=C(doc0);const ex=extendDoc(doc0,X0);W=ex.doc.weeks.slice();const n=W.length;
    for(const c of Object.keys(CASES))S[c]=altGroupEop(doc0.id,n,c)||[]}
  finally{St.horizon=svH;St.yy=svY}
  const E={};for(const c of Object.keys(CASES))E[c]=altExc(doc0.id,c);
  /* 11 Dec (Joanna): sticker on the weeks the Nexxus payments land, per case */
  const NX={};for(const c of Object.keys(CASES)){const ws=Object.keys(E[c]||{}).filter(w=>(E[c][w]||[]).some(x=>/^Nexxus proceeds/i.test(x.l)&&x.v>0)).sort();NX[c]={};ws.forEach((w,k)=>{NX[c][w]={k:k+1,v:E[c][w].filter(x=>/^Nexxus proceeds/i.test(x.l)).reduce((t,x)=>t+x.v,0)}})}
  const ORD=k=>k+(k===1?"st":k===2?"nd":k===3?"rd":"th");
  const MI=St.items.filter(i=>i.week===doc0.id&&i.kind==="memo").sort((a,b)=>(a.ord||0)-(b.ord||0));let hcum=0;
  const HL=W.map(w=>{const parts=MI.map(it=>[it.label||"",+((memoPay(it)||{})[w])||0]).filter(x=>Math.abs(x[1])>=0.5);const t=parts.reduce((a,x)=>a+x[1],0);hcum+=t;return {parts,t,cum:hcum}});
  const hmax=Math.max(1,...HL.map(x=>x.cum));
  const ks=Object.keys(CASES),mn=+St.settings.minCash||0,col=c=>"#"+CASES[c].col,bg=c=>"#"+CASES[c].bg;
  const mx=Math.max(mn,...ks.flatMap(c=>S[c].map(v=>+v||0)));const lo=Math.min(0,...ks.flatMap(c=>S[c].map(v=>+v||0)));const span=mx-lo||1;
  const M1=v=>(v<0?"−":"")+(Math.abs(v)/1000).toFixed(1)+"M";
  const stat=c=>{const a=S[c];if(!a.length)return null;let li=0;a.forEach((v,i)=>{if(v<a[li])li=i});return {end:a[a.length-1],low:a[li],lw:W[li],under:a.filter(v=>v<mn).length,uw:W[a.findIndex(v=>v<mn)]}};
  const cards=ks.map(c=>{const st=stat(c),I=caseNote(c,true);if(!st)return "";
    const lv=I.lv.map(([k,t])=>{let im="";if(I.L[k]===true){const r=levImpact(c,I.L,k);if(r)im=` ${r.end>=0?"+":"−"}${(Math.abs(r.end)/1000).toFixed(2)}M`}return `<span class="ovlv${I.L[k]===true?" on":""}"${im?` title="Impact of this button on group cash at the end of 2027"`:""}>${I.L[k]===true?"ON":"off"} · ${esc(t.split(":")[0])}${im}</span>`}).join("");
    return `<div class="ovcard" style="--cc:${col(c)};--cb:${bg(c)}"><div class="ovh"><b>${esc(CASES[c].lab)}</b><span>Group cash, USD</span></div>
    <div class="ovbig">${M1(st.end)}<small>at ${esc(dty(W[W.length-1]))}</small></div>
    <div class="ovkp"><div><span>Lowest point</span><b class="${st.low<mn?"neg":""}">${M1(st.low)}</b><small>${esc(dty(st.lw))}</small></div><div><span>Weeks under the ${M1(mn)} minimum</span><b class="${st.under?"neg":""}">${st.under}</b><small>${st.under?"from "+esc(dty(st.uw)):"never"}</small></div></div>
    <ul class="ova">${I.A.map(x=>`<li>${x}</li>`).join("")}</ul><div class="ovlvs">${lv}</div></div>`}).join("");
  const com=caseNote(ks[0],true).common;
  const pos=v=>((v-lo)/span*100).toFixed(2);const zero=pos(0),mline=pos(mn);
  const sh=t=>t.length>44?t.slice(0,42)+"…":t;
  const exl=(a,c,w)=>{if(!a||!a.length)return `<td class="ovxe"></td>`;const t=a.reduce((x,y)=>x+y.v,0);
    const pop=`<span class="ovpop" role="tooltip"><b class="ovpt" style="color:${col(c)}">Exceptionals · ${esc(CASES[c].lab)} · week of ${esc(dty(w))}</b>${a.map(x=>`<span class="ovpr"><span>${esc(x.e?x.e+" · ":"")}${esc(x.l)}</span><b class="${x.v<0?"n":"p"}">${fk(x.v)}</b></span>`).join("")}<span class="ovpr ovptot"><span>Total</span><b class="${t<0?"n":"p"}">${fk(t)}</b></span></span>`;
    return `<td class="ovxe"><span class="ovchip ${t<0?"n":"p"}" tabindex="0">${t>0?"+":""}${fk(t)}<i>${a.length>1?a.length:""}</i>${pop}</span></td>`};
  let rows="",pm="";
  W.forEach((w,i)=>{const m=w.slice(0,7),nm=m!==pm;pm=m;
    const cells=ks.map(c=>{const v=+S[c][i]||0,a=Math.min(+zero,+pos(v)),b=Math.max(+zero,+pos(v));const neg=v<mn;
      return `<td class="ovc${neg?" und":""}"><div class="ovbar"><i class="ovmin" style="left:${mline}%"></i><i class="ovfill" style="left:${a}%;width:${(b-a).toFixed(2)}%;background:${neg?"#F04438":"#C4CAD4"}"></i><span>${fk(v)}</span>${NX[c][w]?`<b class="ovnx" title="Nexxus ${ORD(NX[c][w].k)} payment · ${esc(CASES[c].lab)} · week of ${esc(dty(w))}: ${fk(NX[c][w].v)}">${ORD(NX[c][w].k)} Nexxus</b>`:""}</div></td>${exl(E[c][w],c,w)}`}).join("");
    const hl=HL[i];const hcell=`<td class="ovsp"></td><td class="ovc ovh2" title="HTL Lite savings accumulated to this week: ${hl.cum>=0.5?fk(hl.cum):"0"} (memo, not in the cash)"><div class="ovbar"><i class="ovfill" style="left:0;width:${(hl.cum/hmax*100).toFixed(2)}%;background:#E9A8D2"></i><span>${hl.cum>=0.5?fk(hl.cum):"–"}</span></div></td>`;
    rows+=`<tr class="${nm?"ovm":""}"><th>${nm?`<em>${esc(new Date(w+"T00:00:00Z").toLocaleString("en-GB",{month:"short",year:"numeric",timeZone:"UTC"}))}</em>`:""}${esc(dty(w))}</th>${cells}${hcell}</tr>`});
  return `<style>
.ovgrid{display:grid;grid-template-columns:repeat(${ks.length},1fr);gap:14px;margin:6px 0 14px}
.ovcard{border:1px solid var(--cc);border-top:6px solid var(--cc);border-radius:12px;background:#fff;padding:14px 16px;box-shadow:0 1px 3px rgba(16,24,40,.08)}
.ovh{display:flex;justify-content:space-between;align-items:baseline}.ovh b{font-size:20px;color:var(--cc)}.ovh span{font-size:12px;color:#667085}
.ovbig{font-size:38px;font-weight:800;color:var(--cc);margin:6px 0 8px;line-height:1}.ovbig small{display:block;font-size:12px;font-weight:500;color:#667085;margin-top:4px}
.ovkp{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:var(--cb);border-radius:8px;padding:8px 10px;margin-bottom:10px}.ovkp span{display:block;font-size:11px;color:#475467}.ovkp b{font-size:18px}.ovkp small{display:block;font-size:11px;color:#667085}.ovkp .neg{color:#D92D20}
.ova{margin:0 0 8px 16px;padding:0;font-size:12.5px;line-height:1.45;color:#344054}.ova li{margin-bottom:4px}
.ovlvs{display:flex;flex-wrap:wrap;gap:6px}.ovlv{font-size:11px;border:1px solid #D0D5DD;border-radius:999px;padding:2px 8px;color:#667085}.ovlv.on{background:#5925DC;border-color:#5925DC;color:#fff}
.ovcom{border:1px solid #D0D5DD;background:#F9FAFB;border-radius:10px;padding:10px 14px;font-size:12.5px;color:#344054;margin-bottom:14px}.ovcom ul{margin:4px 0 0 16px;padding:0;columns:2;column-gap:28px}
table.ovt{width:100%;border-collapse:separate;border-spacing:0;font-size:12.5px;table-layout:fixed}table.ovt col.wk{width:150px}table.ovt col.hl{width:84px}table.ovt col.ovgap{width:18px}td.ovsp,th.ovsp{background:transparent!important;border:none!important;padding:0!important}table.ovt col.ex{width:74px}td.ovxe{padding:3px 4px;border-bottom:1px solid #F2F4F7;text-align:right;white-space:nowrap}.ovchip{display:inline-block;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;border-radius:999px;padding:1px 7px;cursor:help}.ovchip{position:relative}.ovpop{display:none;position:absolute;right:calc(100% + 6px);top:50%;transform:translateY(-50%);z-index:30;min-width:280px;max-width:420px;background:#fff;border:1px solid #D0D5DD;border-radius:10px;box-shadow:0 8px 24px rgba(16,24,40,.18);padding:8px 10px;text-align:left;font-weight:400;color:#344054;cursor:default;white-space:normal}.ovchip:hover .ovpop,.ovchip:focus .ovpop{display:block}.ovpt{display:block;font-size:11.5px;margin-bottom:4px}.ovpr{display:flex;justify-content:space-between;gap:12px;font-size:11.5px;line-height:1.5}.ovpr b{font-variant-numeric:tabular-nums}.ovpr b.n{color:#B42318}.ovpr b.p{color:#067647}.ovptot{border-top:1px solid #EAECF0;margin-top:3px;padding-top:3px;font-weight:700}.ovchip.n,.ovchip.p{background:#F2F4F7;color:#344054;border:1px solid #E4E7EC}.ovchip.h{background:#FCE7F6;color:#C11574}.ovchip i{font-style:normal;font-weight:500;font-size:9px;vertical-align:super;margin-left:1px;opacity:.7}td.ovh2{background:#FDF2FA}td.ovh2 .ovbar{height:16px}td.ovh2 .ovbar span{font-size:11px;top:0;color:#C11574}
table.ovt thead th{background:#101828;color:#fff;padding:8px 10px;text-align:left;z-index:2}
table.ovt thead th.cs{text-align:center}table.ovt thead th.ovhh{background:#FCE7F6!important;color:#C11574!important;font-size:11px;padding:6px 4px;box-shadow:inset 0 0 0 1px #F5C2E7}table.ovt thead th.ovhh b,table.ovt thead th.ovhh small{color:#C11574!important;opacity:1!important}table.ovt thead th.ovhh small{font-weight:500;font-size:10px}
table.ovt tbody th{white-space:nowrap;text-align:left;font-weight:500;color:#344054;padding:3px 10px;width:150px;border-bottom:1px solid #F2F4F7}
table.ovt tbody th em{display:block;font-style:normal;font-weight:700;color:#101828;font-size:11px;text-transform:uppercase;letter-spacing:.04em;margin-top:6px}
table.ovt tr.ovm td,table.ovt tr.ovm th{border-top:2px solid #98A2B3}
td.ovc{padding:3px 8px;border-bottom:1px solid #F2F4F7}td.ovc.und{background:#FEE4E2}tr.ovmr td,tr.ovmr th{border:none;padding-top:4px;padding-bottom:0}.ovml{position:relative;height:13px}.ovml span{position:absolute;transform:translateX(-50%);font-size:9.5px;font-weight:600;color:#D92D20;white-space:nowrap;line-height:13px}.ovnx{position:absolute;left:4px;top:50%;transform:translateY(-50%);z-index:3;border-radius:999px;background:#DCFAE6;color:#067647;border:1px solid #75E0A7;font-size:10px;font-weight:700;line-height:14px;padding:0 7px;white-space:nowrap;cursor:help}
.ovbar{position:relative;height:20px;border-radius:4px;background:#F2F4F7}
.ovfill{position:absolute;top:2px;bottom:2px;border-radius:3px;opacity:.9}
.ovmin{position:absolute;top:-2px;bottom:-2px;border-left:1px dashed #D92D20;z-index:1;opacity:.8}
.ovbar span{position:absolute;right:6px;top:2px;font-weight:700;font-variant-numeric:tabular-nums;color:#101828;text-shadow:0 0 3px #fff,0 0 3px #fff}
td.ovc.und .ovbar span{color:#B42318}
.ovx{margin:3px 2px 2px;font-size:10.5px;line-height:1.35;color:#475467}.ovx>div{display:flex;justify-content:space-between;gap:8px}.ovx span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.ovx b{font-weight:600;font-variant-numeric:tabular-nums}.ovx b.n{color:#B42318}.ovx b.p{color:#067647}.ovxt{border-top:1px solid #D0D5DD;margin-top:1px;padding-top:1px;font-weight:700;color:#101828}
@media print{table.ovt thead th{position:static}}
</style>
<div class="shead"><div><h2>Overview · group cash by case</h2></div><span class="small">USD'000 · every week to ${esc(dty(W[W.length-1]))} · each case with its own buttons (Refi, Shopify loan, GoGlobal) as you left them · red dashed line and pink cells = below the ${M1(mn)} group minimum · next to each balance, that week’s exceptionals in that case (hover for the detail; small number = how many items)</span></div>
<div class="ovgrid">${cards}</div>
<div class="ovcom"><b>Common to all cases</b><ul>${com.map(x=>`<li>${x}</li>`).join("")}</ul></div>
<div class="tw" style="overflow:visible"><table class="ovt"><colgroup><col class="wk">${ks.map(()=>`<col><col class="ex">`).join("")}<col class="ovgap"><col class="hl"></colgroup><thead><tr><th>Week</th>${ks.map(c=>`<th class="cs" colspan="2" style="background:${col(c)}">${esc(CASES[c].lab)}<br><span style="font-weight:500;font-size:11px">group cash · exceptionals</span></th>`).join("")}<th class="ovsp"></th><th class="cs ovhh" title="HTL Lite savings, accumulated (memo, not in the cash). Start month is set on the Summary tab."><b>HTL Lite</b><br><small>memo · ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][htlM()-1]} 27</small></th></tr></thead><tbody><tr class="ovmr"><th></th>${ks.map(()=>`<td class="ovc"><div class="ovml"><span style="left:${mline}%">min ${(mn/1000).toFixed(1)}M</span></div></td><td></td>`).join("")}<td class="ovsp"></td><td></td></tr>${rows}</tbody></table></div>`}
function scName(){return St.scen==="nosale"?(St.harv?"Amazon bleed-down":"Downside"):(St.up?"Upside":"Base case")+(nxOffNow()?" (Nexxus off)":"")}
function scenFor(w){return St.scen==="nosale"&&w&&St.scenDocs[w.id]?St.scenDocs[w.id]:null}
function saleOnly(i){const sd=St.scenDocs[i.week];if(!sd)return i.scen==="sale";if(i.scen==="sale")return true;if(i.scen==="both")return false;const so=sd.saleOnly||{};
  if((so.cats||[]).includes(i.cat||""))return true;if((so.labels||[]).some(l=>(i.label||"").startsWith(l)))return true;if((so.prefixes||[]).some(x=>(i.id||"").startsWith(x)))return true;
  if(so.amzPayroll&&i.kind==="adj"&&/^Payroll - Amazon/.test(i.label||""))return true;return false}
function scenAdd(a,d){return a.map((x,k)=>+((+x||0)+(+d[k]||0)).toFixed(3))}
function scenCum(d){let c=0;return d.map(x=>c+=(+x||0))}
function scenDoc(w,sd){const x=JSON.parse(JSON.stringify(w)),f=x.forecast,D=sd.fc||{};x.scen="nosale";
  for(const sec of f.sections||[]){const sdd=(D.sections||{})[sec.id];if(!sdd)continue;if(sdd.total)sec.total=scenAdd(sec.total,sdd.total);
    for(const ln of sec.lines||[]){const ld=(sdd.lines||{})[ln.id];if(!ld)continue;if(ld.v)ln.v=scenAdd(ln.v,ld.v);
      for(const [e,v] of Object.entries(ld.by||{})){ln.by=ln.by||[];const k=ln.by.find(b=>b.e===e);if(k)k.v=scenAdd(k.v,v);else ln.by.push({e,v:v.slice()})}}}
  if(D.net){f.net=scenAdd(f.net,D.net);const c=scenCum(D.net);f.eop=scenAdd(f.eop,c);f.bop=scenAdd(f.bop,[0].concat(c.slice(0,-1)))}
  if(D.opfcf&&f.opfcf)f.opfcf=scenAdd(f.opfcf,D.opfcf);
  for(const [e,ed] of Object.entries(sd.ent||{})){const fe=f.entities&&f.entities[e];if(!fe||!ed.flow)continue;const c=scenCum(ed.flow);fe.flow=scenAdd(fe.flow,ed.flow);fe.eop=scenAdd(fe.eop,c);fe.bop=scenAdd(fe.bop,[0].concat(c.slice(0,-1)))}
  return x}
function scenEd(ed,sd){const x=JSON.parse(JSON.stringify(ed));for(const [e,d] of Object.entries(sd.ent||{})){const xe=x.entities[e];if(!xe)continue;
    for(const [c,v] of Object.entries(d.cats||{}))xe.cats[c]=scenAdd(xe.cats[c]||v.map(()=>0),v);
    for(const [c,arr] of Object.entries(d.lines||{})){xe.lines=xe.lines||{};const L=xe.lines[c]=xe.lines[c]||[];for(const l of arr){if(l.i!=null&&L[l.i])L[l.i].v=scenAdd(L[l.i].v,l.d);else L.push({label:l.label,v:l.d.slice(),scen:1})}}}
  return x}
/* 14 Dec (Joanna "que el base y el upside, nexxus sea también un botón y que si no lo activo bob y onc y kgp sigan el downside"): lever "nexxus".
   Base/Upside with the Nexxus button OFF = Onco, KG Physio, Boba (and the HTL Nexxus/Amazon-team items) exactly as in the Downside; Tutti, Il Tutto, Snuggle Me and the rest of HTL stay in their case. */
const NX_ENTS=new Set(["ONC","KGP","BOB"]);
function nxOffNow(){return St.scen==="sale"&&!(St.lev&&St.lev.nexxus===true)}
function nxSide(i){if(!i)return false;if(NX_ENTS.has(i.e)||(i.kind==="ic"&&(NX_ENTS.has(i.from)||NX_ENTS.has(i.to))))return true;
  if(i.e!=="HTL"||i.kind==="ic"||i.lever||/^w50-exc-slt-bonus/.test(i.id||""))return false;return true}
function itVis(i,c){if(gHidIn(i,c.g)||lvHid(i,c.lv))return false;
  /* 14 Dec (Joanna "sin la venta me mantienes flexport en el base y el upside y lo dejas como un variable"): nxf "keep" = only Base/Upside with Nexxus off and Lose Flexport not pressed; nxf "sale" = hidden there */
  if(i.nxf){const keepFx=c.mode==="sale"&&c.nx&&!(c.lv&&c.lv.flexport===true);if(i.nxf==="keep"?!keepFx:keepFx)return false}
  if(c.nx&&nxSide(i))return (i.scen==="nosale"||!saleOnly(i))&&!hHid(i,"nosale",false,false,false);
  if(c.mode==="nosale")return (i.scen==="nosale"||!saleOnly(i))&&!hHid(i,"nosale",c.harv,c.up,c.bl);
  return i.scen!=="nosale"&&!hHid(i,"sale",c.harv,c.up,c.bl)}
function scenSync(){const S=St.__s||(St.__s={});
  if(St.weeks!==S.dW)S.rW=St.weeks;if(St.entdetail!==S.dE)S.rE=St.entdetail;
  if(St.items!==S.dI){S.rI=(S.dI&&S.rI&&S.ctx)?St.items.concat(S.rI.filter(i=>!itVis(i,S.ctx)&&!St.items.some(y=>y.id===i.id))):St.items}
  const key=St.scen+"|"+St.grow+"|"+(St.harv?"H":"")+(St.up?"U":"")+(St.bleed?"B":"")+"|"+JSON.stringify(St.lev||{})+"|"+Object.keys(St.scenDocs).map(k=>k+(St.scenDocs[k].updatedAt||"")+(St.scenDocs[k].__v||"")).join(",");
  if(S.key===key&&S.dW===St.weeks&&S.dE===St.entdetail&&S.dI===St.items)return;
  S.key=key;S.mode=St.scen;S.harv=St.harv;S.up=St.up;S.bl=!!St.bleed;S.lv=Object.assign({},St.lev);S.gmode=St.grow;S.cache=S.cache||new Map();
  const nx=nxOffNow(),ns=St.scen==="nosale"||nx;S.ctx={mode:St.scen,harv:St.harv,up:St.up,bl:!!St.bleed,lv:S.lv,g:St.grow,nx};
  St.weeks=S.dW=ns?S.rW.map(w=>{const sd=St.scenDocs[w.id];if(!sd)return w;const ck="w|"+w.id;const m=S.cache.get(ck);if(m&&m.src===w&&m.sd===sd)return m.v;const v=scenDoc(w,sd);S.cache.set(ck,{src:w,sd,v});return v}):S.rW;
  if(ns){const m={};for(const [id,ed] of Object.entries(S.rE||{})){const sd=St.scenDocs[id];if(!sd){m[id]=ed;continue}const ck="e|"+id;const c=S.cache.get(ck);if(c&&c.src===ed&&c.sd===sd){m[id]=c.v;continue}const v=scenEd(ed,sd);S.cache.set(ck,{src:ed,sd,v});m[id]=v}St.entdetail=S.dE=m}else St.entdetail=S.dE=S.rE;
  St.items=S.dI=(S.rI||[]).filter(i=>itVis(i,S.ctx)).map(shpOv)}
/* 15 Dec (Joanna "SHOPIFY SIGUE SIN FUNCIONAR, SE PONE EN MARZO SIEMPRE"): the received week chosen on the page is kept in this browser (localStorage cf-shprcv) and applied to the Shopify loan item in every calculation, so it works even when the database write does not land */
const SHPC=new Map();function shpOv(i){if(i.kind!=="fund"||i.lever!=="shopify"||!i.shp)return i;let r=null;try{r=localStorage.getItem("cf-shprcv")}catch(_){}if(!r||r===i.shp.rcv)return i;const k=i.id+"|"+r;const c=SHPC.get(k);if(c&&c.src===i)return c.v;const v=shpApply(JSON.parse(JSON.stringify(i)),r);SHPC.set(k,{src:i,v});return v}
/* Joanna 10 Dec: HTL Lite start month (memo rows only, never the cash). Each saving starts at the first payment after its notice: an annual renewal or a quarter already paid is lost, not moved */
function htlM(){try{return Math.min(12,Math.max(1,+localStorage.getItem("cf-htlm")||1))}catch(_){return 1}}
function memoPay(it){const m=htlM();return it.pm&&it.pm[m]?it.pm[m]:it.pay}
/* Joanna 10 Dec: open each HTL Lite memo row to see what is inside (person, system, office) for the chosen start month. Salaries: each person's monthly saving from start+offset, spread over the payroll weeks in proportion; systems/offices: weekly as paid */
function memoDet(it,W){const m=htlM(),d=it.det;if(!d)return[];if(d.pm)return(d.pm[m]||[]).map(([l,p])=>[l,p]);if(!d.base)return[];const L=d.base.map(([l,v,o])=>[l,v,m+o]).filter(x=>x[2]<=12);const pp=memoPay(it)||{};const out=L.map(([l])=>[l,{}]);
 for(const w of W){const x=+pp[w]||0;if(!x||w.slice(0,4)!=="2027")continue;const mo=+w.slice(5,7);let t=0;L.forEach(z=>{if(mo>=z[2])t+=z[1]});if(Math.abs(t)<1e-9)continue;L.forEach((z,i)=>{if(mo>=z[2])out[i][1][w]=x*z[1]/t})}
 return out.filter(([,p])=>Object.values(p).some(v=>Math.abs(v)>1e-9))}
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-htlm]");if(!s)return;try{localStorage.setItem("cf-htlm",String(+s.value||1))}catch(_){}keepScroll(render)});
/* Joanna 8 Dec: 2027 growth switch. Items with gscen "flat" only in the no-growth view, gscen "budget" only in the budget view */
function gHidIn(i,g){return (i.gscen==="flat"&&g!=="flat")||(i.gscen==="budget"&&g==="flat")}
/* Source of each cell (Joanna 7 Dec): yellow = comes from actual invoices or bills (Open AR, Open AP, Flexport Capital bills, HSBC loan bonds), green = forecast.
   src/<weekId> holds, per scenario, the share (0–100) of each model cell that comes from those documents; lines not listed are forecast. */
function srcOf(doc){const s=St.srcDocs&&St.srcDocs[doc.id];return s?(s[doc.scen==="nosale"?"nosale":"sale"]||null):null}
function srcFc(doc,sec,line,e){const s=srcOf(doc);if(!s)return null;const x=s.fc&&s.fc[sec]&&s.fc[sec][line];if(!x)return [];return e?(x.by&&x.by[e])||[]:x.s||[]}
function srcEnt(doc,e,cat,label,occ){const s=srcOf(doc);if(!s)return null;const m=s.ent&&s.ent[e];return (m&&m[cat+"|"+label+"|"+occ])||[]}
function srcCls(a,i,x){if(!a||Math.abs(+x||0)<0.5)return "";const v=a[i];return v!=null&&v>=50?" sd":" sf"}
function srcTip(a,i,x){if(!a||Math.abs(+x||0)<0.5)return "";const v=a[i];return v!=null&&v>0?(v>=99.5?"From actual invoices / bills":Math.round(v)+"% from actual invoices / bills"):"Forecast / assumption"}
function itemsOf(doc,kind){const a=St.items.filter(i=>i.week===doc.id&&(!kind?i.kind!=="memo":i.kind===kind));if(kind&&kind!=="adj")return a;const ep=elPays(doc);return ep?a.map(i=>(i.eline||i.mode==="idf")&&ep.has(i.id)?{...i,pay:ep.get(i.id)}:i):a}
const SEC_FOR={exc:"one",tax:"tax",fund:"fund",upl:"fund"};
/* funding that enters the cashflow: Funding tab items plus potential uplift switched to "include" */
const fundIts=doc=>itemsOf(doc).filter(i=>i.kind==="fund"||(i.kind==="upl"&&i.inc&&!i.removed));
const memo=new Map();
function C(doc){ /* the loaded forecast plus the changes made on this page */
  const key=doc.id+"|"+St.scen+(St.harv?"H":"");const sig=JSON.stringify(itemsOf(doc))+"|"+(doc.updatedAt||"")+"|"+(St.entdetail[doc.id]?1:0);
  const m=memo.get(key);if(m&&m.sig===sig&&m.doc===doc&&m.ed===St.entdetail[doc.id])return m.v;
  const N=doc.weeks.length,fc=enLabels(JSON.parse(JSON.stringify(doc.forecast)));
  const ed=St.entdetail[doc.id]?JSON.parse(JSON.stringify(St.entdetail[doc.id].entities)):null;
  const dG=Z(N),dE={};ENT_ORDER.forEach(e=>dE[e]=Z(N));
  const contrib=[];
  /* corrections to her consolidated sheet where it disagrees with her entity sheets (doc.cfix=[{sec,line,v:{week:delta},cashFrom,why}]): the line, totals and net move; closing cash only from cashFrom (before it her closing cash already came from the entities) */
  for(const F of doc.cfix||[]){const s=fc.sections.find(x=>x.id===F.sec);const l=s&&s.lines.find(x=>x.id===F.line);if(!l)continue;for(const [iso,d0] of Object.entries(F.v||{})){const i=doc.weeks.indexOf(iso);const d=+d0||0;if(i<0||!d)continue;l.v[i]+=d;s.total[i]+=d;fc.net[i]+=d;if(F.sec!=="one"&&F.sec!=="fund")fc.opfcf[i]+=d;if(!F.cashFrom||iso>=F.cashFrom)dG[i]+=d}}
  /* funding (capital injections) entered on the Funding tab: its own section below one-offs, outside OpFCF */
  if(fundIts(doc).length&&!fc.sections.find(x=>x.id==="fund"))fc.sections.push({id:"fund",label:"Funding",lines:[{id:"fund",label:"Capital injections",v:Z(N),by:[]}],total:Z(N)});
  if(itemsOf(doc,"upl").some(i=>i.inc&&!i.removed)){const fs0=fc.sections.find(x=>x.id==="fund");if(!fs0.lines.find(l=>l.id==="upl"))fs0.lines.push({id:"upl",label:"Potential uplift (included)",v:Z(N),by:[]})}
  for(const it of itemsOf(doc))contrib.push([it,1]);
  for(const it of itemsOf(doc,"adj"))if(it.nline&&it.line&&!(it.split&&it.split.length)){const s0=fc.sections.find(x=>x.id===it.sec);if(s0&&!s0.lines.find(l=>l.id===it.line))s0.lines.push({id:it.line,label:it.nline,v:Z(N),by:[]})}
  for(const it of itemsOf(doc,"tim")){const s0=fc.sections.find(x=>x.id===it.sec);if(s0&&!s0.lines.find(l=>l.id==="tim"))s0.lines.push({id:"tim",label:"Timing moves (Timing tab)",v:Z(N),by:[]})}
  for(const it of itemsOf(doc,"adj"))if(it.eline&&!clLine(doc,fc,it)){const s0=fc.sections.find(x=>x.id===it.sec);if(s0&&!s0.lines.find(l=>l.id==="eadj"))s0.lines.push({id:"eadj",label:"Changes to entity lines (assumptions and typed weeks)",v:Z(N),by:[]})}
  const base=doc.base||{};for(const k of ["exc","tax"])for(const b of base[k]||[])contrib.push([b,-1]);
  for(const [it,sg] of contrib){
    if(it.kind==="upl"&&(!it.inc||it.removed))continue;if(it.kind==="ic"){for(const [iso,amt] of Object.entries(it.pay||{})){const i=doc.weeks.indexOf(iso);const a=sg*(+amt||0);if(i<0||!a)continue;
      if(dE[it.from])dE[it.from][i]-=a;if(dE[it.to])dE[it.to][i]+=a;
      for(const [e,x] of [[it.from,-a],[it.to,a]])if(ed&&ed[e]&&ed[e].cats.ic){ed[e].cats.ic[i]+=x;const L=ed[e].lines=ed[e].lines||{};const ls=L.ic=L.ic||[];let al=ls.find(y=>y.label==="Transfers booked here");if(!al){al={label:"Transfers booked here",v:Z(ed[e].cats.ic.length)};ls.push(al)}al.v[i]+=x}}
      continue}
    const sid=it.kind==="adj"||it.kind==="tim"?it.sec:SEC_FOR[it.kind];const s=fc.sections.find(x=>x.id===sid);if(!s)continue;
    const L0=(it.kind==="adj"&&s.lines.find(l=>l.id===it.line))||(it.kind==="upl"&&s.lines.find(l=>l.id==="upl"))||(it.kind==="tim"&&s.lines.find(l=>l.id==="tim"))||s.lines[0];
    /* Joanna 8 Dec: changes go INTO the original lines. it.split=[{cl,el,oc,sh}] spreads an adjustment over consolidated line cl and entity line el (occurrence oc) by share sh; typed weeks/assumptions on an entity line go to that line's consolidated line (clLine) */
    let parts;if(it.kind==="adj"&&it.split&&it.split.length)parts=it.split.map(p=>({line:s.lines.find(l=>l.id===p.cl)||L0,sh:+p.sh||0,pv:p.v&&typeof p.v==="object"?p.v:null,el:p.el,oc:+p.oc||0,cl:true}));else{const cid=it.kind==="adj"&&it.eline?clLine(doc,fc,it):null;const ln=cid?s.lines.find(l=>l.id===cid):null;parts=[{line:ln||L0,sh:1,cl:!!ln}]}
    /* a split part with v={week:USD'000} takes exactly that amount that week (per-customer budget, Joanna 8 Dec); pay = sum of the parts */
    const wks=new Set(Object.keys(it.pay||{}));for(const P of parts)if(P.pv)for(const k in P.pv)wks.add(k);
    for(const iso of wks){const i=doc.weeks.indexOf(iso);const a=sg*(+((it.pay||{})[iso])||0);if(i<0||(!a&&!parts.some(P=>P.pv&&+P.pv[iso])))continue;
      s.total[i]+=a;fc.net[i]+=a;if(sid!=="one"&&sid!=="fund")fc.opfcf[i]+=a;dG[i]+=a;if(dE[it.e])dE[it.e][i]+=a;
      for(const P of parts){const pa=P.pv?sg*(+P.pv[iso]||0):a*P.sh;if(!pa)continue;const line=P.line;if(line){line.v[i]+=pa;if(line.by){let b=line.by.find(x=>x.e===it.e);if(!b&&(P.cl||sid==="fund"||line.id==="eadj"||line.id==="tim"||it.nline)){b={e:it.e,v:Z(N)};line.by.push(b)}if(b)b.v[i]+=pa}}
      if(ed&&ed[it.e]){const cat=sid;if(!ed[it.e].cats[cat]){const L1=Object.values(ed[it.e].cats)[0];ed[it.e].cats[cat]=Z(L1?L1.length:N)}if(ed[it.e].cats[cat]){ed[it.e].cats[cat][i]+=pa;const L=ed[it.e].lines=ed[it.e].lines||{};const ls=L[cat]=L[cat]||[];const AL=P.el||(it.kind==="tim"?"Timing moves (Timing tab)":it.kind==="upl"?"Potential uplift (included)":it.kind==="adj"&&it.nline?it.nline:sid==="fund"?"Capital injections":sid==="tax"&&ls.length?ls[0].label:sid==="one"?"Exceptionals":"Adjustments made here");let al=null;if(P.el){let k=0;for(const x of ls)if(x.label===P.el){if(k===P.oc){al=x;break}k++}}else{const ix=it.eline?elIdx(doc,it.e,cat,it.eline):-1;al=ix>=0&&ls[ix]?ls[ix]:ls.find(x=>x.label===AL)}if(!al){al={label:AL,v:Z(ed[it.e].cats[cat].length)};ls.push(al)}al.v[i]+=pa}}}}}
  const cum=a=>{let c=0;return a.map(x=>c+=x)};
  const cG=cum(dG);fc.eop=fc.eop.map((v,i)=>v+cG[i]);fc.bop=fc.bop.map((v,i)=>v+(i?cG[i-1]:0));
  if(fc.entities)for(const e of ENT_ORDER){const en=fc.entities[e];if(!en)continue;const c=cum(dE[e]);en.eop=en.eop.map((v,i)=>v+c[i]);en.bop=en.bop.map((v,i)=>v+(i?c[i-1]:0));if(en.flow)en.flow=en.flow.map((v,i)=>v+(dE[e][i]||0))}
  const changed=dG.some(x=>Math.abs(x)>0.05);
  const v={fc,ed,dG,changed};memo.set(key,{sig,doc,v,ed:St.entdetail[doc.id]});return v;
}
function prevForecast(doc){
  if(doc.prevForecast)return {fc:enLabels(JSON.parse(JSON.stringify(doc.prevForecast))),label:/^[\x00-\x7F]*$/.test(doc.prevLabel||"")&&doc.prevLabel?doc.prevLabel:"Previous forecast version (Compare sheet in the Excel)"};
  const p=prevOf(doc);if(!p||!p.forecast)return null;
  const al=a=>align(a||[],p.weeks,doc.weeks);const fc=C(p).fc;
  return {label:`${p.label} forecast (week of ${dty(p.weekStart)})`,fc:{
    sections:fc.sections.map(s=>({id:s.id,label:s.label,total:al(s.total),lines:s.lines.map(l=>({id:l.id,label:l.label,v:al(l.v)}))})),
    net:al(fc.net),opfcf:al(fc.opfcf),eop:al(fc.eop),bop:al(fc.bop),entities:fc.entities?Object.fromEntries(Object.entries(fc.entities).map(([k,v])=>[k,{eop:al(v.eop),bop:al(v.bop)}])):null}};
}

/* ---------- charts ---------- */
function niceStep(r){if(r<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(r)));const m=r/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p}
function axis(vals,H,pt,pb){const mx=Math.max(...vals,0),mn=Math.min(...vals,0);const step=niceStep((mx-mn)/4||1);const top=Math.ceil(mx/step)*step,bot=Math.floor(mn/step)*step;return {step,top,bot,y:v=>pt+(top-v)/((top-bot)||1)*(H-pt-pb)}}
function extBand(n,pl,bw,W,pr,top,bot){const f=St.extFrom;if(!(f<n))return "";const x0=pl+f*bw;return `<rect x="${x0}" y="${top}" width="${W-pr-x0}" height="${bot-top}" fill="var(--sunk)" opacity=".75"/><line x1="${x0}" x2="${x0}" y1="${top}" y2="${bot}" stroke="var(--muted)" stroke-dasharray="3 3"/><text x="${x0+6}" y="${top+12}" font-size="10.5" fill="var(--muted)" font-style="italic">Extrapolated →</text>`}
function grid(ax,W,pl,pr){let s="";for(let v=ax.bot;v<=ax.top+1e-6;v+=ax.step){s+=`<line x1="${pl}" x2="${W-pr}" y1="${ax.y(v)}" y2="${ax.y(v)}" stroke="var(--line)" stroke-width="1"${Math.abs(v)<1e-9?"":' stroke-dasharray="2 3"'}/><text x="${pl-6}" y="${ax.y(v)+4}" text-anchor="end" font-size="10.5" fill="var(--muted)" font-family="JetBrains Mono,monospace">${esc(fk(v))}</text>`}return s}
function xlabels(labels,W,x,H){let s="";const n=labels.length,every=Math.max(1,Math.ceil(n/(W<520?5:13)));for(let i=0;i<n;i+=every)s+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle" font-size="10.5" fill="var(--muted)">${esc(labels[i])}</text>`;return s}
/* closing cash (line) + net flow (bars), used in the board version */
/* the closing cash of every week written on its point; on narrow charts every other week, plus the low point and the last week */
function ptLabels(eop,x,y,bw,W,pl,pr,o,H,pb){const n=eop.length;let mi=0;eop.forEach((v,i)=>{if(v<eop[mi])mi=i});const step=bw>=36?1:2;let s="";
  eop.forEach((v,i)=>{const key=i===mi||i===n-1;if(!key&&(i%step||(step>1&&Math.abs(i-mi)<2)||(step>1&&n-1-i<2)))return;
    const pv=i>0?eop[i-1]:null,nv=i<n-1?eop[i+1]:null;const lo=(pv===null||pv>v)&&(nv===null||nv>v);let up=i===mi?false:!lo;if(!up&&y(v)+16>H-pb-2)up=true;
    const rising=pv!==null&&nv!==null&&pv<v&&v<nv,falling=pv!==null&&nv!==null&&pv>v&&v>nv;
    let tx=Math.min(Math.max(x(i),pl+18),W-pr-18),anc="middle";if(up&&rising){tx=x(i)-5;anc="end"}else if(up&&falling){tx=x(i)+5;anc="start"}
    const col=v<0?"var(--neg)":v<(o.min||-1e12)?"var(--warn)":i===n-1?"var(--accent)":"var(--ink2)";
    s+=`<text x="${tx}" y="${up?y(v)-8:y(v)+16}" text-anchor="${anc}" font-size="${key?11:10}" font-weight="${key?700:500}" fill="${col}" font-family="JetBrains Mono,monospace" paint-order="stroke" stroke="var(--surface)" stroke-width="3">${i===mi&&o.lowTag!==false?"Low ":""}${esc(fk(v))}</text>`});
  return s}
function cashChart(o,W){
  const n=o.eop.length,H=o.H||240,pl=52,pr=14,pt=18,pb=28;
  const ax=axis([...o.eop,...o.net,...(o.prev||[]).filter(x=>!isNaN(x)),o.min||0],H,pt,pb);const y=ax.y;
  const bw=(W-pl-pr)/n,x=i=>pl+i*bw+bw/2;let s=grid(ax,W,pl,pr);
  if(o.min&&o.min>ax.bot&&o.min<ax.top)s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(o.min)}" y2="${y(o.min)}" stroke="var(--warn)" stroke-width="1" stroke-dasharray="5 4"/><text x="${pl+4}" y="${y(o.min)-4}" font-size="10.5" fill="var(--warn)">${esc(o.minLabel||"Minimum")} ${esc(fk(o.min))}</text>`;
  o.net.forEach((v,i)=>{const y0=y(0),y1=y(v);s+=`<rect x="${pl+i*bw+bw*.24}" width="${bw*.52}" y="${Math.min(y0,y1)}" height="${Math.max(1,Math.abs(y1-y0))}" rx="2" fill="${v<0?"var(--neg)":"var(--pos)"}" opacity=".4"><title>${esc(o.labels[i])}: net flow ${esc(fk(v))}</title></rect>`});
  if(o.prev){const pts=o.prev.map((v,i)=>isNaN(v)?null:`${x(i)},${y(v)}`).filter(Boolean);s+=`<polyline fill="none" stroke="var(--prev)" stroke-width="2" stroke-dasharray="5 4" points="${pts.join(" ")}"/>`}
  s+=`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="${o.eop.map((v,i)=>`${x(i)},${y(v)}`).join(" ")}"/>`;
  o.eop.forEach((v,i)=>{s+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===n-1?4.5:3}" fill="${v<(o.min||0)?"var(--neg)":"var(--accent)"}" stroke="var(--surface)" stroke-width="1.5"><title>${esc(o.labels[i])}: closing cash ${esc(fk(v))}</title></circle>`});
  s+=ptLabels(o.eop,x,y,bw,W,pl,pr,{min:o.min,lowTag:false},H,pb);
  s+=xlabels(o.labels,W,x,H);
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.aria||"Closing cash by week and net flow")}">${s}</svg>`;
}
/* stacked bars by category */
function stackChart(o,W){
  const n=o.labels.length,H=o.H||220,pl=52,pr=14,pt=14,pb=28;
  const up=Z(n),dn=Z(n);o.series.forEach(se=>se.v.forEach((v,i)=>{if(v>0)up[i]+=v;else dn[i]+=v}));
  const ax=axis([...up,...dn],H,pt,pb);const y=ax.y;const bw=(W-pl-pr)/n,x=i=>pl+i*bw+bw/2;let s=(o.ext===false?"":extBand(n,pl,bw,W,pr,pt-6,H-pb))+grid(ax,W,pl,pr);
  const pu=Z(n),pd=Z(n);
  o.series.forEach(se=>se.v.forEach((v,i)=>{if(Math.abs(v)<0.5)return;const b=v>0?pu[i]:pd[i];const t=b+v;if(v>0)pu[i]=t;else pd[i]=t;const y0=y(b),y1=y(t);
    s+=`<rect x="${pl+i*bw+bw*.18}" width="${bw*.64}" y="${Math.min(y0,y1)}" height="${Math.max(1,Math.abs(y1-y0))}" fill="${se.color}"><title>${esc(o.labels[i])} · ${esc(se.name)}: ${esc(fk(v))}</title></rect>`}));
  for(let i=0;i<n;i++){const t=up[i]+dn[i];if(Math.abs(t)>=0.5&&n<=30){const yy=t<0?y(dn[i])+12:y(up[i])-4;s+=`<text x="${x(i)}" y="${yy}" text-anchor="middle" font-size="10" fill="var(--ink2)" font-family="JetBrains Mono,monospace">${esc(fk(t))}</text>`}}
  s+=xlabels(o.labels,W,x,H);
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.aria||"")}">${s}</svg>`;
}
const Charts={};
function drawCharts(){document.querySelectorAll("[data-chart]").forEach(el=>{if(el.closest("[hidden]"))return;const f=Charts[el.dataset.chart];if(f)el.innerHTML=f(Math.max(300,Math.round(el.clientWidth||600)))})}
let rto;window.addEventListener("resize",()=>{clearTimeout(rto);rto=setTimeout(drawCharts,120)});
function wfHTML(steps){
  let run=0,lo=0,hi=0;const pos=[];
  steps.forEach(s=>{if(s.sub){const a0=isNaN(+s.a)?run:+s.a;const p=[a0,a0+s.v];pos.push(p);lo=Math.min(lo,...p);hi=Math.max(hi,...p);return}const p=s.tot?[0,s.v]:[run,run+s.v];run=s.tot?s.v:run+s.v;pos.push(p);lo=Math.min(lo,...p);hi=Math.max(hi,...p)});
  const span=(hi-lo)||1,pc=v=>((v-lo)/span*100);
  return `<div class="wf">${steps.map((s,i)=>{const [a,b]=pos[i];const l=pc(Math.min(a,b)),w=Math.max(.6,Math.abs(pc(b)-pc(a)));const cls=s.sub?"sub "+(s.v>=0?"up":"dn"):s.tot?"tot":s.v>=0?"up":"dn";
    const ok=s.kids&&s.kids.length,k="wf:"+(s.k||s.t),op=ok&&St.open[k],act=ok?` data-open="${esc(k)}" role="button" tabindex="0" aria-expanded="${!!op}" title="Show what is inside"`:s.id&&s.edit?` data-item="${esc(s.id)}" role="button" tabindex="0" title="Open this item"`:"";
    const kh=op?`<div class="wfk">${(()=>{const L=s.kids.slice().sort((p,q)=>Math.abs(q.v)-Math.abs(p.v)),cap=L.some(x=>x.id)?60:15,top=L.slice(0,cap),rest=L.slice(cap).reduce((a,x)=>a+x.v,0);return top.map(x=>`<div class="wfkr"${x.id&&s.edit?` data-item="${esc(x.id)}" role="button" tabindex="0" title="Open this item"`:""}><span class="t">${esc(x.t)}${x.e?` <span class="em">${esc(x.e)}</span>`:""}</span><span class="val ${dcls(x.v)}">${esc(fs(x.v))}</span></div>`).join("")+(L.length>cap?`<div class="wfkr"><span class="t">${L.length-cap} more lines</span><span class="val ${dcls(rest)}">${esc(fs(rest))}</span></div>`:"")})()}</div>`:"";
    return `<div class="r${s.tot?" end":""}${s.sub?" sub":""}${ok||act?" go":""}"${act}><span class="t">${ok?`<span class="wfc">${op?"▾":"▸"}</span>`:""}${esc(s.t)}</span><span class="trk"><span class="zero" style="left:${pc(0)}%"></span><span class="bar ${cls}" style="left:${l}%;width:${w}%"></span></span><span class="val ${s.tot?"":dcls(s.v)}">${esc(s.tot?fk(s.v):fs(s.v))}</span></div>${kh}`}).join("")}</div>`;
}
function hbars(rows,opt){opt=opt||{};const mx=Math.max(...rows.map(r=>Math.abs(r.v)),1);const both=rows.some(r=>r.v>0)&&rows.some(r=>r.v<0);
  return `<div class="hbars">${rows.map(r=>{const w=Math.abs(r.v)/mx*(both?50:100);const st=both?(r.v<0?`right:50%;width:${w}%`:`left:50%;width:${w}%`):`left:0;width:${w}%`;
    return `<div class="hbar${r.go?" go":""}"${r.go?` data-gocat="${esc(r.go)}" role="button" tabindex="0" title="Show these items, largest first"`:""}><span>${r.dot?`<span class="tagc" style="background:${r.dot}"></span>`:""}${esc(r.t)}</span><span class="trk">${both?'<span class="mid" style="left:50%"></span>':""}<span class="b" style="${st};background:${r.color||(r.v<0?"var(--neg)":"var(--pos)")}"></span></span><span class="n ${opt.plain?"":dcls(r.v)}">${esc(opt.signed?fs(r.v):fk(r.v))}</span></div>`}).join("")}</div>`}

/* ---------- where the cash goes (Joanna 8 Dec: "dime donde se van los 5M y los 9M de Nexxus, hazme un bridge en otra tab"): cash today to the end of 2027, by source and use, live with every switch and edit ---------- */
const WC_P=[["Dec 2026","2026-01-01","2027-01-03"],["Q1 2027","2027-01-04","2027-04-04"],["Q2 2027","2027-04-05","2027-07-04"],["Q3 2027","2027-07-05","2027-10-03"],["Q4 2027","2027-10-04","2027-12-31"]];
function wcFam(it){const l=(it.label||"")+" "+(it.cat||"");if(/hedge/i.test(l))return "Hedge unwind";if(/bonus/i.test(l))return "Bonuses";if(/severance/i.test(l))return "Severances";if(it.cat==="CH Fees"||/crayhill/i.test(l))return "Crayhill / CH charges";if(/alix/i.test(l))return "AlixPartners";if(it.cat==="Sanlucar fees")return "Deal costs (legal, fees, insurance, closure)";if(it.kind==="tim")return "Timing (moved one-offs)";return "Other one-offs"}
/* Joanna 8 Dec: Where the cash goes follows the horizon shown (13 weeks unless the horizon is 2027) */
function wcOpt(){return {g:St.wcG||"q",f:St.wcF||"",t:St.wcT||"",n:St.horizon==="Y27"?1e9:13}}
function wcPeriods(W,o){const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];const ok=(w,i)=>(!o.f||w>=o.f)&&(!o.t||w<=o.t)&&(o.n===undefined||i<o.n);
  if(o.g==="m"){const P=[];W.forEach((w,i)=>{if(!ok(w,i))return;const k=w.slice(0,7);let p=P.find(x=>x.k===k);if(!p){p={k,lab:MN[+w.slice(5,7)-1]+" "+w.slice(0,4),idx:[]};P.push(p)}p.idx.push(i)});return P}
  if(o.g==="w")return W.map((w,i)=>ok(w,i)?{lab:dt(w),idx:[i]}:null).filter(Boolean);
  if(o.g==="a"){const idx=W.map((w,i)=>ok(w,i)?i:-1).filter(i=>i>=0);return idx.length?[{lab:"Total",idx}]:[]}
  return WC_P.map(([lab,a,b])=>({lab,idx:W.map((w,i)=>w>=a&&w<=b&&ok(w,i)?i:-1).filter(i=>i>=0)})).filter(p=>p.idx.length)}
function wcData(doc,X,o){
  o=o||{g:"q"};const W=doc.weeks,P=wcPeriods(W,o);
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
  if(res.some(x=>Math.abs(x)>=0.0005))rows.push({k:"oth",g:"out",t:"Other (intercompany timing, rounding)",v:res,kids:[]});
  let lo=first[0];for(let i=first[0]+1;i<=last[last.length-1];i++)if(fc.eop[i]<fc.eop[lo])lo=i;
  return {P,rows,start,end,tot,low:{v:fc.eop[lo],w:W[lo]},open:start[0],close:end[end.length-1],lastW:W[last[last.length-1]],firstW:W[first[0]]}}
function vWhere(doc,X){
  const O=wcOpt();const HW=doc.weeks.slice(0,Math.min(O.n,doc.weeks.length));if(O.f&&!HW.includes(O.f))O.f="";if(O.t&&!HW.includes(O.t))O.t="";if(O.f&&O.t&&O.f>O.t)O.t="";
  const D=wcData(doc,X,O),T=D.tot,g=k=>D.rows.find(r=>r.k===k),v=k=>{const r=g(k);return r?T(r.v):0};
  const nx=v("nx"),fu=v("fund"),ex=v("exc"),br=["TUT","ILT","SMO"].reduce((a,k)=>a+v(k),0),so=v("sold"),ht=v("htl")+v("htltax"),inn=nx+fu;
  const isT=D.firstW===doc.weeks[0];const steps=[{t:(isT?"Cash today":"Cash at "+dty(D.firstW))+" (all entities)",v:D.open,tot:true},...D.rows.map(r=>({k:"wc:"+r.k,t:r.t,v:T(r.v),kids:r.kids.map(x=>({t:x.t,v:x.v,id:x.id}))})).filter(s=>Math.abs(s.v)>=0.5),{t:"Cash at "+dty(D.lastW),v:D.close,tot:true}];
  const sc=scName(),gr=St.grow==="flat"?"no growth in 2027":"FY27 budget growth";
  const M=x=>(Math.abs(x)>=1000?(x/1000).toFixed(1).replace(/\.0$/,"")+"M":Math.round(x)+"k");
  const msg=`<p style="margin:0 0 6px"><b>${inn>=0.5?`${M(inn)} comes in from the sale and funding`:"No sale or funding money comes in"}${nx>=0.5&&fu>=0.5?` (Nexxus ${M(nx)}, funding ${M(fu)})`:""}.</b> Exceptionals take ${M(-ex)}${inn>=0.5?` (${Math.round(-ex/inn*100)}% of it)`:""} and HTL central ${M(-ht)} (opex and taxes). Tutti Bambini, Il Tutto and Snuggle Me add ${M(br)}; Onco, KG Physio and Boba ${so>=0?"add":"use"} ${M(Math.abs(so))} until they close.</p><p style="margin:0">Cash goes from ${M(D.open)} ${isT?"today":"at "+esc(dty(D.firstW))} to <b>${M(D.close)}</b> at ${esc(dty(D.lastW))}. Lowest point ${M(D.low.v)} in the week of ${esc(dty(D.low.w))}${D.low.v<St.settings.minCash?` (below the ${M(St.settings.minCash)} minimum)`:""}.</p>`;
const fsel=`<select id="wc-f" aria-label="From week">${HW.map(w=>`<option value="${w}"${w===(O.f||doc.weeks[0])?" selected":""}>${esc(dty(w))}</option>`).join("")}</select>`;const tsel=`<select id="wc-t" aria-label="To week">${HW.map(w=>`<option value="${w}"${w===(O.t||HW[HW.length-1])?" selected":""}>${esc(dty(w))}</option>`).join("")}</select>`;
  const gb=(g,l)=>`<button type="button" data-wcg="${g}" class="${O.g===g?"on":""}">${l}</button>`;
  const quick=[["","",""+"All"],[doc.weeks[0],doc.weeks.filter(w=>w<"2027-01-04").pop()||"","Dec 2026"],["2027-01-04","2027-06-28","H1 2027"],["2027-07-05","2027-12-27","H2 2027"],["2027-01-04","2027-12-27","2027"]].filter(([a])=>!a||HW.includes(a)).map(([a,b,l])=>`<button type="button" data-wcq="${a}|${b}" class="${(O.f||"")===a&&(O.t||"")===b?"on":""}">${l}</button>`).join("");
  const ctl=`<div id="wc-ctl" style="display:flex;flex-direction:row;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-start;padding:10px 14px;margin:0 0 14px;background:#fff;border:1px solid var(--line,#ddd);border-radius:10px"><span class="small"><b>Period</b></span><span class="small">From</span>${fsel}<span class="small">to</span>${tsel}<div class="seg">${quick}</div><span class="small" style="margin-left:8px"><b>Columns</b></span><div class="seg">${gb("w","Week")}${gb("m","Month")}${gb("q","Quarter")}${gb("a","Total only")}</div><span class="small">The Board Excel sheet uses the same period and columns.</span></div>`;
    const kp=(l,x,d,cls)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${cls||""}">${esc(fk(x))}</span><span class="d">${d}</span></div>`;
  const th=`<tr><th class="lab">USD'000</th>${D.P.map(p=>`<th class="n">${esc(p.lab)}</th>`).join("")}<th class="n tc">Total</th></tr>`;
  const cell=x=>`<td class="n ${x<-0.5?"neg":""}">${Math.abs(x)<0.5?"–":esc(fs(x))}</td>`;
  const row=(t,a,cls)=>`<tr${cls?` class="${cls}"`:""}><td class="lab">${esc(t)}</td>${a.map(cell).join("")}${cell(a.reduce((p,q)=>p+q,0))}</tr>`;
  const sub=(t,a)=>`<tr class="grand"><td class="lab">${esc(t)}</td>${a.map(x=>`<td class="n">${esc(fk(x))}</td>`).join("")}<td class="n tc"></td></tr>`;
  let body=sub("Cash at the start",D.start);
  for(const r of D.rows){body+=row(r.t,r.v);if(r.k==="exc")for(const k of r.kids.filter(x=>x.p))body+=row("   "+k.t,k.p,"kid")}
  body+=sub("Cash at the end",D.end);
  return `<section id="where"><div class="shead"><div><div class="eyebrow">${esc(sc)} · ${esc(gr)}</div><h2>Where the cash goes, ${isT?"today":esc(dty(D.firstW))} to ${esc(dty(D.lastW))}</h2></div><span class="small">Follows the Nexxus sale and 2027 growth switches and every edit</span></div>
  ${ctl}<div class="kpis" style="--k:5">${kp(isT?"Cash today":"Cash at "+dt(D.firstW),D.open,isT?"All entities, start of this week":"All entities, start of that week")}${kp("Nexxus proceeds",nx,"Sale money in (ONC, KGP, BOB)")}${kp("Funding",fu,"Funding tab")}${kp("Exceptionals",ex,"One-offs paid, all entities",ex<0?"neg":"")}${kp("Cash at "+dt(D.lastW),D.close,"Low point "+fk(D.low.v)+" ("+dt(D.low.w)+")",D.close<St.settings.minCash?"neg":"")}</div>
  <div class="callout info">${msg}</div>
  <div class="card"><div class="shead"><h3>Bridge: from ${isT?"cash today":esc(dty(D.firstW))} to ${esc(dty(D.lastW))}</h3><span class="small">Open a bar to see what is inside</span></div>${wfHTML(steps)}</div>
  <div class="card"><div class="shead"><h3>When it happens</h3><span class="small">Same bridge by ${O.g==="m"?"month":O.g==="w"?"week":O.g==="a"?"period":"quarter"}; exceptionals by family</span></div><div class="tw"><table class="sx"><thead>${th}</thead><tbody>${body}</tbody></table></div></div>
  ${how(null,`<p>Sources and uses of cash for the whole group, from this week to the end of 2027. Nexxus proceeds are the One-off items of category "Nexxus proceeds"; funding is the Funding tab; exceptionals are every entity's One-offs block less the Nexxus proceeds. Operating cash of each brand is all its blocks except one-offs, funding and intercompany (its tax included). HTL central is shown as opex and taxes. Intercompany transfers cancel out in the group; what is left after rounding shows as Other.</p>`)}</section>`}

/* ---------- EBITDA to cash 2027, month-end close bridge format, 2026 alongside (Joanna 9 Dec) ----------
   EBITDA 2027 = FY27 budget (TTBG + HTL Lite pack, by brand, USD'000/month). Everything else = this view of the dashboard, weeks in the month they start.
   2026 = the Cash bridge (month-end close, Nov–Dec live from the dashboard). */
const EB27={"TUT":{"rev":[4426.3,2858.6,3485.4,3420.9,3646.7,3307.2,4033.2,3146.1,3688.1,3298.5,5082.8,4040.5],"cogs":[-2259.3,-1453.5,-1764.5,-1732.8,-1819.7,-1676.6,-2021.3,-1579.8,-1891.8,-1643.6,-2551.6,-2040.1],"log":[-665.5,-509.7,-583,-617.8,-643.2,-608.6,-677.5,-580.8,-602.1,-609.2,-778.1,-663.6],"mkt":[-232,-227,-209.4,-239.3,-197.7,-176.8,-242.3,-190.3,-155.9,-232.5,-304.3,-191],"ovh":[-298.2,-278.3,-280,-276.6,-275.4,-275.4,-275.2,-275.2,-275.2,-275.2,-275.2,-275.2]},"ILT":{"rev":[1266.9,1566.8,1657.3,1709.4,1479.3,2341.7,2096.9,1724.9,1473.1,1563.8,2064.6,2363.6],"cogs":[-650.8,-867.2,-881.9,-890.3,-821.3,-1188.5,-1111.5,-925.2,-813.6,-857.2,-1076.5,-1221.2],"log":[-214.9,-226.1,-251.5,-270.2,-211.5,-369.1,-292.6,-244.3,-202.5,-214,-292.8,-337.8],"mkt":[-131.1,-100.1,-145.5,-161.2,-118.2,-215.5,-186.8,-128.5,-124.9,-123.4,-209,-243.6],"ovh":[-158.9,-156.6,-156.2,-158.6,-156.7,-157.2,-158,-157.2,-156.5,-158.6,-156.5,-156.5]},"SMO":{"rev":[1583.2,1439.5,1442,1222.5,1587.6,1609.7,1333.4,1330.5,1565.1,1428.3,1884.9,1266.5],"cogs":[-581.5,-488.5,-501.1,-415.8,-522.9,-561.8,-460.9,-451.9,-565.7,-481.4,-665.7,-429],"log":[-262.7,-307.7,-270.3,-252.2,-311.9,-374.9,-254.5,-267.5,-310.2,-296,-419.5,-250.3],"mkt":[-165,-216.7,-168,-154.6,-260,-179.3,-145.1,-154.1,-216,-164.6,-262.6,-157.8],"ovh":[-201.5,-200.5,-200.5,-199,-198.5,-198.5,-199,-198.5,-198.5,-202,-198.5,-198.5]},"HTL":{"rev":[0,0,0,0,0,0,0,0,0,0,0,0],"cogs":[0,0,0,0,0,0,0,0,0,0,0,0],"log":[0,0,0,0,0,0,0,0,0,0,0,0],"mkt":[0,0,0,0,0,0,0,0,0,0,0,0],"ovh":[-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2]}};
/* FY27 budget by ENTITY (Joanna 10 Dec): Tutti AU sits in Il Tutto (HAP), Il Tutto UK in Tutti (TFD), Tutti Amazon US/EU in Boba/Onco (their cash) */
const EBE27={"TUT":{"rev":[3950.3,2616.5,3168.2,3116.8,3292.6,3073.3,3681.8,2879.7,3328,2997.9,4589.5,3711.4],"cogs":[-2067.9,-1371.3,-1649.1,-1621.7,-1692.7,-1598.9,-1898.3,-1488.8,-1756.1,-1539.4,-2366.6,-1925.1],"log":[-594.9,-458.1,-523.7,-555.1,-575.2,-551,-608.6,-521.5,-538.6,-545.3,-697.3,-598.2],"mkt":[-208.6,-198.4,-193.7,-220.3,-179,-182.1,-227.8,-175.3,-147.5,-207.4,-281,-198.9],"ovh":[-298.2,-278.3,-280,-276.6,-275.4,-275.4,-275.2,-275.2,-275.2,-275.2,-275.2,-275.2]},"ILT":{"rev":[1528.3,1670.3,1805.6,1847.7,1656.7,2415.3,2252.9,1838.8,1654.5,1704.5,2311.6,2496.9],"cogs":[-741,-884.3,-918.3,-923.8,-866.8,-1191.1,-1143.9,-945.4,-864.6,-887.8,-1147.2,-1244.9],"log":[-246.3,-247.7,-276.5,-296.5,-241.7,-390.9,-321.6,-269.4,-230.6,-242,-327.8,-364.1],"mkt":[-133.2,-107.8,-142,-158.2,-118.7,-193.9,-179,-126,-118.9,-127.1,-204.4,-218.2],"ovh":[-158.9,-156.6,-156.2,-158.6,-156.7,-157.2,-158,-157.2,-156.5,-158.6,-156.5,-156.5]},"SMO":{"rev":[1583.2,1439.5,1442,1222.5,1587.6,1609.7,1333.4,1330.5,1565.1,1428.3,1884.9,1266.5],"cogs":[-581.5,-488.5,-501.1,-415.8,-522.9,-561.8,-460.9,-451.9,-565.7,-481.4,-665.7,-429],"log":[-262.7,-307.7,-270.3,-252.2,-311.9,-374.9,-254.5,-267.5,-310.2,-296,-419.5,-250.3],"mkt":[-165,-216.7,-168,-154.6,-260,-179.3,-145.1,-154.1,-216,-164.6,-262.6,-157.8],"ovh":[-201.5,-200.5,-200.5,-199,-198.5,-198.5,-199,-198.5,-198.5,-202,-198.5,-198.5]},"HTL":{"rev":[0,0,0,0,0,0,0,0,0,0,0,0],"cogs":[0,0,0,0,0,0,0,0,0,0,0,0],"log":[0,0,0,0,0,0,0,0,0,0,0,0],"mkt":[0,0,0,0,0,0,0,0,0,0,0,0],"ovh":[-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2,-318.2]}};
const EB_BR={TUT:"Tutti Bambini",ILT:"Il Tutto",SMO:"Snuggle Me",HTL:"HTL central (HTL Lite)"};
const EB_CT=/corporat|income tax|^SMO extra/i;
function ebData(doc,X){
  const W=doc.weeks,P=wcPeriods(W,{g:"m",f:"2027-01-01",t:"2027-12-31"});
  const mi=P.map(p=>+p.k.slice(5,7)-1);
  const per=a=>P.map(p=>p.idx.reduce((s,i)=>s+(+((a||[])[i])||0),0));const Zp=()=>P.map(()=>0);const add=(x,y)=>x.map((v,i)=>v+y[i]);const sub=(x,y)=>x.map((v,i)=>v-y[i]);
  const ed=X.ed||{};const pa=it=>per(W.map(w=>+((it.pay||{})[w])||0));
  const ebE=e=>mi.map(m=>["rev","cogs","log","mkt","ovh"].reduce((a,g)=>a+(EBE27[e][g][m]||0),0));
  const plG=g=>["TUT","ILT","SMO","HTL"].reduce((a,e)=>add(a,mi.map(m=>EBE27[e][g][m]||0)),Zp());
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
  /* Joanna 9 Dec: identical rows to the month-end close Cash bridge, no detail. Onco/KG/Boba have no FY27 budget: their cash sits in EBITDA (as in the 2026 bridge, where EBITDA is the whole group). */
  const rows=[
    {k:"ct",t:"Corporate Tax paid",v:ct},
    {k:"ebitda",t:"EBITDA Generation",v:add(ebitda,c.amz)},
    {k:"earn",t:"Il Tutto Earnout",v:Zp()},
    {k:"nwc",t:"Change in Net Working Capital",v:nwc},
    {k:"fin",t:"Change in HSBC, Flexport, Shopify Balance",v:c.fin},
    {k:"hedge",t:"GS Hedge Liability (due Dec 2026)",v:Zp()},
    {k:"alix",t:"Alix Partners Fees (due Sept or Dec 2026)",v:Zp()},
    {k:"exc",t:"Exceptionals paid",v:sub(c.one,nx)},
    {k:"nx",t:"Nexxus sale proceeds",v:nx},
    {k:"int",t:"Net interest paid",v:c.int},
    {k:"capex",t:"Capex, leases and other non-current",v:Zp()},
    {k:"fx",t:"FX translation on USD reporting",v:Zp()},
    {k:"fund",t:"CH Capital Injection",v:c.fund},
    {k:"ic",t:"Intercompany",v:c.ic,opt:true}];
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
    earn:g(/^Il Tutto Earnout/),hedge:g(/^GS Hedge/),alix:g(/^Alix/),exc:sum(g(/^Exceptionals paid/),g(/^Exceptionals deferred/)),
    int:g(/^Net interest/),capex:g(/^Capex/),fx:g(/^FX translation/),fund:g(/^CH Capital/)},
    kids:{nwc:[wcR(/^STOCK, NET/),(()=>{const a=wcR(/^CUSTOMERS/),b=wcR(/^VAT, RECOVERABLE/);return a&&b?a.map((v,i)=>v===null?null:v+b[i]):null})(),pay&&prep?pay.map((v,i)=>v===null?null:v+prep[i]):null]},
    calc:g(/^Ending Balance \(Calc/),end:g(/^Ending Balance \(Reported/),un:g(/^Unreconciled/)}}
function ebTable(doc,X){
  const D=ebData(doc,X),A=eb26();const T=v=>v.reduce((a,b)=>a+b,0);
  const c26=A?A.cols.map(x=>x.replace("(forecast)","fc").replace("(fc WK49)","fc")):[];
  const lab27=D.P.map(p=>p.lab.slice(0,3)+" 27");
  const add27=(v,kind)=>kind==="start"?v.concat([v[0]]):kind==="end"?v.concat([v[v.length-1]]):v.concat([T(v)]);
  const L=[];const mk=(t,v26,v27,o)=>L.push(Object.assign({t,v26:v26||c26.map(()=>null),v27},o||{}));
  const z=()=>D.P.map(()=>0);
  mk("Starting Cash (excl. restricted cash)",A&&A.start,add27(D.start,"start"),{b:true});
  for(const r of D.rows){const v26=A?(A.rows[r.k]||null):null;if(r.opt&&!r.v.some(x=>Math.abs(x)>=0.5)&&!(v26&&v26.some(x=>Math.abs(+x||0)>=0.5)))continue;
    mk(r.t,v26,add27(r.v),{k:r.k})}
  mk("Ending Balance (Calc)",A&&A.calc,add27(D.calc,"end"),{b:true});
  mk("Ending Balance (Reported, excl. restricted cash)",A&&A.end,add27(D.end,"end"),{b:true,g:true});
  mk("Unreconciled",A&&A.un,add27(D.un),{});
  /* gap FY2027 vs FY2026 */
  for(const r of L){const a=r.v26&&r.v26.length?r.v26[r.v26.length-1]:null,b=r.v27[r.v27.length-1];r.gap=A?b-(+a||0):null}
  return {c26,lab27,L,D}}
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
/* Joanna 11 Dec: stock levels 2026 (NetSuite) and purchase trend, extended to 2027 with this case's cash flow and the FY27 budget.
   2026: Tutti, Il Tutto, Snuggle Me = NetSuite balance sheet inventory (on hand + in transit, GBP at 1.31015; Tutti to Oct, the others to Sep, later months estimated);
   purchases = change in stock + inventory cost of sales (NetSuite P&L). Onco, KG Physio, Boba = NetSuite stock ledger on hand at 31 Oct, months before rebuilt
   with Fox PO payments (+ freight & duty 23/32/32%) less P&L inventory cost of sales.
   2027 (Dec-26 on): purchases = stock paid in this case (supplier payments, excl. HSBC/Flexport financing and import VAT); cost of sales = collections x ratio
   (Tutti 0.487 = FY27 budget COGS / Base collections, Il Tutto 0.465 and Snuggle Me 0.443 = FY27 budget COGS / Base collections, Onco 0.39, KG Physio 0.435, Boba 0.58 = 2026 stock-ledger COGS / bank collections Jan–Oct; Amazon commissions (NetSuite 500501) excluded, payouts are already net of them);
   stock = previous + purchases - cost of sales. Sale cases: Amazon brand stock leaves with Nexxus at completion. */
const STK26={"TUT":{"stock":[5995.0,6463.6,6382.4,5898.5,5947.9,5367.8,4600.6,4527.9,5734.3,7490.1,8453.3],"purch":[2000.0,1391.9,1127.6,859.2,1302.1,657.0,661.3,1134.4,2670.5,2738.7,2181.2],"cogs":[1591.8,923.2,1208.9,1343.1,1252.6,1237.1,1428.5,1207.1,1464.1,982.9,1218.0],"est":[0,0,0,0,0,0,0,0,0,0,1]},"ILT":{"stock":[2979.8,3257.4,3664.9,3630.1,3324.4,2946.3,2728.9,2456.6,2792.3,2399.0,2250.8],"purch":[891.4,964.2,1076.3,757.3,561.6,909.0,576.3,566.3,930.3,691.0,691.0],"cogs":[576.0,686.6,668.8,792.2,867.3,1287.0,793.8,838.6,594.6,1084.3,839.2],"est":[0,0,0,0,0,0,0,0,0,1,1]},"SMO":{"stock":[2715.6,2646.1,2471.2,2228.2,2237.3,1958.6,1930.8,1816.0,2429.6,2570.3,2736.8],"purch":[264.2,228.1,152.3,37.6,370.8,18.5,342.9,184.3,921.1,482.8,482.8],"cogs":[311.1,297.7,327.2,280.5,361.8,297.2,370.7,299.1,307.5,342.1,316.3],"est":[0,0,0,0,0,0,0,0,0,1,1]},"ONC":{"stock":[4295.7,4121.7,4115.6,3963.8,3652.0,3484.6,3323.4,3500.7,3468.5,3524.3,3481.8],"purch":[318.6,264.4,553.5,302.6,234.9,324.7,498.1,822.9,444.0,596.5,511.7],"cogs":[363.1,438.4,559.6,454.3,546.7,492.2,659.3,645.6,476.2,540.7,554.2],"est":[0,0,0,0,0,0,0,0,0,0,1]},"KGP":{"stock":[2093.1,2077.9,2040.4,2004.3,2146.9,2313.6,2146.2,2415.0,2502.2,2533.8,2575.5],"purch":[270.6,299.6,294.4,291.7,571.6,603.2,285.1,600.6,435.6,347.2,373.6],"cogs":[338.2,314.8,331.8,327.8,428.9,436.5,452.6,331.8,348.4,315.5,331.9],"est":[0,0,0,0,0,0,0,0,0,0,1]},"BOB":{"stock":[3359.1,3254.5,3274.7,3359.3,3162.7,3142.8,3160.9,3061.7,2874.3,2816.8,2591.7],"purch":[489.7,240.2,254.8,324.7,100.3,170.3,364.3,110.9,129.4,265.3,58.1],"cogs":[295.9,344.8,234.6,240.1,296.9,190.2,346.3,210.1,316.7,322.8,283.2],"est":[0,0,0,0,0,0,0,0,0,0,1]}};
const STK_K={TUT:0.487,ILT:0.465,SMO:0.443,ONC:0.39,KGP:0.435,BOB:0.58},STK_E=["TUT","ILT","SMO","ONC","KGP","BOB"];
/* Joanna 11 Dec: cover = forward months of cover = stock at month end ÷ average cost of sales of the next 3 months; past the horizon, the same month a year earlier */
function stkCogsAvg(stock,cogs,i){const n=cogs.length;let s=0,sold=false;for(let k=1;k<=3;k++){let j=i+k;while(j>=n)j-=12;if(j>i&&stock[j]<=0.5)sold=true;s+=+cogs[j]||0}
  if(sold){s=0;for(let k=0;k<3;k++)s+=+cogs[Math.max(0,i-k)]||0}return s/3}/* entity sold to Nexxus inside the next 3 months: last 3 months instead */
function stkCov(stock,cogs,i,avg){const a=avg!==undefined?avg:stkCogsAvg(stock,cogs,i);return a>0.5&&stock[i]>0.5?stock[i]/a:null}
function stkData(doc,X){const W=doc.weeks,ed=X.ed||{},FIN=/hsbc|fxpc|shopify capital|loan bond|draw-?down|id facility/i,IVAT=/import vat|import gst/i;
  const L26=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov"].map(m=>m+"-26"),M27=["2026-12"].concat([1,2,3,4,5,6,7,8,9,10,11,12].map(m=>"2027-"+String(m).padStart(2,"0")));
  const L27=M27.map(m=>["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m.slice(5)-1]+"-"+m.slice(2,4));
  const nos=St.scen==="nosale"||nxOffNow(),comp=nos?null:(St.up?"2027-01":"2027-02");const out={labels:L26.concat(L27),n26:L26.length,ent:{}};
  for(const e of STK_E){const A=STK26[e];if(!A)continue;const d=ed[e]||{},cc=d.cats||{},Lp=(d.lines||{}).pos||[];const col=M27.map(()=>0),pur=M27.map(()=>0);
    W.forEach((w,i)=>{const k=M27.indexOf(w.slice(0,7));if(k<0)return;col[k]+=+((cc.cobros||[])[i])||0;for(const l of Lp){if(FIN.test(l.label)||IVAT.test(l.label))continue;pur[k]-=+((l.v||[])[i])||0}});
    let st=A.stock[A.stock.length-1];const stk=[],cg=[];M27.forEach((m,k)=>{const c=STK_K[e]*col[k];cg.push(c);st=Math.max(0,st+pur[k]-c);if(comp&&["ONC","KGP","BOB"].includes(e)&&m>=comp)st=0;stk.push(st)});
    out.ent[e]={stock:A.stock.concat(stk),purch:A.purch.concat(pur),cogs:A.cogs.concat(cg),est:A.est.concat(M27.map(()=>2))}}
  const g={stock:[],purch:[],cogs:[],est:[]};out.labels.forEach((_,i)=>{let a=0,b=0,c=0,x=0;for(const e in out.ent){const z=out.ent[e];a+=z.stock[i];b+=z.purch[i];c+=z.cogs[i];x=Math.max(x,z.est[i])}g.stock.push(a);g.purch.push(b);g.cogs.push(c);g.est.push(x)});out.grp=g;return out}
function stockChart(o,W){const n=o.labels.length,H=o.H||220,pl=52,pr=14,pt=16,pb=28;const ax=axis([...o.stock,...o.purch],H,pt,pb),y=ax.y,bw=(W-pl-pr)/n,x=i=>pl+i*bw+bw/2;let s=grid(ax,W,pl,pr);
  const x0=pl+o.n26*bw;s=`<rect x="${x0}" y="${pt-8}" width="${W-pr-x0}" height="${H-pb-pt+8}" fill="var(--sunk)" opacity=".6"/><text x="${x0+6}" y="${pt+2}" font-size="10.5" fill="var(--muted)" font-style="italic">${esc(o.case)} →</text>`+s;
  for(let i=0;i<n;i++){const v=o.stock[i],f=o.est[i]===2,e1=o.est[i]===1;s+=`<rect x="${pl+i*bw+bw*.16}" width="${bw*.68}" y="${y(v)}" height="${Math.max(0,y(0)-y(v))}" rx="2" fill="${o.col}" opacity="${f?.45:e1?.65:.9}"><title>${esc(o.labels[i])}: stock ${esc(fk(v))}${f||e1?" (estimate)":""} · purchases ${esc(fk(o.purch[i]))} · cost of sales ${esc(fk(o.cogs[i]))}${(()=>{const c=stkCov(o.stock,o.cogs,i);return c===null?"":" · cover "+c.toFixed(1)+" months (next 3 months' cost of sales)"})()}</title></rect>`;const hb=y(0)-y(v),lb=Math.round(v).toLocaleString("en-US");if(v>0.5)s+=hb>34?`<text transform="translate(${x(i)+3},${y(v)+4}) rotate(-90)" text-anchor="end" font-size="9" fill="${f||e1?"var(--ink)":"var(--surface)"}" font-weight="600" style="font-variant-numeric:tabular-nums">${lb}</text>`:`<text transform="translate(${x(i)+3},${y(v)-3}) rotate(-90)" font-size="9" fill="var(--muted)" style="font-variant-numeric:tabular-nums">${lb}</text>`}
  const pts=o.purch.map((v,i)=>`${x(i)},${y(v)}`);s+=`<polyline fill="none" stroke="var(--ink)" stroke-width="1.6" points="${pts.slice(0,o.n26).join(" ")}"/><polyline fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="5 4" points="${pts.slice(o.n26-1).join(" ")}"/>`;
  o.purch.forEach((v,i)=>{s+=`<circle cx="${x(i)}" cy="${y(v)}" r="2.6" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.3"><title>${esc(o.labels[i])}: purchases ${esc(fk(v))}</title></circle><text x="${x(i)}" y="${y(v)-6}" text-anchor="middle" font-size="8.5" fill="var(--ink)" stroke="var(--surface)" stroke-width="2.5" paint-order="stroke" style="font-variant-numeric:tabular-nums">${Math.round(v).toLocaleString("en-US")}</text>`});
  s+=xlabels(o.labels,W,x,H);return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(o.aria||"Stock and purchases by month")}">${s}</svg>`}
function stkSection(doc,X){const D=stkData(doc,X),cs=scName(),T=(a,i,j)=>a.slice(i,j).reduce((p,q)=>p+q,0),n=D.n26;
  const sets=[["grp","Group (6 trading entities)","var(--e-GRP)",D.grp]].concat(STK_E.filter(e=>D.ent[e]).map(e=>[e,ENT[e]||e,"var(--e-"+e+")",D.ent[e]]));
  for(const [k,t,c,z] of sets)Charts["stk_"+k]=W=>stockChart({labels:D.labels,n26:n,stock:z.stock,purch:z.purch,cogs:z.cogs,est:z.est,col:c,case:cs,aria:t+": stock (bars) and purchases (line) by month",H:k==="grp"?260:220},W);
  const ents=STK_E.filter(e=>D.ent[e]).map(e=>D.ent[e]);const cov=(z,i)=>{const c=z===D.grp?stkCov(z.stock,z.cogs,i,ents.reduce((a,q)=>a+(q.stock[i]>0.5?stkCogsAvg(q.stock,q.cogs,i):0),0)):stkCov(z.stock,z.cogs,i);return c===null?"–":c.toFixed(1)};
  const rows=sets.map(([k,t,c,z])=>`<tr><td class="lab"><span class="dot" style="background:${c}"></span>${esc(t)}</td><td class="n">${esc(fk(z.stock[n-1]))}</td><td class="n">${esc(fk(z.stock[z.stock.length-1]))}</td><td class="n">${esc(fk(T(z.purch,0,n)/n*12))}</td><td class="n">${esc(fk(T(z.purch,n+1,n+13)))}</td><td class="n">${esc(fk(T(z.cogs,0,n)/n*12))}</td><td class="n">${esc(fk(T(z.cogs,n+1,n+13)))}</td><td class="n">${cov(z,n-1)}</td><td class="n">${cov(z,z.stock.length-1)}</td></tr>`).join("");
  const charts=sets.map(([k,t])=>`<div class="card" style="grid-column:1/-1"><h3>${esc(t)}</h3><div data-chart="stk_${k}"></div></div>`).join("");
  return `<div class="shead" style="margin-top:18px"><div><h2>Stock and purchases · 2026 actual, 2027 ${esc(cs)}</h2></div><div class="seg hz" role="group" aria-label="Case">${[["sale","base","Base"],["upside","up","Upside"],["harvest","down","Downside"]].map(([s,k,l])=>`<button type="button" data-stkcase="${s}" class="${caseKey()===k?"on":""}">${l}</button>`).join("")}</div><span class="small">Bars = stock at month end (pale = estimate / forecast) · line = purchases in the month · USD'000 · numbers on the bars = stock, on the line = purchases · hover a bar for cost of sales and months of cover (stock ÷ next 3 months' cost of sales)</span></div>
  <div class="card"><div class="tw"><table class="sx"><thead><tr><th class="lab">USD'000</th><th class="n">Stock Nov-26</th><th class="n">Stock Dec-27</th><th class="n">Purchases 2026 (annualised)</th><th class="n">Purchases 2027</th><th class="n">Cost of sales 2026 (annualised)</th><th class="n">Cost of sales 2027</th><th class="n">Cover Nov-26 (months)</th><th class="n">Cover Dec-27 (months)</th></tr></thead><tbody>${rows}</tbody></table></div></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:12px">${charts}</div>
  <div class="small" style="margin-top:6px">2026: Tutti, Il Tutto and Snuggle Me = NetSuite balance sheet inventory (on hand + in transit; Tutti to Oct, the others to Sep, later months estimated); purchases = change in stock + inventory cost of sales. Onco, KG Physio and Boba = NetSuite stock ledger at 31 Oct (on hand), earlier months rebuilt from Fox PO payments plus freight &amp; duty less cost of sales. 2027: purchases = supplier payments in this case (excl. HSBC loan bond and Flexport financing, import VAT); cost of sales = collections × the FY27 budget ratio (Onco, KG Physio, Boba at their 2026 ratio)${St.scen==="nosale"||nxOffNow()?"":"; Amazon brand stock leaves with Nexxus at completion"}.</div>`}
function vEbitda(doc,X){
  const R=ebTable(doc,X),sc=scName();const D=R.D,T=v=>v.reduce((a,b)=>a+b,0);
  const n26=R.c26.length;
  const th=`<tr><th class="lab">USD'000</th>${R.c26.map((c,i)=>`<th class="n${i===n26-1?" tc":""}">${esc(c)}</th>`).join("")}${R.lab27.map(c=>`<th class="n">${esc(c)}</th>`).join("")}<th class="n tc">FY2027</th><th class="n tc">Gap FY27 vs FY26</th></tr>`;
  const cell=(x,cls)=>x===null||x===undefined||x===""?`<td class="n ${cls||""}"></td>`:`<td class="n ${cls||""} ${x<-0.5?"neg":""}">${Math.abs(x)<0.5?"–":esc(fk(x))}</td>`;
  const body=R.L.map(r=>`<tr class="${r.g?"grand":r.b?"sub":""}${r.kid?" kid":""}"><td class="lab">${esc(r.t)}</td>${r.v26.map((x,i)=>cell(x,i===n26-1?"tc":"")).join("")}${r.v27.map((x,i)=>cell(x,i===r.v27.length-1?"tc":"")).join("")}${cell(r.gap,"tc")}</tr>`).join("");
  const g=k=>{const r=D.rows.find(x=>x.k===k);return r?T(r.v):0};const eb=g("ebitda"),nwc=g("nwc");
  const A=eb26();const fy=(k)=>A&&A.rows[k]?A.rows[k][A.cols.length-1]:null;
  const kp=(l,x,d,cls)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${cls||""}">${esc(fk(x))}</span><span class="d">${d}</span></div>`;
  return `<section id="ebitda"><div class="shead"><div><div class="eyebrow">${esc(sc)}</div><h2>EBITDA to cash · 2026 and 2027 by month</h2></div><span class="small">Same rows as the month-end close Cash bridge · gap FY2027 vs FY2026 · follows the scenario switch and every edit</span></div>
  <div class="kpis" style="--k:4">${kp("EBITDA 2027",eb,fy("ebitda")!==null?"FY2026 "+fk(fy("ebitda")):"FY27 budget")}${kp("Change in NWC 2027",nwc,fy("nwc")!==null?"FY2026 "+fk(fy("nwc")):"",nwc<0?"neg":"")}${kp("Cash generated 2027",D.end[D.end.length-1]-D.start[0],"Start Jan "+fk(D.start[0]))}${kp("Cash at end 2027",D.end[D.end.length-1],"Dashboard group balance",D.end[D.end.length-1]<St.settings.minCash?"neg":"")}</div>
  <div class="card"><div class="tw"><table class="sx"><thead>${th}</thead><tbody>${body}</tbody></table></div></div>
  ${(()=>{const E=ebEnt(doc,X);const h=`<tr><th class="lab">FY2027 · USD'000</th>${E.cols.map((c,i)=>`<th class="n${i===E.cols.length-1?" tc":""}">${esc(c)}</th>`).join("")}</tr>`;
    const b=E.rows.map(r=>`<tr class="${r.g?"grand":r.b?"sub":""}${r.kid?" kid":""}"><td class="lab">${esc(r.kid?"   "+r.t:r.t)}</td>${r.v.map((x,i)=>cell(x,i===r.v.length-1?"tc":"")).join("")}</tr>`).join("");
    return `<div class="shead" style="margin-top:18px"><div><h2>EBITDA to cash 2027 by entity</h2></div><span class="small">By legal entity: FY27 budget EBITDA (Tutti AU in Il Tutto, Il Tutto UK in Tutti, Tutti Amazon EU/US in Onco/Boba; HTL Lite; Onco/KG Physio/Boba = your top-20 SKUs file) → sales and costs vs budget → EBITDA of this case → working capital, tax, exceptionals, financing, intercompany → ending cash</span></div><div class="card"><div class="tw"><table class="sx"><thead>${h}</thead><tbody>${b}</tbody></table></div></div>`})()}
  ${stkSection(doc,X)}
  ${how(null,`<p>Same rows as the month-end close Cash bridge. 2026 columns are that bridge (Jan–Oct closed, Nov–Dec from the dashboard). 2027: EBITDA is the FY27 budget by entity (TUT, ILT, SMO, HTL; Tutti AU in ILT, Il Tutto UK in TUT) plus the cash of Onco, KG Physio and Boba, which have no FY27 budget; the other rows are this view of the dashboard by month, so Change in Net Working Capital is cash from operations less EBITDA. Last column = FY2027 less FY2026.</p>`)}</section>`}

/* ---------- key points (board) ---------- */
function insights(doc,fc,pf){
  const n=horizonEnd(doc),out=[],W=doc.weeks,mc=St.settings.minCash;
  let mi=0;for(let i=1;i<n;i++)if(fc.eop[i]<fc.eop[mi])mi=i;
  const low=fc.eop.slice(0,n).filter(v=>v<mc).length;
  out.push({k:fc.eop[mi]<0?"neg":fc.eop[mi]<mc?"warn":"pos",t:`<b>Group low point: ${esc(fk(fc.eop[mi]))}</b> in the week of ${esc(dty(W[mi]))}. `+(low?`${low} of ${n} weeks below the ${esc(fk(mc))} minimum.`:`The whole horizon stays above the ${esc(fk(mc))} minimum.`)});
  for(const e of ENT_ORDER){const en=fc.entities&&fc.entities[e];if(!en)continue;const a=en.eop.slice(0,n);const fi=a.findIndex(v=>v<0);if(fi<0)continue;let m=fi;for(let i=fi;i<n;i++)if(a[i]<a[m])m=i;
    out.push({k:"neg",t:`<b>${esc(ENT[e])} goes negative</b> from the week of ${esc(dty(W[fi]))}, low point ${esc(fk(a[m]))} on ${esc(dty(W[m]))}.`})}
  let wi=0;for(let i=1;i<n;i++)if(fc.net[i]<fc.net[wi])wi=i;
  const dr=[];for(const s of fc.sections)for(const l of s.lines)dr.push([l.label,+l.v[wi]||0]);dr.sort((a,b)=>a[1]-b[1]);
  out.push({k:"info",t:`<b>Biggest outflow week: ${esc(dty(W[wi]))}</b>, net flow ${esc(fk(fc.net[wi]))}. Main items: ${dr.slice(0,3).filter(d=>d[1]<0).map(d=>`${esc(d[0])} ${esc(fk(d[1]))}`).join(", ")}.`});
  if(pf){const d=fc.eop[n-1]-pf.fc.eop[n-1];
    const ds=fc.sections.map(s=>{const ps=pf.fc.sections.find(x=>x.id===s.id);return [s.label,sum(s.total,n)-(ps?sum(ps.total,n):0)]}).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
    out.push({k:d>=0?"pos":"neg",t:`<b>Cash at ${n} weeks ${d>=0?"improves":"worsens"} by ${esc(fs(d))}</b> vs the previous forecast, mainly ${ds.slice(0,2).map(x=>`${esc(lc(x[0]))} (${esc(fs(x[1]))})`).join(" and ")}.`})}
  const tx=itemsOf(doc,"tax").map(t=>({t,w:Object.keys(t.pay||{}).filter(k=>{const i=doc.weeks.indexOf(k);return i>=0&&i<n&&Math.abs(t.pay[k])>=0.5})})).filter(x=>x.w.length&&x.t.paid===false);
  if(tx.length)out.push({k:"warn",t:`<b>${tx.length} unconfirmed tax payment${tx.length>1?"s":""}</b> in the horizon: ${tx.slice(0,3).map(x=>esc(x.t.label)).join(", ")}.`});
  return out;
}

/* ---------- reconciliation ---------- */
function openingRecon(doc){
  const p=prevOf(doc);
  if(p&&p.forecast&&p.forecast.entities&&doc.openingBank){const pf=C(p).fc;
    return {source:`Closing cash forecast in ${p.label} for the week of ${dty(p.weekStart)} vs the actual bank balance.`,rows:ENT_ORDER.filter(e=>pf.entities[e]&&doc.openingBank[e]!==undefined).map(e=>({e,prev:+pf.entities[e].eop[0]||0,real:+doc.openingBank[e]||0}))}}
  if(doc.openingRecon)return {source:"Closing cash in the previous forecast vs the actual bank balance at the start of "+doc.label+" (OLD vs CLOSING block in the Excel).",rows:doc.openingRecon.rows};
  return null;
}
function lineRecon(doc){
  const p=prevOf(doc);if(!p||!p.actuals||!p.actuals.lines)return null;const pf=C(p).fc;
  const rows=pf.sections.map(s=>{const ls=s.lines.map(l=>({id:s.id+"/"+l.id,label:l.label,prev:+l.v[0]||0,real:+(p.actuals.lines[l.id]??0)}));return {sec:s.label,id:s.id,lines:ls,prev:ls.reduce((a,b)=>a+b.prev,0),real:ls.reduce((a,b)=>a+b.real,0)}});
  return {week:p,rows};
}
function bridge(fc,pf,n){
  const steps=[];const pe=pf.fc.eop[n-1],ne=fc.eop[n-1];
  steps.push({t:"Previous forecast",v:pe,tot:true});
  steps.push({t:"Opening cash: actual vs forecast",v:(fc.bop[0]||0)-(pf.fc.bop[0]||0)});
  for(const s of fc.sections){const ps=pf.fc.sections.find(x=>x.id===s.id);steps.push({t:s.label,v:sum(s.total,n)-(ps?sum(ps.total,n):0)})}
  const acc=steps.slice(1).reduce((a,b)=>a+b.v,pe);if(Math.abs(ne-acc)>0.5)steps.push({t:"Other and rounding",v:ne-acc});
  steps.push({t:"New forecast",v:ne,tot:true});
  return steps.filter(s=>s.tot||Math.abs(s.v)>=0.5);
}

/* ---------- notes and saving ---------- */
function note(doc,key){const n=St.notes[doc.id];return (n&&n[key])||""}
const chain={};
function ro(){return St.canWrite===false||!St.db}
function editable(doc){return !ro()&&St.weeks.length&&doc.id===St.weeks[0].id}
function q(key,fn){chain[key]=(chain[key]||Promise.resolve()).then(fn)}
function saveNote(doc,key,val){
  if(ro())return;const cur=Object.assign({},St.notes[doc.id]||{});if((cur[key]||"")===val)return;cur[key]=val;St.notes[doc.id]=cur;
  const ref=St.db.collection("notes").doc(doc.id);const body=Object.assign({},cur,{updatedAt:Date.now()});
  q("n"+doc.id,async()=>{status("busy","Saving…");try{await ref.set(body);status("ok","Saved")}catch(e){status("err",e&&e.code==="invalid_argument"?"Read only: could not save":"Could not save the note")}});
}
function cm(doc,key,ph){return `<input class="cm" data-note="${esc(key)}" value="${esc(note(doc,key))}" placeholder="${ro()?"":esc(ph||"Add the explanation")}"${ro()?" readonly":""} aria-label="Explanation">`}
async function saveItem(it){if(ro())throw new Error("ro");const body=JSON.parse(JSON.stringify(it));delete body._new;body.updatedAt=Date.now();
  const i=St.items.findIndex(x=>x.id===it.id),was=i>=0&&!!St.items[i].inc;if(i>=0)St.items[i]=body;else St.items.push(body);render();
  status("busy","Saving…");try{await St.db.collection("items").doc(it.id).set(body);status("ok",it.kind==="upl"&&!it.inc&&!was?"Saved":"Saved · cashflow recalculated")}catch(e){status("err","Could not save");throw e}}
async function delItem(id){if(ro())return;if(St.trEdit===id)St.trEdit=null;const o0=St.items.find(x=>x.id===id)||{},k0=o0.kind;if(k0==="adj")St.adjLast=JSON.parse(JSON.stringify(o0));St.items=St.items.filter(x=>x.id!==id);render();status("busy","Saving…");try{await St.db.collection("items").doc(id).delete();status("ok",k0==="upl"?"Deleted":"Deleted · cashflow recalculated")}catch(e){status("err","Could not delete")}}
function newId(k){return k+"-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

/* ---------- scope: group or one entity ---------- */
function scopeData(doc,X,pf){
  const fc=X.fc,e=St.scope;
  const itemLines=its=>its.filter(i=>i.kind==="exc"||i.kind==="tax").map(it=>({label:it.label,sec:it.kind==="tax"?"Tax":"One-offs",e:it.e,id:it.id,v:doc.weeks.map(w=>+((it.pay||{})[w])||0)}));
  /* where a click on the line goes: the adjust box for a forecast line, or the tab that holds its detail */
  const goOf=k=>k==="fund"?"funding":k==="ic"?"transfers":null,adjOf=(k,lid)=>k==="fund"||k==="ic"||lid==="__ext"?null:k+"/"+lid;
  if(e==="GRP"||!fc.entities||!fc.entities[e]){
    const lines=[];fc.sections.forEach(s=>{if(s.id==="one"||s.id==="tax")return;s.lines.forEach(l=>lines.push({label:l.label,sec:s.label,v:l.v,e:l.by&&l.by.length===1?l.by[0].e:null,adj:adjOf(s.id,l.id),go:goOf(s.id)}))});
    lines.push(...itemLines(itemsOf(doc)));
    const flows=[];fc.sections.forEach(s=>s.lines.forEach(l=>flows.push(l.v)));
    return {grp:true,name:"Group",bop:fc.bop,eop:fc.eop,net:fc.net,min:St.settings.minCash,minLabel:"Minimum cash",
      cats:fc.sections.map(s=>({id:s.id,label:s.label,v:s.total})),lines,flows,prev:pf?pf.fc.eop:null};
  }
  const en=fc.entities[e],ed=X.ed&&X.ed[e];
  const net=en.eop.map((v,i)=>v-en.bop[i]);
  const cats=ed?CATS.filter(([k])=>ed.cats[k]).map(([k,l])=>({id:k,label:l,v:ed.cats[k]})):[];
  const lines=[];if(ed)for(const [k,l] of CATS){if(k==="tax"||k==="one")continue;const gs=fc.sections.find(x=>x.id===k);for(const ln of (ed.lines&&ed.lines[k])||[])lines.push({label:k==="ic"?"Intercompany · "+ln.label:ln.label,sec:l,v:ln.v,e,ent:1,adj:gs&&gs.lines.length?adjOf(k,(gs.lines.find(x=>x.label===ln.label)||gs.lines[0]).id):null,go:goOf(k)})}
  lines.push(...itemLines(itemsOf(doc).filter(i=>i.e===e)));
  const pe=pf&&pf.fc.entities&&pf.fc.entities[e]?pf.fc.entities[e].eop:null;
  return {grp:false,e,name:ENT[e],bop:en.bop,eop:en.eop,net,min:entMin(e),minLabel:"Entity minimum",cats,lines,flows:cats.map(c=>c.v),prev:pe,ccy:ed&&ed.ccy};
}
function inOut(S,n){const inn=Z(n),out=Z(n);for(const v of S.flows)for(let i=0;i<n;i++){const x=+v[i]||0;if(x>0)inn[i]+=x;else out[i]+=x}return {inn,out}}
function flowChart(o,W){
  const n=o.labels.length,H=o.H||230,pl=52,pr=14,pt=14,pb=28;
  const ax=axis([...o.inn,...o.out,...o.net],H,pt,pb),y=ax.y,bw=(W-pl-pr)/n,x=i=>pl+i*bw+bw/2;let s=extBand(n,pl,bw,W,pr,pt-6,H-pb)+grid(ax,W,pl,pr);
  for(let i=0;i<n;i++){const y0=y(0);
    s+=`<rect x="${pl+i*bw+bw*.2}" width="${bw*.6}" y="${y(o.inn[i])}" height="${Math.max(0,y0-y(o.inn[i]))}" rx="2" fill="var(--pos)" opacity=".75"><title>${esc(o.labels[i])}: inflows ${esc(fk(o.inn[i]))}</title></rect>`;
    s+=`<rect x="${pl+i*bw+bw*.2}" width="${bw*.6}" y="${y0}" height="${Math.max(0,y(o.out[i])-y0)}" rx="2" fill="var(--neg)" opacity=".75"><title>${esc(o.labels[i])}: outflows ${esc(fk(o.out[i]))}</title></rect>`}
  s+=`<polyline fill="none" stroke="var(--ink)" stroke-width="1.5" points="${o.net.map((v,i)=>`${x(i)},${y(v)}`).join(" ")}"/>`;
  o.net.forEach((v,i)=>{s+=`<circle cx="${x(i)}" cy="${y(v)}" r="3.2" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.5"><title>${esc(o.labels[i])}: net ${esc(fk(v))}</title></circle>`});
  s+=xlabels(o.labels,W,x,H);
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Inflows and outflows by week">${s}</svg>`;
}
/* cash vs minimum, negative weeks shaded, low point marked */
function cashChart2(o,W){
  const n=o.eop.length,H=o.H||260,pl=52,pr=14,pt=22,pb=28;
  const ax=axis([...o.eop,...(o.prev||[]).filter(x=>!isNaN(x)),...(o.alts||[]).flatMap(a=>a.v.slice(0,n)),o.min||0],H,pt,pb);const y=ax.y;
  const bw=(W-pl-pr)/n,x=i=>pl+i*bw+bw/2;let s="";
  o.eop.forEach((v,i)=>{if(v<0)s+=`<rect x="${pl+i*bw}" width="${bw}" y="${pt-8}" height="${H-pt-pb+8}" fill="var(--neg-soft)"/>`;else if(v<o.min)s+=`<rect x="${pl+i*bw}" width="${bw}" y="${pt-8}" height="${H-pt-pb+8}" fill="var(--warn-soft)" opacity=".7"/>`});
  s=extBand(n,pl,bw,W,pr,pt-8,H-pb)+s;s+=grid(ax,W,pl,pr);
  if(o.min>ax.bot&&o.min<ax.top)s+=`<line x1="${pl}" x2="${W-pr}" y1="${y(o.min)}" y2="${y(o.min)}" stroke="var(--warn)" stroke-width="1.2" stroke-dasharray="5 4"/>${(()=>{const ym=y(o.min);const C2=[[pl+4,"start",ym-5],[W-pr-4,"end",ym-5],[pl+4,"start",ym+13],[W-pr-4,"end",ym+13]];let best=C2[0],bs=-1;
    for(const c of C2){let d=1e9;o.eop.forEach((v,i)=>{const px=x(i);if(c[1]==="start"?px<c[0]+130:px>c[0]-130){const py=y(v);d=Math.min(d,Math.abs(py-c[2]),Math.abs(py+12-c[2]),Math.abs(py-14-c[2]))}});if(d>bs){bs=d;best=c}}
    return `<text x="${best[0]}" y="${best[2]}" text-anchor="${best[1]}" font-size="10.5" fill="var(--warn)" paint-order="stroke" stroke="var(--surface)" stroke-width="3">${esc(o.minLabel)} ${esc(fk(o.min))}</text>`})()}`;
  if(o.prev){const pts=o.prev.slice(0,n).map((v,i)=>isNaN(v)?null:`${x(i)},${y(v)}`).filter(Boolean);s+=`<polyline fill="none" stroke="var(--prev)" stroke-width="2" stroke-dasharray="5 4" points="${pts.join(" ")}"/>`}
  for(const a of (o.alts||[])){s+=`<polyline fill="none" stroke="${a.col}" stroke-width="1.8" stroke-dasharray="6 3" stroke-linejoin="round" opacity=".9" points="${a.v.slice(0,n).map((v,i)=>`${x(i)},${y(v)}`).join(" ")}"><title>${esc(a.lab)}</title></polyline>`;let am=0;a.v.slice(0,n).forEach((v,i)=>{if(v<a.v[am])am=i});a.v.slice(0,n).forEach((v,i)=>{s+=`<circle cx="${x(i)}" cy="${y(v)}" r="2.2" fill="${a.col}" opacity=".85"><title>${esc(a.lab)} · ${esc(o.labels[i])}: cash ${esc(fk(v))}</title></circle>`});if(am!==n-1)s+=`<text x="${x(am)}" y="${y(a.v[am])+13}" text-anchor="middle" font-size="9.5" fill="${a.col}" paint-order="stroke" stroke="var(--surface)" stroke-width="3">Low ${esc(fk(a.v[am]))}</text>`}
  if((o.alts||[]).length){/* end labels of the other cases, stacked so they never overlap each other or the main line */
    const L2=o.alts.map(a=>({t:a.lab+" "+fk(a.v[n-1]),c:a.col,y:y(a.v[n-1])})).sort((p,q)=>p.y-q.y);const ym=y(o.eop[n-1]);
    let prev=-1e9;for(const l of L2){l.y=Math.max(l.y,prev+12);if(Math.abs(l.y-ym)<12)l.y=ym+(l.y>=ym?14:-14);prev=l.y}
    for(const l of L2)s+=`<text x="${W-pr-48}" y="${l.y+3}" text-anchor="end" font-size="10" fill="${l.c}" paint-order="stroke" stroke="var(--surface)" stroke-width="3">${esc(l.t)}</text>`}
  const MC=o.mc||"var(--accent)";s+=`<polyline fill="none" stroke="${MC}" stroke-width="2.6" stroke-linejoin="round" points="${o.eop.map((v,i)=>`${x(i)},${y(v)}`).join(" ")}"/>`;
  o.eop.forEach((v,i)=>{s+=`<circle cx="${x(i)}" cy="${y(v)}" r="3.4" fill="${v<0?"var(--neg)":v<o.min?"var(--warn)":MC}" stroke="var(--surface)" stroke-width="1.5"><title>${esc(o.labels[i])}: cash ${esc(fk(v))}</title></circle>`});
  s+=ptLabels(o.eop,x,y,bw,W,pl,pr,{min:o.min},H,pb);
  s+=xlabels(o.labels,W,x,H);
  return `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="Closing cash by week vs the minimum">${s}</svg>`;
}
function bigMoves(doc,S,weeks,sign,k){const out=[];for(const l of S.lines)for(let i=0;i<weeks;i++){const v=+l.v[i]||0;if(sign<0?v<=-25:v>=25)out.push({w:doc.weeks[i],i,label:l.label,sec:l.sec,e:l.e,v,id:l.id,adj:l.adj,go:l.go,ent:l.ent})}
  out.sort((a,b)=>sign<0?a.v-b.v:b.v-a.v);return out.slice(0,k)}
function movesHTML(rows,grp,doc){if(!rows.length)return `<p class="small" style="margin:0">Nothing material in these weeks.</p>`;const mx=Math.max(...rows.map(r=>Math.abs(r.v)),1);
  const ed=!!doc&&editable(doc);const at=r=>r.id&&ed?` data-item="${esc(r.id)}"`:r.adj&&ed?` data-adj="${esc(r.adj)}" data-i="${r.i}"${r.e?` data-e="${esc(r.e)}"`:""}${r.ent?` data-cur="${r.v}" data-lab="${esc(r.label+" · "+(ENT[r.e]||r.e))}"`:""}`:r.go?` data-go="${r.go}|${r.i}${r.e?"|"+esc(r.e):""}"`:"";
  return `<div class="mv">${rows.map(r=>{const a=at(r);return `<div class="mvr${a?" go":""}"${a?` role="button" tabindex="0" title="${r.id?"Edit this item":r.adj?"Adjust this week":"Open the detail"}"`+a:""}><span class="chip">${esc(dt(r.w))}</span><span class="mvl"><b>${esc(r.label)}</b><span class="meta">${esc(r.sec)}${grp&&r.e?" · "+esc(ENT[r.e]||r.e):""}</span></span><span class="trk"><span class="b" style="width:${Math.abs(r.v)/mx*100}%;background:${r.v<0?"var(--neg)":"var(--pos)"}"></span></span><span class="n ${dcls(r.v)}">${esc(fk(r.v))}</span></div>`}).join("")}</div>`}
function insightsS(doc,S,n,X){
  const out=[],W=doc.weeks,mc=S.min;let mi=0;for(let i=1;i<n;i++)if(S.eop[i]<S.eop[mi])mi=i;
  const neg=S.eop.slice(0,n).map((v,i)=>v<0?i:-1).filter(i=>i>=0),low=S.eop.slice(0,n).filter(v=>v<mc).length;
  if(neg.length)out.push({k:"neg",t:`<b>${esc(S.name)} is negative in ${neg.length} of ${n} weeks</b>, from the week of ${esc(dty(W[neg[0]]))}. Low point ${esc(fk(S.eop[mi]))} on ${esc(dty(W[mi]))}: at least ${esc(fk(mc-S.eop[mi]))} must be covered to stay above the ${esc(lc(S.minLabel))}.`});
  else out.push({k:low?"warn":"pos",t:`<b>Low point: ${esc(fk(S.eop[mi]))}</b> in the week of ${esc(dty(W[mi]))}. `+(low?`${low} weeks below the ${esc(lc(S.minLabel))} of ${esc(fk(mc))}.`:`Always above the ${esc(lc(S.minLabel))} of ${esc(fk(mc))}.`)});
  if(S.grp&&X.fc.entities){for(const e of ENT_ORDER){const a=X.fc.entities[e]&&X.fc.entities[e].eop.slice(0,n);if(!a)continue;const fi=a.findIndex(v=>v<0);if(fi<0)continue;let m=fi;for(let i=fi;i<n;i++)if(a[i]<a[m])m=i;
    out.push({k:"neg",t:`<b>${esc(ENT[e])} goes negative</b> from ${esc(dty(W[fi]))}, low point ${esc(fk(a[m]))} on ${esc(dty(W[m]))}.`})}}
  let wi=0;for(let i=1;i<n;i++)if(S.net[i]<S.net[wi])wi=i;
  const dr=S.lines.map(l=>[l.label,+l.v[wi]||0]).filter(d=>d[1]<0).sort((a,b)=>a[1]-b[1]).slice(0,3);
  out.push({k:"info",t:`<b>Biggest outflow week: ${esc(dty(W[wi]))}</b>, net ${esc(fk(S.net[wi]))}${dr.length?`. Main items: ${dr.map(d=>`${esc(d[0])} ${esc(fk(d[1]))}`).join(", ")}`:""}.`});
  if(S.prev){const d=S.eop[n-1]-S.prev[n-1];if(!isNaN(d))out.push({k:d>=0?"pos":"neg",t:`<b>Cash at ${n} weeks ${d>=0?"improves":"worsens"} by ${esc(fs(d))}</b> vs the previous forecast.`})}
  return out;
}

/* ---------- views ---------- */
function vSummary(doc,X,pf,n){
  const S=scopeData(doc,X,pf),S0=S;const latest=St.weeks[0].id===doc.id;const L=doc.weeks.slice(0,n).map(dt);
  const eop=S.eop.slice(0,n);let mi=0;for(let i=1;i<n;i++)if(eop[i]<eop[mi])mi=i;const negW=eop.filter(v=>v<0).length;
  const {inn,out}=inOut(S,n);const dEnd=S.prev?eop[n-1]-S.prev[n-1]:NaN;
  const avgOut=-sum(out,n)/n,cover=avgOut>0.5?S.bop[0]/avgOut:NaN;
  const ALTS=S.grp?otherCases().map(c=>({c,lab:CASES[c].lab,col:(EXT[c]||EXT.base)[0],v:altGroupEop(doc.id,n,c)})).filter(x=>x.v):[];/* Joanna 10 Dec: this chart shows every case */
  Charts.cash=W=>cashChart2({labels:L,eop,prev:S.prev?S.prev.slice(0,n):null,min:S.min,minLabel:S.minLabel,alts:ALTS,mc:S.grp&&EXT[curCase()]?EXT[curCase()][0]:null},W);
  Charts.flow=W=>flowChart({labels:L,inn,out,net:S.net.slice(0,n)},W);
  const hz=n;/* Joanna 8 Dec: the exceptionals list covers the whole period shown, not 6 weeks */
  let h=`<section id="summary"><div class="shead"><div><div class="eyebrow">${esc(doc.label)} · week of ${esc(range(doc.weekStart))} ${esc(doc.weekStart.slice(0,4))}${latest?"":" · history"}</div><h2>${esc(S.name)} · cash over ${n} weeks</h2></div><span class="small">USD'000${S.ccy&&S.ccy!=="USD"?` · kept in ${esc(S.ccy)}`:""}${X.changed?` · <span class="chip warn">includes changes made here</span>`:""}</span></div>
  ${S.grp&&X.fc.entities?entCashCard(doc,X,n,eop,S.min):""}
  <div class="kpis" style="--k:6">
    <div class="kpi"><span class="l">Cash today</span><span class="v">${esc(fk(S.bop[0]))}</span><span class="d">Actual bank balance at the start of the week</span></div>
    <div class="kpi"><span class="l">Low point</span><span class="v ${eop[mi]<0?"neg":""}">${esc(fk(eop[mi]))}</span><span class="d">Week of ${esc(dty(doc.weeks[mi]))}</span></div>
    <div class="kpi"><span class="l">Weeks below zero</span><span class="v ${negW?"neg":"pos"}">${negW}</span><span class="d">of ${n} · ${eop.filter(v=>v<S.min).length} below the ${esc(lc(S.minLabel))}</span></div>
    <div class="kpi"><span class="l">${eop[mi]<S.min?"Shortfall":"Headroom"} vs minimum</span><span class="v ${eop[mi]<S.min?"neg":"pos"}">${esc(fs(eop[mi]-S.min))}</span><span class="d">Low point vs ${esc(fk(S.min))} minimum</span></div>
    <div class="kpi"><span class="l">Weeks of cover</span><span class="v ${cover<4?"neg":cover<8?"":"pos"}">${isNaN(cover)?"–":cover.toFixed(1)}</span><span class="d">Cash today ÷ average weekly payments (${esc(fk(avgOut))})</span></div>
    <div class="kpi"><span class="l">Cash at ${n} weeks</span><span class="v">${esc(fk(eop[n-1]))}</span><span class="d">${isNaN(dEnd)?"No previous forecast":`<span class="chip ${dEnd>=0?"pos":"neg"}">${esc(fs(dEnd))} vs previous</span>`}</span></div>
  </div>
  ${how("What each number means",`<dl class="gl">
    <dt>Cash today</dt><dd>Actual bank balance on the Monday the week starts, all accounts, converted to USD at the week's FX rates. It comes from the bank balances you send.</dd>
    <dt>Low point</dt><dd>The lowest end-of-week balance in the horizon and when it happens. This is the number to manage: if it is too low, act before that week.</dd>
    <dt>Weeks below zero</dt><dd>How many weeks end with negative cash. For the group it should be zero; for an entity it means it needs intercompany funding.</dd>
    <dt>Headroom / shortfall</dt><dd>Low point minus the minimum. Negative is the shortfall: how much you must add (intercompany, drawdown or delaying payments) so the low point does not fall under the minimum you set below the chart.</dd>
    <dt>Weeks of cover</dt><dd>Cash today divided by average weekly payments in the horizon: how many weeks you could keep paying if nothing came in. Below 4 is tight; above 8 is comfortable.</dd>
    <dt>Cash at ${n} weeks</dt><dd>Closing balance at the end of the horizon, and how much it moved vs last week's forecast. The Reconciliation tab explains the move.</dd></dl>`)}
  <div class="card"><div class="shead"><h3>When do I run short of cash?</h3></div>
      <div class="chartwrap" data-chart="cash"></div>
      <div class="legend"><span><i${S.grp&&EXT[curCase()]?` style="border-top-color:${EXT[curCase()][0]}"`:""}></i>Closing cash ${esc(doc.label)}${S.grp&&CASES[curCase()]?" · "+esc(CASES[curCase()].lab):""}</span>${ALTS.map(a=>`<span><i style="border-top:2px dashed ${a.col}"></i>Group · ${esc(a.lab)}</span>`).join("")}${S.prev?`<span><i class="p"></i>Previous forecast</span>`:""}<span><i class="sq" style="background:var(--neg-soft);border:1px solid var(--neg)"></i>Negative week</span><span><i class="sq" style="background:var(--warn-soft);border:1px solid var(--warn)"></i>Below the ${esc(lc(S.minLabel))}</span>${ro()?"":`<span>${esc(S.minLabel)}: <input class="cm" style="width:80px;min-width:0;display:inline-block" data-set="${S.grp?"minCash":"entityMin"}" value="${esc(S.min)}" aria-label="${esc(S.minLabel)}"></span>`}</div>
      ${how(null,`<p>The blue line is cash at the end of each week. The dashed grey line is last week's forecast, so the gap between them is how much the picture changed. Red columns are weeks that end negative; amber columns end below the minimum you set (the dashed amber line, editable just above). The label <b>Low</b> marks the worst week.</p><p>Look at where the line dips, then check the exceptional payments below (and, for the group, the table by entity) for those weeks.</p>`)}</div>
  <div class="grid2e">
    ${excCard(doc,S,hz)}
    <div class="card"><h3>Which weeks burn cash?</h3><div class="chartwrap" data-chart="flow"></div><div class="legend"><span><i class="sq" style="background:var(--pos)"></i>Inflows</span><span><i class="sq" style="background:var(--neg)"></i>Outflows</span><span><i style="border-top-color:var(--ink)"></i>Net</span></div>
      ${how(null,`<p>Green bars are everything coming in each week, red bars everything going out, and the black line is the net. Weeks where the line is under zero burn cash. Look for patterns: payroll and rent at month end, VAT quarters, PO balances before peak season.</p>`)}</div>
  </div>
  <div class="grid2e">
    ${(()=>{/* this card can show another entity than the page: its own Entity filter (St.wfe), the rest of the Summary keeps the page scope */
      const wE=St.wfe&&St.wfe!==St.scope&&(St.wfe==="GRP"||X.fc.entities&&X.fc.entities[St.wfe])?St.wfe:St.scope;
      const S=wE===St.scope?S0:(()=>{const sv=St.scope;St.scope=wE;try{return scopeData(doc,X,pf)}finally{St.scope=sv}})(),eop=S.eop.slice(0,n);
      const r=St.wfr||[0,n-1];const i=Math.max(0,Math.min(n-1,+r[0]||0)),j=Math.max(i,Math.min(n-1,r[1]===undefined?n-1:+r[1]));const nw=j-i+1,full=i===0&&j===n-1;
      const wl=q=>(doc.weekNums&&doc.weekNums[q]?"WK"+doc.weekNums[q]+" · ":"")+dt(doc.weeks[q]);
      const opt=(sel,lo)=>{let o="";for(let q=lo;q<n;q++)o+=`<option value="${q}"${q===sel?" selected":""}>${esc(wl(q))}</option>`;return o};
      const sl=(a,x,y)=>{let t=0;for(let q=x;q<=y;q++)t+=+((a||[])[q])||0;return t};
      return `<div class="card"><div class="shead"><h3>What moves cash ${full?`over ${n} weeks`:nw>1?`in the ${nw} weeks to ${esc(dt(doc.weeks[j]))}`:`in the week of ${esc(dt(doc.weeks[j]))}`}?</h3></div>
      <div class="rcrg" style="margin:-4px 0 10px">${X.fc.entities?`<label>Entity<select class="f" data-wfe><option value="GRP"${wE==="GRP"?" selected":""}>Group</option>${ENT_ORDER.filter(e=>X.fc.entities[e]).map(e=>`<option value="${e}"${wE===e?" selected":""}>${esc(ENT[e])}</option>`).join("")}</select></label>`:""}<label>From<select class="f" data-wff>${opt(i,0)}</select></label><label>To<select class="f" data-wft>${opt(j,0)}</select></label>${full?"":`<button type="button" class="btn sm" data-wfall>All ${n} weeks</button>`}</div>
      ${(()=>{/* operating blocks first with their subtotal, then tax, one-offs and intercompany */
        /* financing lines (FXPC, HSBC, Shopify Capital, Amazon Lending) sit inside the POs block in the model: taken out of it and shown below the subtotal */
        return wfHTML(wfSteps(doc,X,S,eop,n,i,j))})()}${(()=>{/* v90 (Joanna 8 Dec): cash by concept with and without sale */
        /* Joanna 10 Dec "quiero verlo para los 3 cases": Base / Upside / Downside side by side, each with its own buttons, differences vs Base */
        if(wE!=="GRP"||!full)return "";const cur=curCase(),st=wfSteps(doc,X,S,eop,n,i,j),KS=["base","up","down"];const SS={};for(const k of KS)SS[k]=k===cur?st:altSteps(doc.id,n,k);if(KS.some(k=>!SS[k]))return "";
        const ts=[];for(const k of KS)for(const x of SS[k])if(!ts.find(z=>z.t===x.t))ts.push({t:x.t,b:x.tot||x.sub});const gv=(k,tt)=>{const a=SS[k].find(z=>z.t===tt);return a?a.v:0};
        const dc=d=>`<td class="n ${d<-0.5?"neg":d>0.5?"pos":""}">${Math.abs(d)<0.5?"–":esc(fs(d))}</td>`;
        return `<table class="wfc"><thead><tr><th class="lab">Group · ${n} weeks</th>${KS.map(k=>`<th class="n"${k===cur?' style="text-decoration:underline"':""}>${esc(CASES[k].lab)}</th>`).join("")}<th class="n">Upside vs Base</th><th class="n">Downside vs Base</th></tr></thead><tbody>${ts.map(x=>{const b=gv("base",x.t),u=gv("up",x.t),d=gv("down",x.t);return `<tr class="${x.b?"b":""}"><td class="lab">${esc(x.t)}</td><td class="n">${esc(f0(b))}</td><td class="n">${esc(f0(u))}</td><td class="n">${esc(f0(d))}</td>${dc(u-b)}${dc(d-b)}</tr>`}).join("")}</tbody></table>`})()}`})()}
      ${how(null,`<p>A bridge from cash today to cash at the end of the horizon, or between the weeks you pick in From and To. The operating blocks come first and add up to <b>Operating cash flow before financing, interest and tax</b> (the bold row with the faded bar). Below it: financing (FXPC, HSBC, Shopify Capital and Amazon Lending drawdowns and repayments, which the model keeps inside the POs block), interest, tax, one-offs and, for an entity, intercompany. OpFCF in the Cashflow tab and the board pack is this subtotal plus financing, interest and tax. An "Other" row appears only when the model's closing cash and its blocks differ. Each bar is the total of one block over those weeks: green adds cash, red uses it. The longest red bars are where the money goes; that is where savings or timing changes have the biggest effect.</p>`)}</div>
    <div class="card">${S.grp?`<h3>Comment for the week</h3><div class="small" style="margin-bottom:6px">Goes into the board version</div><textarea data-note="summary" placeholder="${ro()?"":"Decisions, risks and funding this week…"}"${ro()?" readonly":""}>${esc(note(doc,"summary"))}</textarea>`:`<h3>Comment on ${esc(S.name)}</h3><textarea data-note="ent:${esc(S.e)}"${ro()?" readonly":""}>${esc(note(doc,"ent:"+S.e))}</textarea>`}</div>
  </div>`;
  h+=upliftCard(doc,S,n,eop,X);
  if(S.grp||S.e==="TUT")h+=idfSumCard(doc,n);
  return h+`</section>`;
}
/* waterfall steps of "What moves cash" (shared by the Summary tab and the board Excel) */
function wfSteps(doc,X,S,eop,n,i,j){const full=i===0&&j===n-1;const sl=(a,x,y)=>{let t=0;for(let q=x;q<=y;q++)t+=+((a||[])[q])||0;return t};
  const FINR=/fxpc|hsbc|shopify|lending/i,ps=X.fc.sections.find(x=>x.id==="pos"),eL=!S.grp&&X.ed&&X.ed[S.e]&&X.ed[S.e].lines&&X.ed[S.e].lines.pos;
        const finL=(S.grp?(ps?ps.lines:[]).filter(l=>FINR.test(l.id+" "+l.label)):(eL||[]).filter(l=>FINR.test(l.label)));const fin=sl0=>{let t=0;for(const l of finL)t+=sl(l.v,i,j);return t};const FN=fin();
        const BELOW=["int","tax","one","fund","ic"],edit=editable(doc),EM={one:"exc",tax:"tax"};
        /* what sits inside each bar, for the weeks picked: model lines, or the items for one-offs, taxes and funding; anything left is shown as one line so the parts add up */
        const kidsOf=(cid,v,onlyFin)=>{let L=[];
          if(EM[cid]||cid==="fund"){const its=(cid==="fund"?fundIts(doc):itemsOf(doc,EM[cid])).filter(it=>S.grp||it.e===S.e);L=its.map(it=>({t:it.label||it.cat||"Item",e:S.grp?it.e:"",id:it.id,v:sl(doc.weeks.map(w=>+((it.pay||{})[w])||0),i,j)}))}
          else{const sec=S.grp?(X.fc.sections.find(x=>x.id===cid)||{}).lines||[]:((X.ed&&X.ed[S.e]&&X.ed[S.e].lines)||{})[cid]||[];
            L=sec.filter(l=>cid!=="pos"||(onlyFin?FINR.test((l.id||"")+" "+l.label):!FINR.test((l.id||"")+" "+l.label))).map(l=>({t:l.label,v:sl(l.v,i,j)}))}
          /* lines with the same name are added up; model lines with no real name ("Y" or blank) go together */
          const g={},M=[];for(const x of L){const t=!x.id&&(!x.t||/^\s*y\s*$/i.test(x.t))?"PO lines (no name in the model)":x.t;if(x.id){M.push(x);continue}const kk=t+"|"+(x.e||"");if(!g[kk])M.push(g[kk]={t,e:x.e,v:0});g[kk].v+=x.v}
          /* rounded to whole thousands first, so the lines shown add up exactly to the bar as shown */
          L=M.map(x=>Object.assign(x,{v:Math.round(x.v)})).filter(x=>x.v!==0);const r=Math.round(v)-L.reduce((a,x)=>a+x.v,0);const isIt=!!(EM[cid]||cid==="fund");
          if(!L.length&&!isIt)return [];if(r!==0)L.push({t:isIt?"In the model, not entered as items":"Other (not split by line)",v:r});return L};
        const op=S.cats.filter(c=>!BELOW.includes(c.id)).map(c=>{const v=sl(c.v,i,j)-(c.id==="pos"?FN:0);return {k:c.id,t:c.id==="pos"&&Math.abs(FN)>=0.5?c.label.replace(/ & financing| y financiación/i,"").replace(/\s*\(POs\)/,"")+" (excl. financing)":c.label,v,kids:kidsOf(c.id,v),edit}});
        const dn=[...(Math.abs(FN)>=0.5?[{k:"fin",t:"Financing (FXPC, HSBC, Shopify Capital, Amazon Lending)",v:FN,kids:kidsOf("pos",FN,true),edit}]:[]),...BELOW.map(k=>S.cats.find(c=>c.id===k)).filter(Boolean).map(c=>{const v=sl(c.v,i,j);return {k:c.id,t:c.id==="one"&&Math.abs(FN)>=0.5?c.label.replace(/ & financing/i,""):c.label,v,kids:kidsOf(c.id,v),edit}})];
        const opT=op.reduce((x,y)=>x+y.v,0),res=eop[j]-S.bop[i]-opT-dn.reduce((x,y)=>x+y.v,0);if(Math.abs(res)>=0.5)dn.push({t:"Other (not in a block in the model)",v:res});
        return [{t:i===0?"Cash today":`Cash at start of week of ${dt(doc.weeks[i])}`,v:S.bop[i],tot:true},...op.filter(c=>Math.abs(c.v)>=0.5),{t:"Operating cash flow (before financing, interest and tax)",v:opT,sub:true,a:S.bop[i]},...dn.filter(c=>Math.abs(c.v)>=0.5),{t:full?`Cash at ${n} weeks`:`Cash at end of week of ${dt(doc.weeks[j])}`,v:eop[j],tot:true},...(()=>{const U=itemsOf(doc,"upl").filter(u=>!u.inc&&!u.removed&&(S.grp||u.e===S.e)).sort((a,b)=>LIKS.indexOf(a.lik||"Medium")-LIKS.indexOf(b.lik||"Medium")),uv=u=>doc.weeks.map(w=>+((u.pay||{})[w])||0);const pre=i>0?U.reduce((a,u)=>a+sl(uv(u),0,i-1),0):0;
          const up=[...(Math.abs(pre)>=0.5?[{t:`Potential uplift in earlier weeks (before ${dt(doc.weeks[i])})`,v:pre}]:[]),...U.map(u=>({t:`Potential (${u.lik||"Medium"}): ${u.label}`,v:sl(uv(u),i,j),id:u.id,edit:editable(doc)})).filter(u=>Math.abs(u.v)>=0.5)];
          return up.length?[...up,{t:"Cash with all potential uplift",v:eop[j]+up.reduce((x,y)=>x+y.v,0),tot:true}]:[]})()]}
/* HSBC ID facility in the Summary: what is owed and how much can be drawn again each week (detail and redraws in the Funding tab) */
function idfRows(doc,n){const out=[];for(const it of itemsOf(doc,"adj").filter(i=>i.mode==="idf")){const f=it.idf||{},S=(idfSched(doc,it.id)||[]).slice(0,n);if(!S.length)continue;const c=f.ccy||"GBP",fx=+f.fx||1,lim=+f.lim||0;
  out.push({it,c,fx,lim,S,owed:S.map(x=>x.close),avail:S.map(x=>x.avail==null?NaN:x.avail)})}return out}
/* Joanna 7 Dec: available to draw = limit − owed at the start of the week + the forecast collections that repay it, customer by customer, less redraws */
/* Joanna 7 Dec: three plain steps, customers folded in dropdowns.
   1 What we owe HSBC  2 How much HSBC will lend (invoices the financed customers owe us × advance rate, capped at the limit)  3 What we can still draw = 2 − 1 */
function idfBuild(S,z,o){o=o||{};const tc=!!o.tc,pre=o.pre||"idf",C=idfCust(S),n=S.length,x0=S[0]||{},ap=Math.round((x0.adv||0)*100),d0=v=>Math.abs(v)<0.5?"–":esc(f0(v));
  const TT=a=>tc?`<td class="n tc">${a===null?"":esc(f0(a.reduce((p,q)=>p+q,0)))}</td>`:"";
  const tr=(l,cells,cls,tot)=>`<tr class="${cls||""}"><td class="lab">${l}</td>${cells.map(v=>`<td class="n">${v}</td>`).join("")}${TT(tot===undefined?null:tot)}</tr>`;
  const sec=t=>`<tr class="sec"><td class="lab" colspan="${n+1+(tc?1:0)}"><b>${t}</b></td></tr>`;
  const tog=(k,l)=>{const op=!!St.open[k];return `<button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${op}" aria-label="Show by customer">${op?"▾":"▸"}</button>${l} <span class="small">· by customer</span>`};
  let h=sec("1 · What we owe HSBC");
  h+=tr("Owed at the start of the week",S.map(x=>z(x.open)));
  h+=tr("− Repaid by the financed customers' payments",S.map(x=>d0(-x.repay)),"",S.map(x=>-x.repay));
  if(o.draws)h+=tr("+ Redraw · you type it",S.map(o.draws),"",S.map(x=>x.draw));else if(S.some(x=>x.draw>=0.5))h+=tr("+ Redraws typed in Funding",S.map(x=>d0(x.draw)),"",S.map(x=>x.draw));
  h+=tr("= Owed at the end of the week",S.map(x=>z(x.close)),"tot");
  if(x0.hasB){const k1=pre+":inv",k2=pre+":col",bk=v=>v/(x0.adv||1);
    h+=sec(`2 · How much HSBC will lend · ${ap}% of the invoices the financed customers owe us`);
    h+=tr("Invoices they owe us at the start of the week",S.map(x=>z(bk(x.bopen))));
    h+=tr("+ "+tog(k1,"New invoices · the sales we forecast"),S.map(x=>d0(x.inv)),"",S.map(x=>x.inv));
    if(St.open[k1])h+=C.map(c=>tr(`${esc(c.l)} <span class="small">· paid in ${c.t} wks</span>`,c.inv.map(d0),"kid",c.inv)).join("");
    h+=tr("− "+tog(k2,"Invoices paid · the collections we forecast"),S.map(x=>d0(-x.fin)),"",S.map(x=>-x.fin));
    if(St.open[k2])h+=C.map(c=>tr(esc(c.l),c.v.map(v=>d0(-v)),"kid",c.v.map(v=>-v))).join("");
    h+=tr("= Invoices they owe us at the end of the week",S.map(x=>z(bk(x.bclose))),"tot");
    h+=tr(`× ${ap}% = what HSBC lends against them`,S.map(x=>z(x.bclose)));
    if(x0.lim)h+=tr("Facility limit",S.map(x=>z(x.lim)),"kid");
    h+=tr(x0.lim?"HSBC lends us up to · the lower of the two":"HSBC lends us up to",S.map(x=>z(x.upTo)),"tot")}
  else{h+=sec("2 · How much HSBC will lend");h+=tr("Facility limit",S.map(x=>z(x.lim)),"tot")}
  h+=sec("3 · What we can still draw");
  h+=tr("HSBC lends us up to (step 2)",S.map(x=>z(x.upTo)));
  h+=tr("− Owed at the end of the week (step 1)",S.map(x=>z(-x.close)));
  h+=`<tr class="grand"><td class="lab">= Available to draw</td>${S.map(x=>`<td class="n ${x.avail<0?"cellneg":"pos"}">${z(x.avail)}</td>`).join("")}${tc?`<td class="n tc"></td>`:""}</tr>`;return h}
const IDF_HOW=(c,ap,lim)=>`<p class="small" style="margin:6px 0 0"><b>How it works.</b> 1) What we owe HSBC goes down each week by what the financed customers pay (Smyths, the Nationals except Tesco and Wayfair, Ireland, Key Indies) and up by any redraw you type. 2) HSBC lends ${ap}% of the invoices those customers still owe us. That pot grows with each new invoice (the sales we forecast, which we collect one payment term later) and shrinks with each payment${lim?`, and HSBC never lends more than the ${esc(c)} ${esc(fk(lim))}k limit`:""}. 3) What we can still draw is step 2 less step 1. Open ▸ to see each customer.</p>`;
function idfSumCard(doc,n){const R=idfRows(doc,n);if(!R.length)return "";const W=doc.weeks.slice(0,n);let h="";
  for(const x of R){const z=v=>isNaN(v)?"–":esc(f0(v));h+=`<div class="card" id="sum-idf"><div class="shead"><h3>HSBC ID facility · ${esc(ENT[x.it.e]||x.it.e)} · how much can be drawn</h3><span class="small">${esc(x.c)}'000 · limit ${x.lim?esc(x.c)+" "+esc(fk(x.lim))+"k":"not set"} · redraws and detail in the <span class="lk" data-go="funding|0" role="button" tabindex="0">Funding tab</span></span></div>
  <div class="tw"><table><thead><tr><th class="lab">${esc(x.c)}'000</th>${wkHead(doc,W)}</tr></thead><tbody>
  ${idfBuild(x.S,z,{pre:"idfs"})}
  <tr class="kid"><td class="lab">Available to draw · USD'000 at ${esc(String(x.fx))}</td>${x.avail.map(v=>`<td class="n">${isNaN(v)?"–":esc(f0(v*x.fx))}</td>`).join("")}</tr>
  </tbody></table></div>${IDF_HOW(x.c,Math.round(((x.S[0]||{}).adv||0.8)*100),x.lim)}</div>`}
  return h}
/* exceptional payments (One-offs items) in the next weeks, by week */
function excCard(doc,S,hz){const W=doc.weeks.slice(0,hz),rows=[];
  for(const it of excIts(doc,"exc"))if(S.grp||it.e===S.e)W.forEach((w,i)=>{const v=+((it.pay||{})[w])||0;if(Math.abs(v)>=0.5)rows.push(it.kind==="tim"?{w,i,label:it.label,sec:"Timing",e:it.e,v,go:"timing"}:{w,i,label:it.label,sec:it.cat||"One-off",e:it.e,v,id:it.id})});
  rows.sort((a,b)=>a.i-b.i||a.v-b.v);const t=rows.reduce((a,r)=>a+r.v,0);
  return `<div class="card"><div class="shead"><h3>Exceptionals · next ${hz} weeks</h3><span class="small">${rows.length?`${new Set(rows.map(x=>x.id||x.label)).size} items, ${rows.length} payments · net ${esc(fk(t))}`:""}</span></div>${movesHTML(rows,S.grp,doc)}
    ${how(null,`<p>Every one-off payment and receipt in the next ${hz} weeks, week by week, from the One-offs tab. Click one to edit it (a timing line opens the Timing tab).</p>`)}</div>`}
/* Joanna 8 Dec: exceptionals that go away if there is no sale are marked yellow in the sale view */
/* 10 Dec (Joanna): exceptionals that only exist in some cases take the colour of the case tab; lever items (refi, Shopify loan, GoGlobal) the lever colour when pressed */
const EXT={base:["#0E5E6F","#DDEFF2"],up:["#067647","#DCFAE6"],down:["#B54708","#FEF0C7"],bleed:["#7A2E0E","#F6E4DC"],lev:["#5925DC","#EBE9FE"]};
function soIt(it){if(!it||it.kind==="tim")return "";if(it.lever&&(St.lev||{})[it.lever]===true)return "lev";
  const sp=!!it.hscen||it.scen==="sale"||it.scen==="nosale"||(St.scen==="sale"&&saleOnly(it));return sp?caseKey():""}
/* Joanna 10 Dec "ponme todos los exceptionals de todos los casos pero en su color": exceptionals that exist only in OTHER cases are listed too, in that case's colour, and never counted in this case's totals */
const CASE_LAB={base:"Base",up:"Upside",down:"Downside",bleed:"Amazon bleed-down"};
function caseVis(i,c){const K=CASES[c];if(!K)return false;const L=Object.assign({},(St.levBy||{})[c]||{});
  return itVis(i,{mode:K.scen,harv:K.harv,up:K.up,bl:!!K.bleed,lv:L,g:St.grow,nx:K.scen==="sale"&&L.nexxus!==true})}
function otherExc(doc,kind){const raw=(St.__s&&St.__s.rI)||St.items,cur=new Set(St.items.map(i=>i.id)),cc=curCase();
  return raw.filter(i=>i.week===doc.id&&i.kind===kind&&!cur.has(i.id)).map(i=>{const oc=Object.keys(CASES).filter(c=>c!==cc&&caseVis(i,c));return oc.length?{...i,_oc:oc}:null}).filter(Boolean)}
const ocKey=it=>it.lever?"lev":it._oc[0];
const ocTxt=it=>"Only in "+it._oc.map(c=>CASE_LAB[c]).join(" / ")+(it.lever?" with the "+it.lever+" button":"")+": not in this case's totals";
/* Joanna 8 Dec: in the Nexxus sale view, the group closing cash of the no-sale view under Group, to compare */
/* v90 (Joanna 8 Dec: "tanto el cash por concepto como por legal entity tengan with y without sale"): the No sale view's group, entities and what-moves steps */
/* v97 (Joanna 8 Dec "aquí no puedo filtrar por periodo"): weekly series of every What-moves block and line (group), so the Excel can add up any From/To */
function wfWeekly(doc,X,S,n){const W=doc.weeks.slice(0,n),Z=()=>W.map(()=>0),FINR=/fxpc|hsbc|shopify|lending/i,EM={one:"exc",tax:"tax"};
  const ps=X.fc.sections.find(x=>x.id==="pos"),finL=(ps?ps.lines:[]).filter(l=>FINR.test((l.id||"")+" "+l.label)),FNw=W.map((_,q)=>finL.reduce((a,l)=>a+(+((l.v||[])[q])||0),0));
  const step={};let all=Z();for(const c of S.cats){const v=W.map((_,q)=>+((c.v||[])[q])||0);all=all.map((a,q)=>a+v[q]);step[c.id]=c.id==="pos"?v.map((x,q)=>x-FNw[q]):v}step.fin=FNw;
  const res=W.map((_,q)=>(+X.fc.eop[q]||0)-(+S.bop[q]||0)-all[q]);
  const kids=(cid,onlyFin)=>{const out={};if(EM[cid]||cid==="fund"){for(const it of (cid==="fund"?fundIts(doc):itemsOf(doc,EM[cid])))out["id:"+it.id]=W.map(w=>+((it.pay||{})[w])||0);return out}
    const sec=(X.fc.sections.find(x=>x.id===cid)||{}).lines||[];for(const l of sec){const isF=FINR.test((l.id||"")+" "+l.label);if(cid==="pos"&&(onlyFin?!isF:isF))continue;const t=(!l.label||/^\s*y\s*$/i.test(l.label))?"PO lines (no name in the model)":l.label;const kk="t:"+t;const v=W.map((_,q)=>+((l.v||[])[q])||0);out[kk]=out[kk]?out[kk].map((a,q)=>a+v[q]):v}return out};
  const K={};for(const c of S.cats)K[c.id]=kids(c.id,false);K.fin=kids("pos",true);
  const upl={};for(const u of itemsOf(doc,"upl"))upl[u.id]=W.map(w=>+((u.pay||{})[w])||0);
  return {bop:W.map((_,q)=>+S.bop[q]||0),step,res,K,upl}}
function altView(id,n){if(St.scen!=="sale"||!Object.keys(St.scenDocs||{}).length)return null;const keep=St.scen,sv=St.scope;let out=null;
  const kh=St.harv,ku=St.up,kb=St.bleed;try{St.scen="nosale";St.harv=false;St.up=false;St.bleed=false;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};const fc=ex.X.fc,eop=fc.eop.slice(0,n);
    St.scope="GRP";const S=scopeData(ex.doc,ex.X,null);const ent={};for(const e in (fc.entities||{}))ent[e]=fc.entities[e].eop.slice(0,n);
    const io=inOut(S,n);out={eop,ent,bop:fc.bop[0],steps:wfSteps(ex.doc,ex.X,S,eop,n,0,n-1),wk:wfWeekly(ex.doc,ex.X,S,n),inn:io.inn,out:io.out,net:fc.net.slice(0,n)}}}
  catch(err){console.error(err);out=null}finally{St.scope=sv;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;scenSync()}return out}
/* 10 Dec (Joanna "quedémonos solo con los de Jeff"; "las líneas debajo de cada caso muestran los demás casos"): Base / Upside / Downside */
const CASES={base:{scen:"sale",harv:false,up:false,lab:"Base",col:"155EEF",bg:"E8EEF7"},up:{scen:"sale",harv:false,up:true,lab:"Upside",col:"067647",bg:"E7F4EC"},down:{scen:"nosale",harv:false,up:false,lab:"Downside",col:"B54708",bg:"FDF0E6"}}; /* Joanna 10 Dec "sácala de todas partes": Amazon bleed-down case removed */
function curCase(){return St.scen==="nosale"?(St.harv?"bleed":"down"):(St.up?"up":"base")}
/* Joanna 10 Dec: no "Group · Amazon bleed-down" row in Summary */ function rowCases(){return otherCases().filter(k=>k!=="bleed")} function otherCases(){const c=curCase();return Object.keys(CASES).filter(k=>k!==c)}
function altGroupEop(id,n,c){if(!c||!CASES[c]||!Object.keys(St.scenDocs||{}).length)return null;const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev;let out=null;
  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},(St.levBy||{})[c]||{});scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};out=ex.X.fc.eop.slice(0,n)}}
  catch(err){console.error(err);out=null}finally{St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}return out}
/* 11 Dec: exceptionals of a case by week (that case's own buttons), for the Overview */
function altExc(id,c){if(!c||!CASES[c])return {};const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev;const out={};
  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},(St.levBy||{})[c]||{});scenSync();const d0=St.weeks.find(w=>w.id===id);
    if(d0)for(const it of excIts(d0,"exc"))for(const [w,v] of Object.entries(it.pay||{})){const x=+v||0;if(Math.abs(x)<0.5)continue;(out[w]=out[w]||[]).push({l:it.label||it.cat||"",e:it.e||"",v:x})}}
  catch(err){console.error(err)}finally{St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}
  for(const w in out)out[w].sort((a,b)=>Math.abs(b.v)-Math.abs(a.v));return out}
/* What-moves steps of another case (its own buttons), group, full horizon */
function altSteps(id,n,c){if(!c||!CASES[c]||!Object.keys(St.scenDocs||{}).length)return null;const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev,sv=St.scope;let out=null;
  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},(St.levBy||{})[c]||{});scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};const eop=ex.X.fc.eop.slice(0,n);
    St.scope="GRP";const S=scopeData(ex.doc,ex.X,null);out=wfSteps(ex.doc,ex.X,S,eop,n,0,n-1)}}
  catch(err){console.error(err);out=null}finally{St.scope=sv;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}return out}
/* closing cash by entity, each entity opens into its blocks; under each week, the exceptionals of that week */
function preSweep(en,ed,n){const ic=(ed.cats.ic||[]).slice(0,n);if(!ic.some(x=>Math.abs(+x||0)>=0.5))return null;
  const g=[],c=[];let run=+en.bop[0]||0;for(let i=0;i<n;i++){let s=0;for(const [k] of CATS)if(k!=="ic")s+=+((ed.cats[k]||[])[i])||0;g.push(s);run+=s;c.push(run)}return {g,c}}
function entCashCard(doc,X,n,eop,gmin){const fc=X.fc,em=St.settings.entityMin,W=doc.weeks.slice(0,n),edit=editable(doc);
  const ents=ENT_ORDER.filter(e=>fc.entities[e]),cc=(v,m)=>v<0?"cellneg":v<m?"celllow":"";
  let b="";
  for(const e of ents){const en=fc.entities[e],a=en.eop.slice(0,n),k="sx:"+e,open=St.open[k],ed=X.ed&&X.ed[e];let m=-1;a.forEach((v,i)=>{if(entMin(e,W[i])>0&&(m<0||v<a[m]))m=i});const need=m<0?0:Math.max(0,entMin(e)-a[m]);
    b+=`<tr class="sec"><td class="lab">${ed?`<button type="button" class="tog" data-open="${k}" aria-expanded="${!!open}" aria-label="Show the blocks of ${esc(ENT[e])}">${open?"▾":"▸"}</button>`:'<span class="sp"></span>'}<span class="lk" data-scope="${e}" title="Open ${esc(ENT[e])}">${esc(ENT[e])}</span></td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`;
    if(open&&ed){b+=`<tr class="kid"><td class="lab">Opening cash</td>${en.bop.slice(0,n).map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`;
      for(const [c,l] of CATS){const v=ed.cats[c];if(!v||!v.slice(0,n).some(x=>Math.abs(x)>=0.5))continue;b+=`<tr class="kid"><td class="lab">${esc(l)}</td>${v.slice(0,n).map(x=>`<td class="n">${esc(f0(x))}</td>`).join("")}<td class="n tc">${esc(f0(v.slice(0,n).reduce((s,x)=>s+(+x||0),0)))}</td></tr>`}
      /* Joanna 10 Dec: what each entity generates before the intercompany sweeps to the group */
      {const bs=preSweep(en,ed,n);if(bs){b+=`<tr class="kid bsw"><td class="lab">Cash position before sweeps</td>${bs.c.map((v,i)=>`<td class="n ${v<0?"cellneg":""}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}}}}
  b+=`<tr class="grand"><td class="lab">Group</td>${eop.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`;
  for(const c of rowCases()){const ag=altGroupEop(doc.id,n,c);if(!ag)continue;const K=CASES[c],kids=c==="down"&&St.scen==="sale",ko="sx:nos",op=kids&&St.open[ko];
    b+=`<tr class="uex ub"><td class="lab" title="Group closing cash in the ${K.lab} case, to compare">${kids?`<button type="button" class="tog" data-open="${ko}" aria-expanded="${!!op}" aria-label="Show each entity in the Downside case">${op?"▾":"▸"}</button>`:'<span class="sp"></span>'}Group · ${K.lab}${K.scen==="sale"&&((St.levBy||{})[c]||{}).nexxus!==true?" (Nexxus off)":""}</td>${ag.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`;
    if(op){const A=altView(doc.id,n);if(A)for(const e of ents.filter(e=>A.ent[e])){const a=A.ent[e];
      b+=`<tr class="kid"><td class="lab">${esc(ENT[e])} · Downside</td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}}}
  /* Joanna 10 Dec: HTL Lite not in the cash yet (timing unknown): memo rows with the savings accumulated week by week, in the week each cost would have been paid (items kind "memo", never in the cash) */
  {const M=itemsOf(doc,"memo").filter(it=>!it.removed).sort((p,q)=>(+p.ord||0)-(+q.ord||0));if(M.length){const cum=it=>{let r=0;const pp=memoPay(it);return W.map(w=>r+=+((pp||{})[w])||0)};const all=W.map(()=>0),C2=M.map(cum);C2.forEach(c=>c.forEach((v,i)=>all[i]+=v));const hk="sx:htlm",ho=St.open[hk];
    b+=`<tr class="uex ub htlm"><td class="lab" title="Not in the cash: what HTL Lite would save, accumulated week by week"><button type="button" class="tog" data-open="${hk}" aria-expanded="${!!ho}" aria-label="Show or hide the HTL Lite savings rows">${ho?"▾":"▸"}</button>HTL Lite savings · accumulated (memo, not in the cash) · start <select data-htlm class="f" style="font-size:11px;padding:0 2px" aria-label="HTL Lite start month">${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((x,i)=>`<option value="${i+1}"${i+1===htlM()?" selected":""}>${x} 27</option>`).join("")}</select></td>${all.map(v=>`<td class="n">${Math.abs(v)<0.5?"–":esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(all[all.length-1]||0))}</td></tr>`;
    if(ho)M.forEach((it,k)=>{const c=C2[k],DT=memoDet(it,W),dk="sx:htlm:"+it.id,dopen=St.open[dk];b+=`<tr class="kid htlm"><td class="lab"${edit?` data-item="${esc(it.id)}" tabindex="0" role="button"`:""} title="${esc(it.note||it.label)}">${DT.length?`<button type="button" class="tog" data-open="${esc(dk)}" aria-expanded="${!!dopen}" aria-label="Show or hide the detail of ${esc(it.label)}">${dopen?"▾":"▸"}</button>`:""}${esc(it.label)}</td>${c.map(v=>`<td class="n">${Math.abs(v)<0.5?"–":esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(c[c.length-1]||0))}</td></tr>`;
      if(dopen)for(const [l,p] of DT){let r=0;const cc=W.map(w=>r+=+(p[w])||0);b+=`<tr class="kid htlm"><td class="lab" style="padding-left:52px;font-size:11px">${esc(l)}</td>${cc.map(v=>`<td class="n" style="font-size:11px">${Math.abs(v)<0.5?"–":esc(f0(v))}</td>`).join("")}<td class="n tc" style="font-size:11px">${esc(f0(cc[cc.length-1]||0))}</td></tr>`}})}}
  /* Joanna 8 Dec: "Group excl. TUT" row removed */
  for(const [kind,lab] of [["exc","Exceptionals"],["tax","Taxes"]]){const its=excIts(doc,kind),oth=kind==="exc"?otherExc(doc,kind).filter(it=>W.some(w=>Math.abs(+((it.pay||{})[w])||0)>=0.5)):[];
    const con=its.map(it=>{const vs=W.map(w=>+((it.pay||{})[w])||0).filter(v=>Math.abs(v)>=0.5);return {it,any:vs.length>0,t:vs.reduce((a,v)=>a+v,0)}}).filter(x=>x.any).sort((p,q)=>Math.abs(q.t)-Math.abs(p.t)),ct=con.reduce((a,x)=>a+x.t,0);
    /* the concept column never makes the row taller than the busiest week: the largest ones first, the rest behind "+ n more" */
    const ck="sxc:"+kind,cap=Math.max(3,Math.max(0,...W.map(w=>its.filter(it=>Math.abs(+((it.pay||{})[w])||0)>=0.5).length))-1),cOpen=St.open[ck],cShow=cOpen||con.length<=cap+1?con:con.slice(0,cap);
  b+=`<tr class="exr"><td class="lab">${lab}</td>${W.map(w=>{const l=its.map(it=>({it,v:+((it.pay||{})[w])||0})).filter(x=>Math.abs(x.v)>=0.5).sort((p,q)=>Math.abs(q.v)-Math.abs(p.v));
    return `<td class="exl">${l.map(x=>`<span class="exi${soIt(x.it)?" so so-"+soIt(x.it):""}"${x.it.kind==="tim"?` data-go="timing|0" tabindex="0" role="button"`:edit?` data-item="${esc(x.it.id)}" tabindex="0" role="button"`:""} title="${esc(x.it.label+" · "+(ENT[x.it.e]||x.it.e))}"><span class="el">${esc(x.it.label)}</span> <span class="em">${esc(x.it.e||"")}</span> <b class="${x.v<0?"neg":"pos"}">${esc(fk(x.v))}</b></span>`).join("")}${l.length?`<span class="exi ext">Total <b class="${l.reduce((a,x)=>a+x.v,0)<0?"neg":"pos"}">${esc(fk(l.reduce((a,x)=>a+x.v,0)))}</b></span>`:""}${oth.map(it=>({it,v:+((it.pay||{})[w])||0})).filter(x=>Math.abs(x.v)>=0.5).sort((p,q)=>Math.abs(q.v)-Math.abs(p.v)).map(x=>`<span class="exi so oc so-${ocKey(x.it)}" title="${esc(x.it.label+" · "+(ENT[x.it.e]||x.it.e)+" · "+ocTxt(x.it))}"><span class="el">${esc(x.it.label)}</span> <span class="em">${esc(x.it.e||"")} · ${esc(x.it._oc.map(c=>CASE_LAB[c]).join("/"))}</span> <b>${esc(fk(x.v))}</b></span>`).join("")}</td>`}).join("")}<td class="exl exc">${cShow.map(x=>`<span class="exi${soIt(x.it)?" so so-"+soIt(x.it):""}"${x.it.kind==="tim"?` data-go="timing|0" tabindex="0" role="button"`:edit?` data-item="${esc(x.it.id)}" tabindex="0" role="button"`:""} title="${esc(x.it.label+" · "+(ENT[x.it.e]||x.it.e))}"><span class="el">${esc(x.it.label)}</span> <span class="em">${esc(x.it.e||"")}</span> <b class="${x.t<-0.5?"neg":x.t>0.5?"pos":""}">${Math.abs(x.t)<0.5?"–":esc(fk(x.t))}</b></span>`).join("")}${con.length>cShow.length||cOpen&&con.length>cap+1?`<button type="button" class="lnk exmore" data-open="${ck}" aria-expanded="${!!cOpen}">${cOpen?"Show fewer":`+ ${con.length-cShow.length} more`}</button>`:""}${con.length?`<span class="exi ext">Total ${esc(lab.toLowerCase())} <b class="${ct<0?"neg":"pos"}">${esc(fk(ct))}</b></span>`:""}${oth.map(it=>({it,t:W.reduce((a,w)=>a+(+((it.pay||{})[w])||0),0)})).sort((p,q)=>Math.abs(q.t)-Math.abs(p.t)).map(x=>`<span class="exi so oc so-${ocKey(x.it)}" title="${esc(x.it.label+" · "+ocTxt(x.it))}"><span class="el">${esc(x.it.label)}</span> <span class="em">${esc(x.it.e||"")} · ${esc(x.it._oc.map(c=>CASE_LAB[c]).join("/"))}</span> <b>${esc(fk(x.t))}</b></span>`).join("")}</td></tr>`;}
  return `<div class="card"><div class="shead"><h3>Closing cash by entity</h3></div>
    <div class="tw"><table class="sx"><thead><tr><th class="lab">Entity</th>${wkHead(doc,W)}<th class="n tc">Total</th></tr></thead><tbody>${b}</tbody></table></div>
    ${how(null,`<p>Closing cash of each entity, week by week. Red is negative; amber is below ${esc(fk(em))}, the minimum per entity (${esc(fk(gmin))} for the group). Open an entity with ▸ to see its blocks; click its name to see it in full. The last two rows list every exceptional and every tax payment of each week, largest first, with the week's total; below the total, in italics with a dashed border and in that case's colour, the exceptionals that only exist in another case (not added to this case); the last column adds each one up over the ${n} weeks. Click one to edit it (a timing line opens the Timing tab).</p>`)}</div>`}
/* ---------- reconciliation (compact CFO format; data and comments in recon/<weekId>, written by Claude) ---------- */
const RB=[["open","Opening cash"],["cobros","Collections"],["pos","POs, FXPC & financing"],["mkt","Marketing"],["log","Logistics & fulfilment"],["opex","Opex & payroll"],["tax","Tax"],["int","Interest"],["one","One-offs"],["oth","Other"],["ic","Intercompany"],["gap","No bank line / timing"],["fx","FX translation"]];
const RB_TR=["cobros","pos","mkt","log","opex","tax","int","one","oth"],RB_MAT=25;
const RB_SH={open:"Opening",cobros:"Collections",pos:"POs & FXPC",mkt:"Marketing",log:"Logistics",opex:"Opex",tax:"Tax",int:"Interest",one:"One-offs",oth:"Other",ic:"Interco",gap:"No line",fx:"FX"};
const rsum=a=>a.reduce((x,y)=>x+(+y||0),0);
/* a period is "all", one index, or a range [from,to] of the recon periods / forecast weeks */
const rgOf=(p,n)=>p==="all"?[0,n-1]:Array.isArray(p)?p:[p,p];
const rsl=(a,i,j)=>{let t=0;for(let q=i;q<=j;q++)t+=+((a||[])[q])||0;return t};
function rcA(R,e,k,p){const en=R.entities[e];if(!en)return {a:0,b:0};const n=(en.eop.act||[]).length||2,[i,j]=rgOf(p,n);
  if(k==="open"){return i>0?{a:en.eop.fc[i-1],b:en.eop.act[i-1]}:{a:en.bop.fc,b:en.bop.act}}
  if(k==="close"){return {a:en.eop.fc[j],b:en.eop.act[j]}}
  if(k==="gap"||k==="fx"){const g=en[k]||[0,0];return {a:0,b:rsl(g,i,j)}}
  const x=en.cats[k];if(!x)return {a:0,b:0};return {a:rsl(x.fc,i,j),b:rsl(x.act,i,j)}}
/* New vs previous forecast: any earlier version that is loaded, compared on the same week dates.
   Both sides are the forecast as it stands in the dashboard (entity detail plus the changes made here). */
function rcVersions(doc){return St.weeks.filter(w=>w.id!==doc.id&&w.weekStart<doc.weekStart&&w.forecast&&St.entdetail[w.id]&&w.weeks.includes(doc.weeks[0])).sort((x,y)=>x.weekStart<y.weekStart?1:-1)}
function rcVer(doc){const vs=rcVersions(doc),sel=(St.rcv||{})[doc.id],R=St.recon[doc.id];return vs.find(v=>v.id===sel)||(R&&vs.find(v=>v.id===R.fcPrev))||vs[0]||null}
const cmpMemo=new Map();
function fcCmp(doc,pv){if(!pv||!St.entdetail[doc.id])return null;const X=C(doc),Y=C(pv);if(!X.ed||!Y.ed||!X.fc.entities||!Y.fc.entities)return null;
  const k0=doc.id+"|"+pv.id,m=cmpMemo.get(k0);if(m&&m.X===X&&m.Y===Y)return m.F;
  const from=doc.weeks[0],i0=pv.weeks.indexOf(from);if(i0<0)return null;
  const len=o=>Math.min(...Object.values(o).map(en=>Math.min(...Object.values(en.cats||{}).map(a=>a.length))));
  const n=Math.min(13,doc.weeks.length,pv.weeks.length-i0,len(X.ed),len(Y.ed)-i0);if(!(n>0))return null;
  const raw=St.entdetail[doc.id].entities,ents={},dash={};
  const lsum=(ls,lab,o)=>{let t=0;for(const l of ls||[])if(l.label===lab)for(let i=0;i<n;i++)t+=+l.v[o+i]||0;return t};
  /* an entity with no detail in one version: its weekly cash movement goes to "Other", so closing still matches that version */
  for(const e of ENT_ORDER){const fx=X.fc.entities[e],fy=Y.fc.entities[e];if(!fx&&!fy&&!X.ed[e]&&!Y.ed[e])continue;
    const fl=f=>f?{cats:{oth:f.eop.map((v,i)=>v-f.bop[i])}}:null,ex=X.ed[e]||fl(fx),ey=Y.ed[e]||fl(fy);
    const cats={},keys=new Set([...Object.keys((ex||{}).cats||{}),...Object.keys((ey||{}).cats||{})]);let sp=0,sn=0,d=0;
    for(const k of keys){const a=((ey||{}).cats||{})[k]||[],b=((ex||{}).cats||{})[k]||[];const wp=[],wn=[];
      for(let i=0;i<n;i++){wp.push(+a[i0+i]||0);wn.push(+b[i]||0)}const c={prev:rsum(wp),new:rsum(wn),wk:{prev:wp,new:wn},lines:[]};
      const LP=((ey||{}).lines||{})[k]||[],LN=((ex||{}).lines||{})[k]||[];const labs=[...new Set([...LP.map(l=>l.label),...LN.map(l=>l.label)])];
      for(const lab of labs)c.lines.push({label:lab,prev:lsum(LP,lab,i0),new:lsum(LN,lab,0)});
      cats[k]=c;sp+=c.prev;sn+=c.new;
      const r=((raw[e]||{}).cats||{})[k]||[];for(let i=0;i<n;i++)d+=(+b[i]||0)-(+r[i]||0)}
    const open={prev:fy?fy.bop[i0]:0,new:fx?fx.bop[0]:0};
    ents[e]={open,close:{prev:open.prev+sp,new:open.new+sn},cats};if(Math.abs(d)>=0.5)dash[e]=d}
  const F={from,to:doc.weeks[n-1],n,label:pv.label,id:pv.id,pv,entities:ents,dash};cmpMemo.set(k0,{X,Y,F});return F}
/* the comparison shown: the version picked in the selector, else the stored one */
function rcFF(doc){const R=St.recon[doc.id];return fcCmp(doc,rcVer(doc))||(R&&R.fcfc)}
function rcF(FF,e,k,p){const en=FF&&FF.entities[e];if(!en)return {a:0,b:0};const n=FF.n||13,[i,j]=rgOf(p===undefined?"all":p,n);
  const full=i===0&&j===n-1;const cs=Object.values(en.cats);
  const pre=sd=>cs.reduce((t,c)=>t+(c.wk?rsl(c.wk[sd],0,i-1):0),0),mid=sd=>cs.reduce((t,c)=>t+(c.wk?rsl(c.wk[sd],i,j):c[sd]),0);
  if(k==="open")return full||i===0?{a:en.open.prev,b:en.open.new}:{a:en.open.prev+pre("prev"),b:en.open.new+pre("new")};
  if(k==="close")return full||j===n-1?{a:en.close.prev,b:en.close.new}:{a:en.open.prev+pre("prev")+mid("prev"),b:en.open.new+pre("new")+mid("new")};
  const x=en.cats[k];if(!x)return {a:0,b:0};return full||!x.wk?{a:x.prev,b:x.new}:{a:rsl(x.wk.prev,i,j),b:rsl(x.wk.new,i,j)}}
function rcSum(f,ents){let a=0,b=0;for(const e of ents){const v=f(e);a+=v.a;b+=v.b}return {a,b}}
function rcPct(a,v){if(Math.abs(a)<1)return "–";const b=a+v;if(a*b<0)return "n.m.";const p=v/Math.abs(a)*100;if(Math.abs(p)>=200)return "n.m.";return (p>0.5?"+":p<-0.5?"−":"")+Math.abs(Math.round(p))+"%"}
function rcCm(R,k){return (R.cs&&R.cs[k])||""}
const RB_NEU={open:1,ic:1,gap:1,fx:1};
const rcLab=l=>String(l).replace(/^[A-Z]{5}\d{3} /,"").replace(/ : [A-Z]{5}\d{3} .*$/,"").replace(/ (Ltd|LTD|Limited|PLC|Inc\.?)$/,"");
const rcEN=e=>`${ENT[e]} <span class="small">${e}${e==="ILT"?" (HAP)":e==="SMO"?" (HUS)":""}</span>`;
function rcRow(cls,label,a,b,cm,opt){opt=opt||{};const v=b-a,mat=Math.abs(v)>=RB_MAT||opt.tot;
  return `<tr class="${cls}${mat?"":" imm"}"${opt.scope?` data-scope="${opt.scope}" style="cursor:pointer"`:""}><td class="lab">${label}</td><td class="n">${opt.noa?"–":esc(f0(a))}</td><td class="n">${esc(f0(b))}</td><td class="n ${mat&&!opt.neu?dcls(v):""}"><b>${Math.round(v)===0?"–":esc(fs(v))}</b></td><td class="n pc">${opt.noa?"–":esc(rcPct(a,v))}</td><td class="c2">${esc(St.rcNoCm?"":(cm||""))}</td></tr>`}
function vReconD(doc,X,pf,n){
  const R=St.recon[doc.id],P=R.periods,F=rcFF(doc),scope=St.scope,G=scope==="GRP";
  const mode=St.rcm||"act";const noWk=mode==="fc"&&F&&!Object.values(F.entities).some(en=>Object.values(en.cats).some(c=>c.wk));const NP=mode==="act"?P.length:noWk?1:(F?F.n:13);
  const rr=(St.rcr=St.rcr||{})[mode]||[0,NP-1];let ri=Math.max(0,Math.min(NP-1,+rr[0]||0)),rj=Math.max(ri,Math.min(NP-1,rr[1]===undefined?NP-1:+rr[1]));
  const full=ri===0&&rj===NP-1;const per=full?"all":[ri,rj];
  const cmOK=mode==="act"||!F||!F.id||F.id===R.fcPrev,showCm=full&&cmOK;St.rcNoCm=!showCm;const VS=rcVersions(doc);
  const fwk=i=>addDays(F?F.from:doc.weeks[0],7*i);
  const endOf=x=>(x.note&&(String(x.note).match(/(\d+ \w{3})\s*$/)||[])[1])||String(x.range).split("–").pop().trim();
  const ALL=ENT_ORDER.filter(e=>R.entities[e]),ents=G?ALL:[scope];
  const get=mode==="act"?(e,k)=>rcA(R,e,k,per):(e,k)=>rcF(F,e,k,per);
  const tot=k=>rcSum(e=>get(e,k),ents);
  const pfx=mode==="act"?"act":"fc";
  const perLab=mode==="act"?`${P[ri].label}${rj>ri?" to "+P[rj].label:""} · ${String(P[ri].range).split("–")[0]}${/\D/.test(String(P[ri].range).split("–")[0])?"":" "+String(P[ri].range).split(" ").pop()} to ${endOf(P[rj])}`:(rj>ri?`${rj-ri+1} weeks · weeks of ${dt(fwk(ri))} to ${dt(fwk(rj))}`:`1 week · week of ${dt(fwk(ri))}`);
  const A=mode==="act"?"Forecast":"Previous",B=mode==="act"?"Actual":"New";
  const blocks=RB.filter(([k])=>!(mode==="fc"&&(k==="gap"||k==="fx"))&&!(mode==="act"&&per===1&&false));
  const vis=blocks.filter(([k])=>k==="open"||ents.some(e=>{const t=get(e,k);return Math.abs(t.a)>=0.5||Math.abs(t.b)>=0.5}));
  const C=tot("close"),cv=C.b-C.a;
  let h=`<section id="reconciliation"><div class="shead"><div><div class="eyebrow">${esc(doc.label)}${G?"":" · "+esc(ENT[scope])} · comments by Claude</div><h2>Reconciliation</h2></div><span class="small">USD'000</span></div>
  <div class="rcbar"><div class="seg" role="tablist" aria-label="Comparison"><button type="button" data-rcm="act" class="${mode==="act"?"on":""}">Actual vs forecast</button><button type="button" data-rcm="fc" class="${mode==="fc"?"on":""}">New vs previous forecast</button></div>
  ${(()=>{const opt=(sel,lo,hi)=>{let o="";for(let q=lo;q<=hi;q++)o+=`<option value="${q}"${q===sel?" selected":""}>${mode==="act"?esc(P[q].label+" · "+String(P[q].range).split("–")[0]+"–"+endOf(P[q])):esc((doc.weekNums&&doc.weekNums[q]?"WK"+doc.weekNums[q]+" · ":"")+"week of "+dt(fwk(q)))}</option>`;return o};
    return `<div class="rcrg">${mode==="fc"&&F&&F.id?`<label>Compare with<select class="f" data-rcv="${esc(doc.id)}">${VS.map(v=>`<option value="${esc(v.id)}"${v.id===F.id?" selected":""}>${esc(v.label)} · week of ${esc(dt(v.weekStart))}</option>`).join("")}</select></label>`:""}<label>From<select class="f" data-rcf="${mode}">${opt(ri,0,NP-1)}</select></label><label>To<select class="f" data-rct="${mode}">${opt(rj,0,NP-1)}</select></label>${full?"":`<button type="button" class="btn sm" data-rcall="${mode}">All ${NP} weeks</button>`}</div>`})()}
  <span class="small">${esc(perLab)}${full?"":` · comments${mode==="fc"?" and line detail":""} only with All ${NP} weeks`}</span></div>`;
  if(mode==="fc"&&F&&F.id){const ds=G?Object.values(F.dash).reduce((a,b)=>a+b,0):(F.dash[scope]||0);
    h+=`<div class="callout info"><b>Previous</b> is the ${esc(F.label)} forecast and <b>New</b> the ${esc(doc.label)} forecast, compared week by week on the same dates (weeks of ${esc(dt(F.from))} to ${esc(dt(F.to))}). Both include every change made in the dashboard, so New always matches the rest of the dashboard${Math.abs(ds)>=0.5?`; the changes made here in ${esc(doc.label)} move ${G?"group":esc(ENT[scope])} closing cash at the end of the ${F.n} weeks by <b>${esc(fs(ds))}</b>`:""}. ${cmOK?"My comments were written on the forecasts as received.":`My comments were written against ${esc((VS.find(v=>v.id===R.fcPrev)||{}).label||"the stored version")}, so they are hidden for this comparison.`}${VS.length<2?" Each new week loaded is added to this list.":""}</div>`}
  else if(mode==="fc"&&F){const dc=rcSum(e=>{const x=X.fc.entities;const en=x&&x[e];return {a:0,b:en?en.eop[Math.min(en.eop.length,F.n||13)-1]:0}},ents).b;
    h+=`<div class="callout info">This is the comparison as stored with the reconciliation: the previous version is not loaded in the dashboard, so <b>New</b> does not include the changes made here since${Math.abs(dc-tot("close").b)>=0.5?` (the dashboard closes the week of ${esc(dt(F.to))} at <b>${esc(fk(dc))}</b>)`:""}.</div>`}
  // KPIs
  const cl=mode==="act"?endOf(P[rj]):"week of "+dt(fwk(rj));
  h+=`<div class="kpis" style="--k:3"><div class="kpi"><span class="l">${A} closing cash · ${esc(cl)}</span><span class="v">${esc(fk(C.a))}</span><span class="d">${mode==="act"?esc(P[0].label)+" model":esc((F&&F.label)||"WK47")+" forecast"}</span></div>
  <div class="kpi"><span class="l">${B} closing cash · ${esc(cl)}</span><span class="v">${esc(fk(C.b))}</span><span class="d">${mode==="act"?"Bank balances (tracker)":esc(doc.label)+" forecast"}</span></div>
  <div class="kpi"><span class="l">Variance</span><span class="v ${dcls(cv)}">${esc(fs(cv))}</span><span class="d">${esc(rcPct(C.a,cv))} vs ${A.toLowerCase()}</span></div></div>`;
  const kp=!showCm?[]:G?(R.kp&&R.kp[mode])||[]:[rcCm(R,pfx+":"+scope)].filter(Boolean);
  /* the comments were written on the numbers stored with the reconciliation; when the dashboard has moved them since, say so next to them */
  const stale=mode==="fc"&&showCm&&R.fcfc&&F!==R.fcfc&&F.n===(R.fcfc.n||13)&&(()=>{const s0=rcSum(e=>{const x=R.fcfc.entities[e];return {a:x?x.close.prev:0,b:x?x.close.new:0}},ents);return Math.abs(s0.b-C.b)>=0.5||Math.abs(s0.a-C.a)>=0.5?s0:null})();
  const staleH=stale?`<p class="small" style="margin:4px 0 0">Written on the forecasts as received (New closing then ${esc(fk(stale.b))}, now ${esc(fk(C.b))} after the changes made since). The numbers in the tables are the current ones.</p>`:"";
  const kpH=false&&kp.length?`<div class="card rckp"><h3>${G?"Key messages":"In one line"}${stale?" · as received":""}</h3><ul>${kp.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>${staleH}</div>`:"";
  // bridge + matrix
  const steps=[{t:`${A} closing`,v:C.a,tot:true}];
  for(const [k,l] of vis){const t=tot(k),v=t.b-t.a;if(Math.round(v)!==0)steps.push({t:k==="open"?"Opening difference":l,v})}
  steps.push({t:`${B} closing`,v:C.b,tot:true});
  const wf=`<div class="card"><h3>Bridge · ${A.toLowerCase()} to ${B.toLowerCase()} closing cash</h3>${wfHTML(steps)}</div>`;
  if(G){const cols=vis.map(x=>x[0]);
    const cell=(v,k)=>{const m=Math.abs(v)>=RB_MAT;return `<td class="n mx ${m?(RB_NEU[k]?"mxu":v>0?"mxp":"mxn"):"mxz"}">${Math.round(v)===0?"–":esc(fs(v))}</td>`};
    let mx=`<div class="card"><div class="shead"><h3>Variance by entity and block</h3><span class="small">Tap an entity to open it</span></div><div class="tw"><table class="rcx"><thead><tr><th class="lab">Entity</th>${cols.map(k=>`<th class="n">${esc(RB_SH[k])}</th>`).join("")}<th class="n">Total</th><th class="c2">Main driver${stale?" (as received)":""}</th></tr></thead><tbody>`;
    for(const e of ALL){const vv=cols.map(k=>{const t=get(e,k);return t.b-t.a});const c=get(e,"close");
      mx+=`<tr data-scope="${e}" style="cursor:pointer"><td class="lab"><b>${rcEN(e)}</b></td>${vv.map((v,i)=>cell(v,cols[i])).join("")}<td class="n"><b class="${dcls(c.b-c.a)}">${esc(fs(c.b-c.a))}</b></td><td class="c2">${showCm?esc(rcCm(R,pfx+":"+e)):""}</td></tr>`}
    mx+=`<tr class="grand"><td class="lab">Group</td>${cols.map(k=>{const t=tot(k);return `<td class="n">${esc(fs(t.b-t.a))}</td>`}).join("")}<td class="n">${esc(fs(cv))}</td><td></td></tr></tbody></table></div></div>`;
    h+=`${wf}${mx}`}else h+=wf;
  // main table
  const hd=`<thead><tr><th class="lab">${G?"Block":"Line"}</th><th class="n">${A}</th><th class="n">${B}</th><th class="n">Var</th><th class="n">Var %</th><th class="c2">Comment${stale?" (as received)":""}</th></tr></thead>`;
  let tb="",TR={a:0,b:0},trDone=0;const TRL=mode==="act"?"Trading cash flow":"Cash flow before intercompany";
  const tog=(k,l,has)=>has?`<button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${!!St.open[k]}" aria-label="Show detail">${St.open[k]?"▾":"▸"}</button>${esc(l)}`:`<span class="sp"></span>${esc(l)}`;
  const kids=(k)=>{let r="";
    if(G){for(const e of ALL){const t=get(e,k);if(Math.abs(t.a)<0.5&&Math.abs(t.b)<0.5)continue;r+=rcRow("kid",rcEN(e),t.a,t.b,rcCm(R,pfx+":"+e+":"+k),{noa:k==="gap"||k==="fx",neu:RB_NEU[k]})}return r}
    if(mode==="act"){const x=R.entities[scope].cats[k];if(!x||!x.sub)return "";
      for(const s of x.sub){const a=rsl(s.fc,ri,rj),b=rsl(s.act,ri,rj);if(Math.abs(a)<0.5&&Math.abs(b)<0.5)continue;r+=rcRow("kid",esc(s.label),a,b,rcCm(R,"act:"+scope+":"+k+":"+s.label))}
      if(x.tx&&x.tx.length){const tx=x.tx.filter(t=>t.w>=ri&&t.w<=rj).slice(0,5);if(tx.length)r+=`<tr class="kid hd"><td class="lab" colspan="6">Largest bank movements</td></tr>`+tx.map(t=>`<tr class="kid tx"><td class="lab" title="${esc(t.t)}">${esc(t.d)} · ${esc(t.t)}</td><td></td><td class="n">${esc(f0(t.a))}</td><td></td><td></td><td></td></tr>`).join("")}
      return r}
    const x=F.entities[scope].cats[k];if(!x||!x.lines)return "";let sa=0,sb=0;
    for(const l of x.lines){if(Math.abs(l.new-l.prev)<RB_MAT)continue;sa+=l.prev;sb+=l.new;r+=rcRow("kid",esc(rcLab(l.label)),l.prev,l.new,rcCm(R,"fcl:"+scope+":"+l.label))}
    const oa=x.prev-sa,ob=x.new-sb;if(Math.abs(oa)>=0.5||Math.abs(ob)>=0.5)r+=rcRow("kid","Other lines (change under 25k each)",oa,ob,"");return r};
  const hasKids=k=>{if(k==="open")return false;if(G)return true;if(mode==="act"){const x=R.entities[scope].cats[k];return !!(x&&((x.sub&&x.sub.length)||(x.tx&&x.tx.length)))}const x=F.entities[scope].cats[k];return full&&!!(x&&x.lines&&x.lines.length)};
  for(const [k,l] of vis){const t=tot(k),key=`rc:${mode}:${scope}:${k}`;
    if(k==="open"){tb+=rcRow("tot","Opening cash",t.a,t.b,rcCm(R,pfx+":"+(G?"GRP":scope)+":open"),{tot:true,neu:1});continue}
    if(!trDone&&(k==="ic"||k==="gap"||k==="fx")){trDone=1;tb+=rcRow("tot",TRL,TR.a,TR.b,"",{tot:true})}
    if(RB_TR.includes(k)){TR.a+=t.a;TR.b+=t.b}
    tb+=rcRow("sec",tog(key,l,hasKids(k)),t.a,t.b,rcCm(R,pfx+":"+(G?"GRP":scope)+":"+k),{noa:k==="gap"||k==="fx",neu:RB_NEU[k]});
    if(St.open[key]&&hasKids(k))tb+=kids(k)}
  if(!trDone)tb+=rcRow("tot",TRL,TR.a,TR.b,"",{tot:true});
  tb+=rcRow("grand","Closing cash",C.a,C.b,"",{tot:true});
  h+=`<div class="card"><div class="shead"><h3>${G?"By block · all entities":"By line · "+esc(ENT[scope])}</h3><span class="small">Signs: + cash in, − cash out, for the entity shown · Var = ${B.toLowerCase()} − ${A.toLowerCase()} · under ${RB_MAT}k greyed · ▸ opens the detail</span></div><div class="tw rcw"><table class="rc2">${hd}<tbody>${tb}</tbody></table></div>
  ${how(null,mode==="act"?`<p><b>Forecast</b> is the ${esc(P[0].label)} model. <b>Actual</b> is the bank tracker: transactions by tracker category, balances at the tracker's daily FX, data to Fri 27 Nov. <b>No bank line</b> is balance movement with no transaction in the list (weekend cut-off, accounts without lines such as TUT HSBC). Var % is against the forecast.</p>`:`<p>Both forecasts on the same dates (weeks of ${esc(dt(F.from))} to ${esc(dt(F.to))}). <b>Opening</b> is the previous forecast's cash at the start of the week of ${esc(dt(F.from))} vs the actual bank balance the new forecast starts from.</p>`)}</div>`;
  if(mode==="fc"&&F&&!noWk){const g=(e,k,q)=>rcF(F,e,k,[q,q]),gs=(k,q)=>rcSum(e=>g(e,k,q),ents);
    const cols=vis.filter(([k])=>k!=="open").map(x=>x[0]).filter(k=>{for(let q=ri;q<=rj;q++){const t=gs(k,q);if(Math.abs(t.b-t.a)>=0.5)return true}return false});
    const cell=(v,k)=>{const m=Math.abs(v)>=RB_MAT;return `<td class="n mx ${m?(RB_NEU[k]?"mxu":v>0?"mxp":"mxn"):"mxz"}">${Math.round(v)===0?"–":esc(fs(v))}</td>`};
    const o=gs("open",ri);let wb=`<tr class="kid"><td class="lab">Opening · week of ${esc(dt(fwk(ri)))}</td><td class="n">${esc(f0(o.a))}</td><td class="n">${esc(f0(o.b))}</td><td class="n"><b class="${dcls(o.b-o.a)}">${Math.round(o.b-o.a)===0?"–":esc(fs(o.b-o.a))}</b></td>${cols.map(()=>"<td></td>").join("")}<td></td></tr>`;
    const T=Object.fromEntries(cols.map(k=>[k,0]));let TT=0;
    for(let q=ri;q<=rj;q++){const c=gs("close",q),vv=cols.map(k=>{const t=gs(k,q);return t.b-t.a});const wv=vv.reduce((a,b)=>a+b,0);cols.forEach((k,i)=>T[k]+=vv[i]);TT+=wv;
      wb+=`<tr><td class="lab">${esc((doc.weekNums&&doc.weekNums[q]?"WK"+doc.weekNums[q]+" · ":"")+dt(fwk(q)))}</td><td class="n">${esc(f0(c.a))}</td><td class="n">${esc(f0(c.b))}</td><td class="n"><b class="${dcls(c.b-c.a)}">${Math.round(c.b-c.a)===0?"–":esc(fs(c.b-c.a))}</b></td>${vv.map((v,i)=>cell(v,cols[i])).join("")}<td class="n"><b>${Math.round(wv)===0?"–":esc(fs(wv))}</b></td></tr>`}
    wb+=`<tr class="grand"><td class="lab">${rj>ri?"All "+(rj-ri+1)+" weeks":"Week"}</td><td class="n">${esc(f0(C.a))}</td><td class="n">${esc(f0(C.b))}</td><td class="n">${esc(fs(cv))}</td>${cols.map(k=>`<td class="n">${Math.round(T[k])===0?"–":esc(fs(T[k]))}</td>`).join("")}<td class="n">${Math.round(TT)===0?"–":esc(fs(TT))}</td></tr>`;
    h+=`<div class="card"><div class="shead"><h3>Change by week · ${G?"all entities":esc(ENT[scope])}</h3><span class="small">Closing cash per week, then how much each block changed in that week (new − previous) · under ${RB_MAT}k greyed</span></div><div class="tw"><table class="rcx rcwk"><thead><tr><th class="lab">Week</th><th class="n">${esc((F.label||"Previous")+" closing")}</th><th class="n">${esc(doc.label+" closing")}</th><th class="n">Change in closing</th>${cols.map(k=>`<th class="n">${esc(RB_SH[k])}</th>`).join("")}<th class="n">Change in the week</th></tr></thead><tbody>${wb}</tbody></table></div>
    <p class="small" style="margin:6px 0 0">Change in closing = opening difference + every week's change up to that week. A change that only moves cash from one week to another shows as + in one week and − in the other.</p></div>`}
  if(R.review)h+=`<p class="small" style="margin:0">${esc(R.by||"")} · ${esc(R.review)}</p>`;
  return h+`</section>`;
}

/* ---------- recommended intercompany transfers (recalculated from the current forecast) ---------- */
const TR_ACC={HTL:"HTL Airwallex USD",ONC:"ONC Airwallex",KGP:"KGP Airwallex USD",BOB:"BOB Airwallex USD",SMO:"HUS Airwallex USD",ILT:"HAP Airwallex AUD",TUT:"TUT Airwallex/HSBC GBP"};
/* Joanna 1 Dec: every entity keeps the entity minimum, except Snuggle Me (SMO), which keeps 250 */
/* an entity closed by a final sweep (ic item src "close", Joanna 7 Dec: once Onco, KG Physio and Boba have no more movements all their cash goes to HTL) has no minimum from that week */
function closedFrom(e){let w=null;for(const i of St.items)if(i.kind==="ic"&&i.src==="close"&&i.from===e&&i.week===St.cur)for(const k of Object.keys(i.pay||{}))if(!w||k<w)w=k;return w}
function entMin(e,iso){const m=+St.settings.entityMin||0;if(iso){const c=closedFrom(e);if(c&&iso>=c)return 0}return e==="SMO"?Math.max(250,m):m}
/* Joanna 7 Dec: Tutti Bambini never sends cash unless she says so (she books it herself in Transfers) */
const NO_DONOR=["TUT"];
function planTransfers(doc,X,n){
  const fc=X.fc,ed=St.entdetail[doc.id]&&St.entdetail[doc.id].entities||{},em=St.settings.entityMin,mc=St.settings.minCash,STEP=50;
  const ents=ENT_ORDER.filter(e=>fc.entities&&fc.entities[e]);
  const base={},after={},floor={},outW={};
  const N=Math.max(n,...ents.map(e=>fc.entities[e].eop.length));
  for(const e of ents){base[e]=fc.entities[e].eop.slice(0,N);after[e]=base[e].slice();
    const c=ed[e]&&ed[e].cats||{};let o=0;for(let i=0;i<n;i++)for(const k in c)if(k!=="ic"&&k!=="one")o+=Math.min(0,c[k][i]||0);
    outW[e]=-o/n;floor[e]=Math.max(entMin(e),Math.ceil(2*outW[e]/STEP)*STEP)}
  const spare=(e,i)=>{let m=Infinity;for(let j=i;j<after[e].length;j++)m=Math.min(m,after[e][j]-floor[e]);return m};
  const shift=(e,i,v)=>{for(let j=i;j<after[e].length;j++)after[e][j]+=v};
  const out=[],gaps=[];
  for(let i=0;i<n;i++)for(const e of ents){
    const pre=after[e][i];if(entMin(e,doc.weeks[i])-pre<=0.5)continue;
    let need=Math.ceil((entMin(e,doc.weeks[i])-pre)/STEP)*STEP;
    const donors=ents.filter(d=>d!==e&&!NO_DONOR.includes(d)&&!trDis(doc,doc.weeks[i],d,e)).map(d=>({d,s:spare(d,i)})).filter(x=>x.s>=STEP).sort((a,b)=>b.s-a.s);
    for(const x of donors){if(need<=0)break;let amt=Math.min(need,Math.floor(x.s/STEP)*STEP);if(amt<STEP)continue;
      const c=ed[x.d]&&ed[x.d].ccy||"USD",fx=ed[x.d]&&ed[x.d].fx||1;
      if(c!=="USD"){const l=Math.ceil(amt/fx/10)*10;if(l*fx<=x.s)amt=l*fx}
      shift(x.d,i,-amt);shift(e,i,amt);
      out.push({w:i,pre,from:x.d,to:e,usd:amt,ccy:c,lc:amt/fx,why:`Without it ${e} closes the week at ${fk(pre)}k. ${x.d} keeps at least ${fk(x.s-amt+floor[x.d])}k in every later week (its floor is ${fk(floor[x.d])}k).`});
      need-=amt}
    /* Joanna 3 Dec: never propose funding; what no entity can cover is shown as a shortfall, and she adds any funding herself */
  }
  /* entities still under the minimum after the transfers: first week short, worst week and how much is missing then */
  for(const e of ents){const a=after[e].slice(0,n);const f=a.findIndex((v,i)=>entMin(e,doc.weeks[i])-v>0.5);if(f<0)continue;let m=f;for(let i=f;i<n;i++)if(entMin(e,doc.weeks[i])>0&&a[i]<a[m])m=i;gaps.push({w:f,e,wm:m,need:entMin(e)-a[m]})}
  // group funding on top of entity funding
  const ga=[];for(let i=0;i<n;i++)ga.push(ents.reduce((s,e)=>s+after[e][i],0));
  const F=out.filter(t=>t.short),last=F.length?Math.max(...F.map(t=>t.w)):-1,fsum=F.reduce((a,t)=>a+t.usd,0);let repay=-1;
  if(fsum)for(let i=last+1;i<after.HTL.length;i++){let ok=true;for(let j=i;j<after.HTL.length;j++)if(after.HTL[j]-fsum<em){ok=false;break}if(ok){repay=i;break}}
  let gm=0;for(let i=1;i<n;i++)if(ga[i]<ga[gm])gm=i;
  let first=-1;for(let i=0;i<n;i++)if(ga[i]<mc){first=i;break}
  // planned sweeps already in the forecast
  const sw=[];for(let i=0;i<n;i++)for(const e of ents)if(e!=="HTL"){const v=ed[e]&&ed[e].cats&&ed[e].cats.ic?ed[e].cats.ic[i]:0;if(Math.abs(v)<0.5)continue;const from=v<0?e:"HTL",to=v<0?"HTL":e,c=ed[from]&&ed[from].ccy||"USD",fx=ed[from]&&ed[from].fx||1;const iso=doc.weeks[i],key="sw|"+from+"|"+to+"|"+iso;sw.push({w:i,iso,key,from,to,usd:Math.abs(v),ccy:c,fx,lc:Math.abs(v)/fx,sweep:true,ov:St.items.find(it=>it.kind==="ic"&&it.week===doc.id&&it.ovr===key)||null})}
  return {out,base,after,ents,em,floor,outW,ga,gm,gfund:Math.max(0,mc-ga[gm]),gfirst:first,sw,repay,gaps}}
/* Joanna 4 Dec: every transfer must be editable. A dismissed recommendation is a note "trx:<week>:<from>:<to>"; a removed forecast sweep is an ic item with ovr=<sweep key> that reverses it (Restore deletes it) */
function trDis(doc,iso,from,to){return note(doc,"trx:"+iso+":"+from+":"+to)==="1"}
const trEnc=t=>encodeURIComponent(JSON.stringify({w:t.iso||t.wIso,from:t.from,to:t.to,ccy:t.ccy,lc:t.lc,usd:t.usd,fx:t.fx,key:t.key}));
const trDec=s=>JSON.parse(decodeURIComponent(s));
const TR_NM={HTL:"HTL",ONC:"Onco (ONC)",KGP:"KG Physio (KGP)",BOB:"Boba (BOB)",SMO:"Snuggle Me (HUS)",ILT:"Il Tutto (HAP)",TUT:"Tutti Bambini (TUT)"};

/* ---------- recommended forecast adjustments from the bank statements (recon/<weekId>.adj, written by Claude) ---------- */
const AD_NM={HTL:"HTL",ONC:"Onco (ONC)",KGP:"KG Physio (KGP)",BOB:"Boba (BOB)",SMO:"Snuggle Me (HUS)",ILT:"Il Tutto (HAP)",TUT:"Tutti Bambini (TUT)"};
function vAdjust(doc,X,n){
  const A=St.recon[doc.id]&&St.recon[doc.id].adj;if(!A)return "";
  const G=St.scope==="GRP",mc=St.settings.minCash,em=St.settings.entityMin,W=doc.weeks,fc=X.fc;
  const all=A.items.filter(x=>G||x.e===St.scope);
  const added=x=>St.items.find(it=>it.src==="bank:"+x.id&&it.week===doc.id),dism=x=>!added(x)&&note(doc,"adjx:"+x.id)==="1";
  const items=all.filter(x=>!added(x)&&!dism(x)),nAdd=all.filter(added).length,nDis=all.filter(dism).length,ed=editable(doc);
  const sgn=v=>(v>0?"+":v<0?"−":"")+fk(Math.abs(v));
  const wsum=x=>x.wk.slice(0,n).reduce((a,b)=>a+b,0);const down=Math.round(items.filter(x=>wsum(x)<0).reduce((a,x)=>a+wsum(x),0)),up=Math.round(items.filter(x=>wsum(x)>0).reduce((a,x)=>a+wsum(x),0));
  const cum=Array(n).fill(0);items.forEach(x=>{let c=0;for(let i=0;i<n;i++){c+=(x.wk[i]||0);cum[i]+=c}});
  const base=G?fc.eop.slice(0,n):(fc.entities[St.scope]?fc.entities[St.scope].eop.slice(0,n):Array(n).fill(0));
  const after=base.map((v,i)=>v+cum[i]),min=G?mc:em;const cumD=Array(n).fill(0);items.forEach(x=>{if(x.wk.slice(0,n).reduce((p,q)=>p+q,0)>=0)return;let c=0;for(let i=0;i<n;i++){c+=(x.wk[i]||0);cumD[i]+=c}});const afterD=base.map((v,i)=>v+cumD[i]);
  const lo=a=>{let m=0;a.forEach((v,i)=>{if(v<a[m])m=i});return m};const lb=lo(base),la=lo(after),ld=lo(afterD);
  let h=`<section id="adjust"><div class="shead"><div><div class="eyebrow">${esc(doc.label)}${G?"":" · "+esc(AD_NM[St.scope]||St.scope)} · from the bank statements · by Claude</div><h2>Recommended forecast adjustments</h2></div><span class="small">USD'000 · 13 weeks</span></div>`;
  const miss=(A.missing||[]).filter(m=>G||m.e===St.scope);
  const missH=miss.length?`<div class="callout"><b>Bank accounts missing from the tracker.</b> These accounts move but have no transactions in the Heroes Cash Flow Tracker, so recommendations for these entities are marked <b>incomplete bank data</b>. Send me their statements from 31 Aug (CSV or Excel) and I will redo them.<ul style="margin:6px 0 0 18px;padding:0">${miss.map(m=>`<li><b>${esc(m.acc)}</b>: ${esc(m.why)}</li>`).join("")}</ul></div>`:"";
  h+=missH;
  const doneH=(nAdd||nDis)?`<p class="small" style="margin:0 0 10px">${nAdd} added to the forecast, ${nDis} dismissed. Both can be undone below.</p>`:"";
  if(!all.length)return h+`<div class="callout info">No adjustments for this entity: the bank movements of the last 13 weeks are in line with its forecast.</div>${okList(A)}</section>`;
  h+=doneH;
  if(items.length)h+=`<div class="trhead">${items.length} line${items.length>1?"s":""} of the forecast ${items.length>1?"do":"does"} not match what the bank has shown in the last 13 weeks (${esc(dty(A.from))} to ${esc(dty(A.to))})${nAdd||nDis?" and are still open":""}. If you take them all, ${G?"group":"the entity's"} cash moves by <b>${esc(sgn(down+up))}k</b> over 13 weeks: ${down?`<b class="neg">${esc(sgn(down))}k</b> of lower collections or higher costs`:"no downside"}${up?` and <b class="pos">${esc(sgn(up))}k</b> of upside`:" and no upside"}. The lowest point goes from <b>${esc(fk(base[lb]))}k</b> (${esc(dt(W[lb]))}) to <b class="${after[la]<min?"neg":""}">${esc(fk(after[la]))}k</b> (${esc(dt(W[la]))})${down&&up?`; taking only the downside, it goes to <b class="${afterD[ld]<min?"neg":""}">${esc(fk(afterD[ld]))}k</b> (${esc(dt(W[ld]))})`:""}.</div>`;
  if(items.length)h+=`<div class="kpis" style="--k:4;margin-bottom:14px">${[["Downside",sgn(down)+"k","neg"],["Upside",sgn(up)+"k","pos"],["Net, 13 weeks",sgn(down+up)+"k",down+up<0?"neg":"pos"],["Low point, downside only",fk(afterD[ld])+"k",afterD[ld]<min?"neg":""]].map(([l,v,k])=>`<div class="kpi"><span class="l">${l}</span><span class="v ${k}">${esc(v)}</span></div>`).join("")}</div>`;
  if(items.length)h+=`<div class="card"><h3>Impact on cash by line, ranked · open recommendations</h3>${hbars(items.map(x=>({t:(AD_NM[x.e]||x.e)+" · "+x.short,v:x.impact})),{signed:true})}
    ${how(null,`<p>Each bar is how much 13-week cash changes if you take that adjustment. Red bars are collections the bank says are lower, or costs the bank says are higher, than the forecast. Green bars are upside. They are ranked by size, biggest first.</p>`)}</div>`;
  h+=`<div class="card"><h3>What to change in the forecast</h3><div class="adjlist">${all.map((x,i)=>{const tag=x.tag;const cls=x.impact<0?"neg":"pos";const ad=added(x),di=dism(x);
    const btns=ad?`<span class="chip pos">Added to the forecast</span>${ed?`<button type="button" class="btn" data-adundo="${esc(x.id)}">Undo</button>`:""}`:di?`<span class="chip">Dismissed</span>${ed?`<button type="button" class="btn" data-adundo="${esc(x.id)}">Undo</button>`:""}`:ed?`<button type="button" class="btn pri" data-adadd="${esc(x.id)}">Add adjustment</button><button type="button" class="btn" data-adx="${esc(x.id)}">Dismiss</button>`:`<span class="small">Read only: open the latest week to add or dismiss.</span>`;
    return `<div class="adjc${ad||di?" done":""}"><div class="adh"><div class="adt"><span class="trtag ${x.impact<0?"dn":"up"}">${i+1} · ${tag}</span>${esc(AD_NM[x.e]||x.e)} · ${esc(x.line)}</div><div class="adi ${cls}">${esc(sgn(x.impact))}k</div></div>
    <div class="adm">${esc(x.sec)} · forecast ${esc(fk(x.fc))}k → proposed ${esc(fk(x.prop))}k · ${esc(x.per)} · confidence <span class="chip ${x.conf==="High"?"pos":x.conf==="Medium"?"warn":""}">${esc(x.conf)}</span>${x.inc?` <span class="chip neg">Incomplete bank data</span>`:""}</div>
    <div class="adw">${esc(x.why)}</div>
    <details><summary class="small">Bank evidence</summary><table class="adev"><tbody>${x.ev.map(r=>`<tr><td>${esc(r.d)}</td><td>${esc(r.cp)}</td><td class="n">${esc(sgn(Math.round(r.v)))}k</td></tr>`).join("")}</tbody></table></details>
    ${x.inc?`<div class="adq inc"><b>Incomplete bank data:</b> ${esc(x.inc)}</div>`:""}<div class="adq"><b>To check:</b> ${esc(x.check)}</div>
    <div class="adb">${btns}</div></div>`}).join("")}</div></div>`;
  const cell=(v,m)=>`<td class="c ${v<0?"cellneg":v<m?"celllow":""}">${esc(fk(v))}</td>`;
  h+=`<div class="card"><h3>${G?"Group":esc(AD_NM[St.scope]||St.scope)} closing cash with the open recommendations</h3><div class="tw rcw"><table class="hm"><thead><tr><th class="lab"></th>${W.slice(0,n).map(d=>`<th class="n${yc(d)}">${yt(d)}${esc(dt(d))}</th>`).join("")}</tr></thead><tbody>
    <tr><td class="lab">Forecast now${nAdd?" (incl. added)":""}</td>${base.map(v=>cell(v,min)).join("")}</tr>
    <tr><td class="lab">Change (cumulative)</td>${cum.map(v=>`<td class="c">${esc(Math.round(v)?sgn(Math.round(v)):"–")}</td>`).join("")}</tr>
    <tr class="grand"><td class="lab">With the open recommendations</td>${after.map(v=>cell(v,min)).join("")}</tr></tbody></table></div>
    <p class="small" style="margin:6px 0 0">Before any new intercompany transfer from the Transfers tab. Red is negative, amber is below the ${esc(fk(min))}k minimum.</p></div>`;
  h+=okList(A);
  return h+`<p class="foot">Source: ${esc(A.basis)}. "Add adjustment" adds it to this week's forecast as an adjustment (Cashflow, Transfers and Summary recalculate); Undo removes it.</p></section>`;
  function okList(A){return `<div class="card"><h3>Checked and fine</h3><ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.55">${A.ok.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>`}
}
async function adAdd(doc,id){const A=St.recon[doc.id]&&St.recon[doc.id].adj;const x=A&&A.items.find(y=>y.id===id);if(!x)return;
  const pay={};doc.weeks.slice(0,13).forEach((w,i)=>{const v=Math.round((x.wk[i]||0)*1000)/1000;if(v)pay[w]=v});
  const it={id:"adj-bank-"+id+"-"+doc.id,week:doc.id,kind:"adj",sec:x.fsec,line:x.lid,label:(AD_NM[x.e]||x.e)+" · "+x.short+" (bank run-rate)",e:x.e,note:"From the bank statements: "+x.per,pay,src:"bank:"+id};
  St.items=St.items.filter(y=>y.id!==it.id).concat([it]);keepScroll(render);
  try{await saveItem(it);toast(`Adjustment ${fs(x.impact)}k added. Cashflow and transfers recalculated.`)}catch(_){St.items=St.items.filter(y=>y.id!==it.id);render();toast("Could not save")}}
/* add or edit a transfer you made or plan (item kind "ic": moves cash between entities, group cash unchanged) */
function trForm(doc,n){const ed=St.trEdit?St.items.find(i=>i.id===St.trEdit&&i.kind==="ic"&&i.week===doc.id):null,pre=!ed&&St.trPre&&St.trPre.doc===doc.id?St.trPre:null,W0=doc.weeks.slice(0,n),E=Object.keys(TR_NM);
  const ew=ed&&(St.trEditW&&(ed.pay||{})[St.trEditW]!==undefined?St.trEditW:Object.keys(ed.pay||{})[0]),w0=ew||(pre&&pre.w),W=w0&&!W0.includes(w0)?W0.concat([w0]):W0;
  const tot=ed?Object.values(ed.pay||{}).reduce((a,x)=>a+(+x||0),0):0,wv=ed?+(ed.pay||{})[ew]||0:0,multi=ed&&Object.keys(ed.pay||{}).length>1;
  const f=ed?{from:ed.from,to:ed.to,w:ew||W[0],ccy:ed.ccy||"USD",amt:f3(ed.ccy&&ed.ccy!=="USD"?(tot?(+ed.lc||0)*wv/tot:0):wv),note:ed.note||""}:pre?{from:pre.from,to:pre.to,w:pre.w,ccy:pre.ccy||"USD",amt:f3(pre.ccy&&pre.ccy!=="USD"?pre.lc:pre.usd),note:pre.note||""}:{from:"HTL",to:"ILT",w:W[0],ccy:"USD",amt:"",note:""};
  const ttl=ed?(multi?"Edit transfer · week of "+dty(ew):"Edit transfer"):pre&&pre.sw?"Change forecast sweep":pre?"Book recommended transfer":"Add a transfer";
  const sub=pre&&pre.sw?`<p class="small" style="margin:0 0 8px">Saving removes the forecast sweep of ${esc(fk(pre.sw.usd))}k (${esc(TR_NM[pre.sw.from])} → ${esc(TR_NM[pre.sw.to])}, week of ${esc(dty(pre.sw.w))}) and books this transfer instead.</p>`:multi?`<p class="small" style="margin:0 0 8px">This transfer runs over ${Object.keys(ed.pay).length} weeks; saving changes only the week of ${esc(dty(ew))} and keeps the others.</p>`:"";
  const sel=(id,opts,v)=>`<select class="f" id="${id}">${opts.map(([k,t])=>`<option value="${esc(k)}"${k===v?" selected":""}>${esc(t)}</option>`).join("")}</select>`;
  return `<div class="card trform"><div class="shead"><h3>${esc(ttl)}</h3><span class="small">It moves cash from one entity to another in every tab and the board Excel; group cash does not change</span></div>${sub}
  <div class="nxg"><label>From${sel("tr-from",E.map(e=>[e,TR_NM[e]]),f.from)}</label><label>To${sel("tr-to",E.map(e=>[e,TR_NM[e]]),f.to)}</label><label>Week of${sel("tr-w",W.map(w=>[w,dty(w)]),f.w)}</label>
  <label>Currency${sel("tr-ccy",CCYS.map(c=>[c,c]),f.ccy)}</label><label>Amount (thousands, in that currency)<input class="f" id="tr-amt" type="number" step="any" min="0" value="${esc(String(f.amt))}" style="width:130px"></label><label style="grid-column:span 2">Note<input class="f" id="tr-note" type="text" value="${esc(f.note)}" placeholder="e.g. sent by Joanna, IC loan"></label></div>
  <p class="small" style="margin:8px 0">Amounts in EUR, GBP or AUD are converted to USD at this week's rate (${CCYS.filter(c=>c!=="USD").map(c=>c+" "+fxOf(c)).join(", ")}).${ed&&ed.ccy&&ed.ccy!=="USD"?" Now: "+esc(ed.ccy)+" "+esc(fk(+ed.lc||0))+"k = USD "+esc(fk(Object.values(ed.pay||{}).reduce((a,x)=>a+(+x||0),0)))+"k.":""}</p>
  <button type="button" class="btn pri" data-tradd="1" style="width:auto;display:inline-flex;align-self:flex-start">${ed||pre?"Save transfer":"Add transfer"}</button>${ed||pre?` <button type="button" class="btn" data-trcancel="1" style="width:auto;display:inline-flex;align-self:flex-start">Cancel</button>`:""}</div>`}
function vTransfers(doc,X,n){
  const P=planTransfers(doc,X,n),fc=X.fc,mc=St.settings.minCash,em=P.em,W=doc.weeks;
  const T=P.out.filter(t=>!t.short),F=P.out.filter(t=>t.short),efund=F.reduce((a,t)=>a+t.usd,0),gx=Math.ceil(P.gfund/50)*50;
  const money=t=>t.ccy==="USD"?"USD "+fk(t.usd*1000):t.ccy+" "+fk(Math.round(t.lc)*1000);
  const BK=itemsOf(doc,"ic").filter(it=>!it.ovr).flatMap(it=>{const tot=Object.values(it.pay||{}).reduce((a,x)=>a+(+x||0),0);return Object.entries(it.pay||{}).map(([iso,v])=>({w:doc.weeks.indexOf(iso),iso,from:it.from,to:it.to,usd:+v,ccy:it.ccy||"USD",lc:it.lc&&tot?(+it.lc)*(+v)/tot:+v,booked:true,id:it.id,note:it.note}))}).filter(t=>t.w>=0&&t.w<n);
  const swOn=P.sw.filter(t=>!t.ov),swOff=P.sw.filter(t=>t.ov),ED=editable(doc),SWK=new Set(P.sw.map(t=>t.key));
  /* a removal whose sweep is no longer in the forecast still moves cash: show it as a booked line so it can be removed */
  itemsOf(doc,"ic").filter(it=>it.ovr&&!SWK.has(it.ovr)).forEach(it=>Object.entries(it.pay||{}).forEach(([iso,v])=>{const w=doc.weeks.indexOf(iso);if(w>=0&&w<n)BK.push({w,iso,from:it.from,to:it.to,usd:+v,ccy:it.ccy||"USD",lc:+it.lc||+v,booked:true,id:it.id,note:"Reverses a forecast sweep that is no longer in the forecast"})}));
  const DIS=Object.entries(St.notes[doc.id]||{}).filter(([k,v])=>k.indexOf("trx:")===0&&v==="1").map(([k])=>{const [,iso,from,to]=k.split(":");return {k,iso,from,to}});
  const weeks=[...new Set(P.out.map(t=>t.w).concat(P.sw.map(t=>t.w),BK.map(t=>t.w)))].sort((a,b)=>a-b);
  const swT=swOn.reduce((a,t)=>a+t.usd,0);
  let h=`<section id="transfers"><div class="shead"><div><div class="eyebrow">${esc(doc.label)} · updates with the forecast</div><h2>Cash transfers · what to do</h2></div></div>`;
  h+=`<div class="trhead">All intercompany transfers for the next ${n} weeks: ${BK.length?`<b>${BK.length} already made</b> (${esc(fk(BK.reduce((a,t)=>a+t.usd,0)))}k), `:""}<b>${swOn.length} already in your forecast</b> (${esc(fk(swT))}k of month-end sweeps${swOff.length?`; ${swOff.length} removed by you`:""}) and <b>${T.length} new recommended</b> (${esc(fk(T.reduce((a,t)=>a+t.usd,0)))}k). No funding is proposed here: only what you add in the Funding tab or switch on in Potential uplift counts.${P.gaps.length||P.gfund>0.5?"":` With them every entity stays at or above ${esc(fk(em))}k and the group above ${esc(fk(mc))}k.`}</div>`;
  if(P.gaps.length||P.gfund>0.5)h+=`<div class="callout">${P.gaps.length?`Even after these transfers, ${P.gaps.map(g=>`<b>${esc(TR_NM[g.e])}</b> falls below ${esc(fk(em))}k from the week of ${esc(dt(W[g.w]))}; its worst week is ${esc(dt(W[g.wm]))}`).join("; ")}. No other entity has cash above its floor to cover it. `:""}${P.gfund>0.5?`The group is under the ${esc(fk(mc))}k minimum in the week of ${esc(dt(W[P.gm]))}. `:""}Add funding yourself in the Funding tab if you decide to.</div>`;
  if(editable(doc))h+=trForm(doc,n);
  if(ED&&St.trLast&&St.trLast.doc===doc.id)h+=`<div class="callout info">You removed <b>${esc(St.trLast.it.label||"a transfer")}</b>${St.trLast.iso?" for the week of "+esc(dty(St.trLast.iso)):""}. <button type="button" class="lnk" data-trundo="1">Undo</button></div>`;
  h+=`<div class="card"><h3>Action plan</h3><div class="trplan">`;
  for(const w of weeks){const acts=BK.filter(t=>t.w===w).concat(P.sw.filter(t=>t.w===w),P.out.filter(t=>t.w===w)),first=P.out.find(t=>t.w===w);
    const pre=first?fk(first.pre):"",wk49=doc.id==="2026-11-30";
    h+=`<div class="trw${w===0?" now":""}"><div class="trd"><span>${w===0?"This week":"Week of"}</span><b>${esc(dt(W[w]))}</b></div><div class="tra">`;
    for(const t of acts){
      if(t.short)continue;/* Joanna 8 Dec: never say how much we need */
      if(false)h+=`<div class="trl fund"><div class="trm"><span class="trtag new">New</span> Fund <b>HTL</b> with <b>${esc(fk(t.usd))}k USD</b></div><div class="trs">FXPC drawdown, HSBC loan bonds or delay payments · no entity has spare cash left${acts.some(x=>!x.sweep&&!x.short)?" after the transfers above":" this week"}</div></div>`;
      else{const off=t.sweep&&t.ov,lnk=(a,v,txt)=>` · <button type="button" class="lnk" ${a}="${esc(v)}">${txt}</button>`;
        const fut=t.booked&&t.w>0,odiff=off?Object.values(t.ov.pay||{}).reduce((a,x)=>a+(+x||0),0)-t.usd:0;const btn=!ED?"":t.booked?lnk("data-tred",t.id+"|"+t.iso,"Edit")+lnk("data-trdel",t.id+"|"+t.iso,"Remove"):off?lnk("data-del",t.ov.id,"Restore"):t.sweep?lnk("data-trsw",trEnc(t),"Edit")+lnk("data-trswx",trEnc(t),"Remove"):lnk("data-trbook",trEnc({...t,iso:W[t.w]}),"Book")+lnk("data-trpre",trEnc({...t,iso:W[t.w]}),"Edit")+lnk("data-trdis","trx:"+W[t.w]+":"+t.from+":"+t.to,"Dismiss");
        h+=`<div class="trl${off?" troff":""}"><div class="trm"><span class="trtag ${t.booked?"up":off?"dn":t.sweep?"fc":"new"}">${t.booked?(fut?"Booked":"Done"):off?"Removed":t.sweep?"In forecast":"New"}</span> <span class="trx">${t.booked&&!fut?"Sent":"Send"} <b>${esc(money(t))}</b> from <b>${esc(TR_NM[t.from])}</b> → <b>${esc(TR_NM[t.to])}</b></span></div><div class="trs">≈ ${esc(fk(t.usd))}k USD · ${esc(TR_ACC[t.from])} → ${esc(TR_ACC[t.to])}${off?` · excluded from the forecast: ${esc(TR_NM[t.from])} keeps it and ${esc(TR_NM[t.to])} does not receive it${Math.abs(odiff)>0.5?` (removal booked for ${esc(fk(t.usd+odiff))}k; the sweep is now ${esc(fk(t.usd))}k, so Restore and Remove again)`:""}`:""}${btn}${t.booked&&t.note?` · ${esc(t.note)}`:""}</div></div>`}}
    if(first)h+=`<div class="trwhy">Why: without it ${esc(first.to)} ends the week at <b class="neg">${esc(pre)}k</b>${wk49&&w===2?" (hedge unwind 3,700k)":""}.</div>`;
    h+=`</div></div>`}
  h+=`</div>${DIS.length?`<p class="small" style="margin:10px 0 0"><b>Dismissed recommendations:</b> ${DIS.map(d=>`${esc(TR_NM[d.from]||d.from)} → ${esc(TR_NM[d.to]||d.to)}, week of ${esc(dt(d.iso))}${ED?` · <button type="button" class="lnk" data-trundis="${esc(d.k)}">Restore</button>`:""}`).join("; ")}. While dismissed, that entity is not proposed as the source for that week; the planner covers the need from other entities or later weeks.</p>`:""}${ED?`<p class="small" style="margin:8px 0 0">Every line can be changed: Edit or Remove a transfer you booked, Edit or Remove a forecast sweep (Restore puts it back), and Book, Edit or Dismiss a recommendation. "Booked" means planned for a later week; it shows as "Done" once that week is the current week. Cash, the plan and the board Excel recalculate at once.</p>`:""}</div>`;
  // cash by entity after all transfers
  const cell=(v,min)=>`<td class="c ${v<0?"cellneg":v<min?"celllow":""}">${esc(fk(v))}</td>`;
  const gbf=fc.eop.slice(0,n);
  h+=`<div class="card"><h3>Closing cash by entity after all transfers</h3><p class="small" style="margin:0 0 8px">Includes the forecast sweeps and the new transfers. Funding only what you added in the Funding tab or switched on in Potential uplift. USD'000.</p><div class="tw rcw"><table class="hm"><thead><tr><th class="lab">Entity</th>${W.slice(0,n).map(d=>`<th class="n${yc(d)}">${yt(d)}${esc(dt(d))}</th>`).join("")}</tr></thead><tbody>
  ${P.ents.map(e=>`<tr data-scope="${e}" style="cursor:pointer"><td class="lab"><b>${esc(TR_NM[e])}</b></td>${P.after[e].slice(0,n).map(v=>cell(v,em)).join("")}</tr>`).join("")}
  <tr class="grand"><td class="lab">Group · with the plan</td>${P.ga.map(v=>cell(v,mc)).join("")}</tr>
  <tr><td class="lab">Group · today's forecast</td>${gbf.map(v=>cell(v,mc)).join("")}</tr>
  <tr><td class="lab">HTL · today's forecast</td>${P.base.HTL.slice(0,n).map(v=>cell(v,em)).join("")}</tr></tbody></table></div>
  <div class="legend"><span><i class="sq" style="background:var(--neg-soft);border:1px solid var(--neg)"></i>Negative</span><span><i class="sq" style="background:var(--warn-soft);border:1px solid var(--warn)"></i>Below minimum (entity ${esc(fk(em))}k, group ${esc(fk(mc))}k)</span></div></div>`;
  // details fold
  const row=a=>{let m=0;for(let i=1;i<n;i++)if(a[i]<a[m])m=i;return {m,v:a[m]}};
  let d=`<p>Each week, if an entity would close under ${esc(fk(em))}k, it gets exactly what it is missing that week. The money comes from the entity with the most cash above its floor (the higher of ${esc(fk(em))}k and two weeks of its payments), checked over the whole forecast. What no entity can cover is shown as a shortfall: no funding is proposed, you add it yourself in the Funding tab. Transfers do not change group cash. Not covered: legal form (IC loan or dividend, withholding tax), bank cut-offs, TUT loan-bond covenants.</p>
  <div class="tw"><table class="rc2"><thead><tr><th class="lab">Entity</th><th class="n">Floor</th><th class="n">Lowest today</th><th class="n">Lowest with plan</th><th class="n">Sent / received</th></tr></thead><tbody>${P.ents.map(e=>{const b=row(P.base[e]),a=row(P.after[e]),net=P.after[e][n-1]-P.base[e][n-1];return `<tr><td class="lab">${esc(TR_NM[e])}</td><td class="n">${esc(fk(P.floor[e]))}</td><td class="n">${esc(fk(b.v))} <span class="small">${esc(dt(W[b.m]))}</span></td><td class="n">${esc(fk(a.v))} <span class="small">${esc(dt(W[a.m]))}</span></td><td class="n">${Math.round(net)?esc(fs(net)):"–"}</td></tr>`}).join("")}</tbody></table></div>`;
  h+=how("How this is calculated",d);
  return h+`</section>`}

function vRecon(doc,X,pf,n){
  if(St.recon&&St.recon[doc.id])return vReconD(doc,X,pf,n);
  const fc=X.fc,orc=openingRecon(doc),lr=lineRecon(doc),p=prevOf(doc),e=St.scope;
  let h=`<section id="reconciliation"><div class="shead"><div><div class="eyebrow">Every week${e!=="GRP"?" · "+esc(ENT[e]):""}</div><h2>Reconciliation</h2></div></div>
  <p class="lede">First, what actually happened vs what was forecast for last week. Then, how the new forecast differs from the previous one.</p>`;
  if(e!=="GRP"){const r=orc&&orc.rows.find(x=>x.e===e);const S=scopeData(doc,X,pf);
    h+=`<div class="kpis" style="--k:4"><div class="kpi"><span class="l">Forecast closing cash</span><span class="v">${r?esc(fk(r.prev)):"–"}</span><span class="d">Per the previous forecast</span></div><div class="kpi"><span class="l">Actual cash in bank</span><span class="v">${r?esc(fk(r.real)):"–"}</span><span class="d">Opening balance</span></div><div class="kpi"><span class="l">Difference</span><span class="v ${r?dcls(r.real-r.prev):""}">${r?esc(fs(r.real-r.prev)):"–"}</span><span class="d">${r?cm(doc,"open:"+e,"Explain the difference"):""}</span></div><div class="kpi"><span class="l">Cash at ${n} weeks vs previous</span><span class="v ${S.prev?dcls(S.eop[n-1]-S.prev[n-1]):""}">${S.prev?esc(fs(S.eop[n-1]-S.prev[n-1])):"–"}</span><span class="d">${S.prev?`${esc(fk(S.prev[n-1]))} → ${esc(fk(S.eop[n-1]))}`:"No previous forecast"}</span></div></div>`;
    if(S.prev){Charts.recE2=W=>cashChart2({labels:doc.weeks.slice(0,n).map(dt),eop:S.eop.slice(0,n),prev:S.prev.slice(0,n),min:S.min,minLabel:S.minLabel},W);
      h+=`<div class="card"><h3>How has the ${esc(ENT[e])} forecast changed?</h3><div class="chartwrap" data-chart="recE2"></div><div class="legend"><span><i></i>New forecast</span><span><i class="p"></i>Previous forecast</span></div></div>`}
    h+=`<p class="small" style="margin:0">The line-by-line detail of the change is in the Group view.</p>`;
    return h+`</section>`}
  h+=`<div class="grid1"><div class="card"><h3>1 · Actual vs forecast · last week's close</h3>`;
  if(orc){const tp=orc.rows.reduce((a,b)=>a+b.prev,0),trr=orc.rows.reduce((a,b)=>a+b.real,0);
    h+=`<p class="small" style="margin:0">${esc(orc.source)}</p>
    <div class="tw"><table><thead><tr><th class="lab">Entity</th><th class="n">Forecast</th><th class="n">Actual bank</th><th class="n">Difference</th><th style="min-width:160px"></th><th class="cmt">Explanation</th></tr></thead><tbody>`;
    const mx=Math.max(...orc.rows.map(r=>Math.abs(r.real-r.prev)),1);
    for(const r of orc.rows){const d=r.real-r.prev;h+=`<tr><td class="lab">${esc(ENT[r.e]||r.e)}</td><td class="n">${esc(f0(r.prev))}</td><td class="n">${esc(f0(r.real))}</td><td class="n ${dcls(d)}">${esc(fs(d))}</td><td><span class="ibar"><span class="mid"></span><span class="b" style="${d<0?"right":"left"}:50%;width:${Math.abs(d)/mx*50}%;background:${d<0?"var(--neg)":"var(--pos)"}"></span></span></td><td class="cmt">${cm(doc,"open:"+r.e)}</td></tr>`}
    h+=`<tr class="grand"><td class="lab">Group</td><td class="n">${esc(f0(tp))}</td><td class="n">${esc(f0(trr))}</td><td class="n ${dcls(trr-tp)}">${esc(fs(trr-tp))}</td><td></td><td class="cmt">${cm(doc,"open:total","Summary of the difference")}</td></tr></tbody></table></div>
    ${how(null,`<p>For each entity, the cash the previous forecast expected at the end of last week vs what is actually in the bank today. Green means more cash than expected, red less. A difference is either <b>timing</b> (a receipt or payment landed in another week; it reverses later) or <b>permanent</b> (it will not come back). Write which one in the explanation; it goes into the board version.</p>`)}`;
  }else h+=`<div class="callout">There is no previous forecast to compare the opening balance with.</div>`;
  if(lr){const ls=[];lr.rows.forEach(s=>s.lines.forEach(l=>ls.push({t:l.label,v:l.real-l.prev})));
    h+=`<h3 style="margin-top:6px">Which lines deviated? · week of ${esc(range(lr.week.weekStart))}</h3>${hbars(ls.filter(x=>Math.abs(x.v)>=0.5).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,10),{signed:true})}
    <div class="tw"><table><thead><tr><th class="lab">Line</th><th class="n">Forecast</th><th class="n">Actual</th><th class="n">Difference</th><th class="cmt">Explanation</th></tr></thead><tbody>`;
    let tp=0,trr=0;for(const s of lr.rows){tp+=s.prev;trr+=s.real;const d=s.real-s.prev,k="act:"+s.id,open=St.open[k];
      h+=`<tr class="sec"><td class="lab"><button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${!!open}" aria-label="Show detail">${open?"▾":"▸"}</button>${esc(s.sec)}</td><td class="n">${esc(f0(s.prev))}</td><td class="n">${esc(f0(s.real))}</td><td class="n ${dcls(d)}">${esc(fs(d))}</td><td class="cmt">${cm(doc,k)}</td></tr>`;
      if(open)for(const l of s.lines){const dl=l.real-l.prev;if(Math.abs(l.prev)<0.5&&Math.abs(l.real)<0.5)continue;h+=`<tr class="kid"><td class="lab">${esc(l.label)}</td><td class="n">${esc(f0(l.prev))}</td><td class="n">${esc(f0(l.real))}</td><td class="n ${dcls(dl)}">${esc(fs(dl))}</td><td class="cmt">${cm(doc,"actl:"+l.id)}</td></tr>`}}
    h+=`<tr class="grand"><td class="lab">Net flow for the week</td><td class="n">${esc(f0(tp))}</td><td class="n">${esc(f0(trr))}</td><td class="n ${dcls(trr-tp)}">${esc(fs(trr-tp))}</td><td></td></tr></tbody></table></div>`;
    if(lr.week.actuals.source)h+=`<p class="small" style="margin:0">Actuals: ${esc(lr.week.actuals.source)}</p>`;
  }else{const pw=p?p.weekStart:addDays(doc.weekStart,-7);
    h+=`<div class="callout"><b>Line-by-line actuals for the week of ${esc(range(pw))} are missing.</b> With that week's bank movements (Relay, HSBC and the other accounts) I reconcile here line by line against the forecast. See the Sources tab.</div>`}
  h+=`</div><div class="card"><h3>2 · New vs previous forecast · cash at ${n} weeks</h3>`;
  if(pf){const ld=[];for(const s of fc.sections){const ps=pf.fc.sections.find(x=>x.id===s.id);for(const l of s.lines){const pl=ps&&ps.lines.find(x=>x.id===l.id);const d=sum(l.v,n)-(pl?sum(pl.v,n):0);if(Math.abs(d)>=0.5)ld.push({t:l.label,v:d})}}
    h+=`<p class="small" style="margin:0">Compared with: ${esc(pf.label)}.</p><div class="grid2e"><div><div class="small" style="margin-bottom:6px;font-weight:600">By block</div>${wfHTML(bridge(fc,pf,n))}</div><div><div class="small" style="margin-bottom:6px;font-weight:600">The 10 lines that explain most of the change</div>${hbars(ld.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,10),{signed:true})}</div></div>
    ${how(null,`<p>The left bridge starts at the cash the previous forecast expected at the end of the ${n} weeks and ends at the new forecast. Each bar shows how much one block changed: green means the new forecast has more cash from that block, red less. The first step is the opening difference from part 1. On the right, the ten individual lines with the biggest change. Explain the big ones in the table below; the explanations go to the board.</p>`)}
    <div class="tw"><table><thead><tr><th class="lab">Block · ${n} weeks</th><th class="n">Previous</th><th class="n">New</th><th class="n">Δ</th><th class="cmt">Why it changes</th></tr></thead><tbody>`;
    for(const s of fc.sections){const ps=pf.fc.sections.find(x=>x.id===s.id),a=ps?sum(ps.total,n):0,b=sum(s.total,n),d=b-a,k="fc:"+s.id,open=St.open[k];
      h+=`<tr class="sec"><td class="lab"><button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${!!open}" aria-label="Show detail">${open?"▾":"▸"}</button>${esc(s.label)}</td><td class="n">${esc(f0(a))}</td><td class="n">${esc(f0(b))}</td><td class="n ${dcls(d)}">${esc(fs(d))}</td><td class="cmt">${cm(doc,k)}</td></tr>`;
      if(open)for(const l of s.lines){const pl=ps&&ps.lines.find(x=>x.id===l.id),la=pl?sum(pl.v,n):0,lb=sum(l.v,n),ld2=lb-la;if(Math.abs(la)<0.5&&Math.abs(lb)<0.5)continue;
        h+=`<tr class="kid"><td class="lab">${esc(l.label)}</td><td class="n">${esc(f0(la))}</td><td class="n">${esc(f0(lb))}</td><td class="n ${dcls(ld2)}">${esc(fs(ld2))}</td><td class="cmt">${cm(doc,"fcl:"+s.id+"/"+l.id)}</td></tr>`}}
    const a=sum(pf.fc.net,n),b=sum(fc.net,n);
    h+=`<tr class="grand"><td class="lab">Net flow ${n} weeks</td><td class="n">${esc(f0(a))}</td><td class="n">${esc(f0(b))}</td><td class="n ${dcls(b-a)}">${esc(fs(b-a))}</td><td></td></tr></tbody></table></div>`;
  }else h+=`<div class="callout">This is the first week loaded: there is no previous forecast to compare with yet.</div>`;
  return h+`</div></div></section>`;
}
function wkHead(doc,W){return W.map((w,i)=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}<br><span style="font-weight:400">WK${esc(doc.weekNums?doc.weekNums[i]:"")}</span></th>`).join("")}
function entTable(doc,X,n,e){
  const en=X.fc.entities[e],ed=X.ed&&X.ed[e],em=St.settings.entityMin,W=doc.weeks.slice(0,n);
  if(!ed)return `<div class="callout">The line detail for ${esc(ENT[e])} is not loaded for this week.</div>`;
  const eop=en.eop.slice(0,n),bop=en.bop[0];
  let h=`${editable(doc)?`<p class="small" style="margin:0 0 8px">Open a block (▸) to change any line: <b>Set assumption</b> sets an amount and how often (weekly, every 2 weeks, monthly, quarterly, annual or one-off); click a week to type a value just for that week. <span class="lg man">Typed in for one week</span> <span class="lg rul">From an assumption you set</span> <span class="lg sd" title="Open AR invoices, Open AP bills, Flexport Capital bills, HSBC loan bonds">From actual invoices / bills</span> <span class="lg sf">Forecast / assumption</span></p>`:""}<div class="tw"><table><thead><tr><th class="lab">${esc(ENT[e])}</th>${wkHead(doc,W)}<th class="n tc">Total</th></tr></thead><tbody>`;
  h+=`<tr class="tot"><td class="lab">Opening cash</td>${en.bop.slice(0,n).map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(bop))}</td></tr>`;
  for(const [k,l] of CATS){const v=ed.cats[k];if(!v||!v.slice(0,n).some(x=>Math.abs(x)>=0.5))continue;const lines=(ed.lines&&ed.lines[k])||[];const ok="ent:"+e+":"+k,open=St.open[ok];
    const gsec=X.fc.sections.find(s=>s.id===k),ak=k==="tax"||k==="one"||k==="fund"||k==="ic"||!gsec||!gsec.lines.length?null:k+"/"+gsec.lines[0].id,go=k==="tax"?"taxes":k==="one"?"oneoffs":k==="fund"?"funding":k==="ic"?"transfers":null,ed1=editable(doc);
    const ecell=(x,i)=>ak&&ed1?`<td class="n ed" tabindex="0" data-adj="${esc(ak)}" data-i="${i}" data-e="${esc(e)}" data-cur="${x}" data-lab="${esc(l+" · "+ENT[e])}" title="Adjust">${esc(f0(x))}</td>`:go?`<td class="n go" tabindex="0" data-go="${go}|${i}|${esc(e)}" title="Open the detail of this week">${esc(f0(x))}</td>`:`<td class="n">${esc(f0(x))}</td>`;
    h+=`<tr class="sec"><td class="lab">${lines.length?`<button type="button" class="tog" data-open="${esc(ok)}" aria-expanded="${!!open}" aria-label="Show detail">${open?"▾":"▸"}</button>`:'<span class="sp"></span>'}${esc(l)}</td>${v.slice(0,n).map(ecell).join("")}<td class="n tc">${esc(f0(sum(v,n)))}</td></tr>`;
    if(open){const raw=((St.entdetail[doc.id]||{}).entities||{})[e],rl=raw&&raw.lines&&raw.lines[k]||[],EI=itemsOf(doc,"adj").filter(i=>i.eline&&i.e===e&&i.eline.cat===k);
      const occ={};lines.forEach((ln,ix)=>{const oc=occ[ln.label]=(occ[ln.label]===undefined?0:occ[ln.label]+1),sa=k==="ic"||k==="one"||k==="fund"||k==="int"||ln.scen?null:srcEnt(doc,e,k,ln.label,oc);const isM=ix<rl.length&&rl[ix].label===ln.label&&EL_CATS.has(k)&&!!X.fc.sections.find(z=>z.id===k),mine=isM?EI.filter(i=>elIdx(doc,e,k,i.eline)===ix):[],rule=mine.find(i=>i.mode==="rule"),wset=mine.find(i=>i.mode==="set"),man=new Map(mine.filter(i=>i.mode==="man").map(i=>[i.w,i]));
        if(!isM&&!ln.v.slice(0,n).some(x=>Math.abs(x)>=0.5))return;if(isM&&!ed1&&!mine.length&&!ln.v.slice(0,n).some(x=>Math.abs(x)>=0.5))return;
        const r=rule&&rule.rule,ri0=r?doc.weeks.indexOf(r.start):-1,ri1=r?doc.weeks.indexOf(r.end):-1,key=ELK(e,k,ix);
        const chip=(r?` <span class="rulc" title="Assumption you set">${esc(ruleTxt(r))}</span>`:"")+(wset?` <span class="rulc" title="${esc(wset.note||"")}">${esc(wset.chip||"Weekly values")}</span>`:""),gear=isM&&ed1?` <button type="button" class="lnk elg" data-eln="${esc(key)}" title="Set the assumption for this line: amount and how often">${r?"Change":"Set assumption"}</button>`:"";
        h+=`<tr class="kid${isM?"":" dim"}"><td class="lab">${esc(ln.label)}${chip}${gear}</td>${ln.v.slice(0,n).map((x,i)=>{const w=doc.weeks[i],c0=man.has(w)?" man":r&&i>=ri0&&i<=ri1?" rul":wset&&wset.set&&wset.set[w]!==undefined?" rul":"",c=c0||srcCls(sa,i,x),tp=c0?"":srcTip(sa,i,x);return isM&&ed1&&i<doc.weeks.length?`<td class="n ed${c}" tabindex="0" data-elm="${esc(key+"|"+i)}" data-cur="${x}" title="${man.has(w)?"Typed in for this week: click to change or clear":"Type a value for this week"+(tp?" · "+tp:"")}">${esc(f0(x))}</td>`:`<td class="n${c}"${tp?` title="${tp}"`:""}>${esc(f0(x))}</td>`}).join("")}<td class="n tc">${esc(f0(sum(ln.v,n)))}</td></tr>`})}}
  h+=`<tr class="tot"><td class="lab">Net flow</td>${eop.map((v,i)=>`<td class="n">${esc(f0(v-en.bop[i]))}</td>`).join("")}<td class="n tc">${esc(f0(eop[n-1]-bop))}</td></tr>`;
  h+=`<tr class="grand"><td class="lab">Closing cash</td>${eop.map(v=>`<td class="n ${v<0?"cellneg":v<em?"celllow":""}">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(eop[n-1]))}</td></tr></tbody></table></div>`;
  return h;
}
function vCashflow(doc,X,pf,n){
  const fc=X.fc,W=doc.weeks.slice(0,n),edit=editable(doc);
  if(St.scope!=="GRP"&&fc.entities&&fc.entities[St.scope])return `<section id="cashflow"><div class="shead"><div><div class="eyebrow">Detail · ${esc(ENT[St.scope])}</div><h2>${n}-week cashflow · ${esc(ENT[St.scope])}</h2></div><span class="small">USD'000 · ▸ opens the detail of each block</span></div>${entTable(doc,X,n,St.scope)}${elList(doc,St.scope,editable(doc))}<p class="small" style="margin:0">Open a block and click any week of a line to type a value (orange), or use Set assumption to give the line an amount and a frequency (blue). Each change is listed under Adjustments in the Group view, where it can be removed; one-offs and taxes are changed in their own tabs.</p></section>`;
  const adjs=itemsOf(doc,"adj");const adjCell=new Set();adjs.forEach(a=>Object.keys(a.pay||{}).forEach(k=>adjCell.add(a.sec+"/"+a.line+"@"+k)));
  const row=(cls,label,v,pre,totVal,ed,go,src)=>`<tr class="${cls}"><td class="lab">${pre||""}${esc(label)}</td>${(v||[]).slice(0,n).map((x,i)=>{const key=ed?ed+"@"+doc.weeks[i]:"",tp=srcTip(src,i,x);return `<td class="n${ed&&edit?" ed":""}${go?" go":""}${key&&adjCell.has(key)?" adj":""}${srcCls(src,i,x)}"${ed&&edit?` data-adj="${esc(ed)}" data-i="${i}" title="Adjust${tp?" · "+tp:""}"`:go?` data-go="${go}|${i}" title="Open the detail of this week"`:tp?` title="${tp}"`:""}>${esc(f0(x))}</td>`}).join("")}<td class="n tc">${esc(f0(totVal!==undefined?totVal:sum(v,n)))}</td></tr>`;
  const secs=fc.sections.filter(s=>s.id!=="one"&&s.id!=="fund");
  let h=`<section id="cashflow"><div class="shead"><div><div class="eyebrow">Detail · Group</div><h2>${n}-week cashflow</h2></div><span class="small">USD'000 · ▸ opens by entity${edit?" · tap any amount to adjust it":""}</span></div>${srcOf(doc)?`<p class="small" style="margin:0 0 8px"><span class="lg sd" title="Open AR invoices, Open AP bills, Flexport Capital bills, HSBC loan bonds">From actual invoices / bills</span> <span class="lg sf">Forecast / assumption</span></p>`:""}
  <div class="tw"><table><thead><tr><th class="lab">Line</th>${wkHead(doc,W)}<th class="n tc">Total</th></tr></thead><tbody>`;
  h+=row("tot","Opening cash",fc.bop,"",fc.bop[0]);
  for(const s of secs){
    h+=`<tr class="sec"><td class="lab">${esc(s.label)}</td>${W.map(()=>"<td></td>").join("")}<td class="tc"></td></tr>`;
    for(const l of s.lines){if(!l.v.slice(0,n).some(x=>Math.abs(x)>=0.5)&&!adjs.some(a=>a.sec===s.id&&a.line===l.id))continue;const k="cf:"+s.id+"/"+l.id,has=l.by&&l.by.length>1,open=St.open[k];
      h+=row("",l.label,l.v,has?`<button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${!!open}" aria-label="Show by entity">${open?"▾":"▸"}</button>`:`<span class="sp"></span>`,undefined,s.id==="tax"||l.id==="tim"?null:s.id+"/"+l.id,l.id==="tim"?"timing":s.id==="tax"?"taxes":null,s.id==="tax"||l.id==="tim"?null:srcFc(doc,s.id,l.id));
      if(has&&open)for(const b of l.by)h+=row("kid",ENT[b.e]||b.e,b.v,"",undefined,null,null,s.id==="tax"||l.id==="tim"?null:srcFc(doc,s.id,l.id,b.e))}
    h+=row("tot","Total "+lc(s.label),s.total)}
  h+=row("tot","Operating cash flow (OpFCF)",fc.opfcf);
  const one=fc.sections.find(s=>s.id==="one");if(one)h+=row("tot","One-offs",one.total,"",undefined,null,"oneoffs");
  const fnd=fc.sections.find(s=>s.id==="fund");if(fnd){for(const l of fnd.lines)for(const b of l.by||[])h+=row("kid",(l.id==="upl"?"Potential uplift (included) · ":"Funding · ")+(ENT[b.e]||b.e),b.v,"",undefined,null,"funding");h+=row("tot","Funding (capital injections)",fnd.total,"",undefined,null,"funding")}
  h+=row("tot","Net cash flow",fc.net);
  h+=row("grand","Closing cash",fc.eop,"",fc.eop[n-1]);
  if(pf)h+=row("kid","Closing cash · previous forecast",pf.fc.eop,"",pf.fc.eop[n-1]);
  h+=`</tbody></table></div>`;
  h+=elList(doc,null,edit);
  if(adjs.length||edit){h+=`<div class="card"><div class="shead"><h3>Adjustments made here</h3><span class="small">Taxes and one-offs are changed in their own tabs</span></div>${St.adjLast&&edit?`<p class="small" style="margin:8px 0 0">Removed: ${esc(St.adjLast.label||"a change")} · <button type="button" class="lnk" data-undel="1">Undo</button></p>`:""}`;
    if(!adjs.length)h+=`<p class="small" style="margin:0">No adjustments yet. Tap an amount in the table to change it; the cashflow, the entities and the board version recalculate.</p>`;
    else h+=`<div class="tw"><table><thead><tr><th class="lab">Line</th><th style="text-align:left">Entity</th><th style="text-align:left">Week</th><th class="n">Adjustment</th><th class="cmt">Reason</th><th></th></tr></thead><tbody>${adjs.filter(a=>!a.eline&&a.mode!=="idf").map(a=>Object.entries(a.pay||{}).map(([k,v])=>`<tr><td class="lab">${esc(a.label)}</td><td style="text-align:left">${esc(ENT[a.e]||a.e)}</td><td style="text-align:left">${esc(dt(k))}</td><td class="n ${dcls(v)}">${esc(fs(v))}</td><td class="cmt">${esc(a.note||"")}</td><td>${edit?`<button type="button" class="btn sm danger" data-del="${esc(a.id)}">Remove</button>`:""}</td></tr>`).join("")).join("")}${adjs.filter(a=>a.mode==="idf").map(a=>{const ks=Object.keys(a.pay||{}).sort(),t=ks.reduce((x,k)=>x+(+a.pay[k]||0),0);return `<tr><td class="lab">${esc(a.label)}</td><td style="text-align:left">${esc(ENT[a.e]||a.e)}</td><td style="text-align:left">${ks.length?esc(dt(ks[0]))+(ks.length>1?" to "+esc(dt(ks[ks.length-1])):""):"–"}</td><td class="n ${dcls(t)}">${esc(fs(t))}</td><td class="cmt">Recalculated every week from the financed collections. ${esc(a.note||"")}</td><td>${edit?`<button type="button" class="btn sm danger" data-del="${esc(a.id)}">Remove</button>`:""}</td></tr>`}).join("")}</tbody></table></div>`;
    h+=`</div>`}
  return h+`</section>`;
}
/* mirror of the Consol. FCF sheet: same order, entity sub-rows, Excel subtotal names */
function vConsol(doc,X,pf,n){
  const fc=X.fc,W=doc.weeks.slice(0,n),edit=editable(doc),hl=St.scope!=="GRP"?St.scope:null;
  const adjs=itemsOf(doc,"adj");const adjCell=new Set();adjs.forEach(a=>Object.keys(a.pay||{}).forEach(k=>adjCell.add(a.sec+"/"+a.line+"@"+k)));
  const cells=(v,ed,cls,go)=>(v||[]).slice(0,n).map((x,i)=>{const key=ed?ed+"@"+doc.weeks[i]:"";return `<td class="n${ed&&edit?" ed":""}${!ed&&go?" go":""}${key&&adjCell.has(key)?" adj":""}${cls?" "+cls(x):""}"${ed&&edit?` data-adj="${esc(ed)}" data-i="${i}" title="Adjust"`:go?` data-go="${go}|${i}" title="Open the detail of this week"`:""}>${esc(f0(x))}</td>`}).join("");
  const row=(cls,label,v,o)=>{o=o||{};return `<tr class="${cls}${o.e&&o.e===hl?" hl":""}"><td class="lab">${esc(label)}</td>${cells(v,o.ed,o.cc,o.go)}<td class="n tc">${esc(f0(o.tot!==undefined?o.tot:sum(v,n)))}</td></tr>`};
  const blank=t=>`<tr class="sec"><td class="lab">${esc(t)}</td>${W.map(()=>"<td></td>").join("")}<td class="tc"></td></tr>`;
  const em=St.settings.entityMin,cc=x=>x<0?"cellneg":x<em?"celllow":"";
  let h=`<section id="consol"><div class="shead"><div><div class="eyebrow">Consolidated Cash Flow · 13 Week Cashflow</div><h2>Consolidated cash flow</h2></div>
    <div class="mact"><label class="small chk"><input type="checkbox" data-kids="1"${St.kids?" checked":""}> Show entity rows (- ONC, - KGP…)</label><span class="small">USD'000${edit?" · tap an amount to adjust it":""}</span></div></div>
  <p class="lede">Same layout as the Consol. FCF sheet in your Excel, so you can check line by line. It is live: adjustments, one-offs and taxes changed here flow through.${hl?` Rows for <b>${esc(ENT[hl])}</b> are highlighted.`:""}</p>
  <div class="tw"><table class="cx"><thead><tr><th class="lab">USD'000</th>${wkHead(doc,W)}<th class="n tc">Total</th></tr></thead><tbody>`;
  const ops=fc.sections.filter(s=>s.id!=="one"&&s.id!=="fund"),one=fc.sections.find(s=>s.id==="one"),fnd=fc.sections.find(s=>s.id==="fund");
  for(const s of ops){
    for(const l of s.lines){if(!l.v.slice(0,n).some(x=>Math.abs(x)>=0.5)&&!(l.by||[]).length)continue;
      h+=row("ln",l.label,l.v,{ed:s.id==="tax"||l.id==="__ext"?null:s.id+"/"+l.id,go:s.id==="tax"?"taxes":null});
      if(St.kids&&l.by&&l.by.length)for(const b of l.by)h+=row("kid","- "+b.e,b.v,{e:b.e})}
    h+=row("tot",SEC_XL[s.id]||("Total "+s.label),s.total)}
  h+=row("grand","OpFCF",fc.opfcf);
  if(one){if(one.lines.length>1)for(const l of one.lines)if(l.v.slice(0,n).some(x=>Math.abs(x)>=0.5))h+=row("ln",l.label,l.v,{go:"oneoffs"});h+=row("tot","One-offs",one.total,{go:"oneoffs"})}
  if(fnd){if(St.kids)for(const l of fnd.lines)for(const b of l.by||[])h+=row("kid","- "+b.e+(l.id==="upl"?" (potential uplift)":""),b.v,{e:b.e,go:"funding"});h+=row("tot","Funding (capital injections)",fnd.total,{go:"funding"})}
  h+=row("grand","Total Cash Flow",fc.net);
  if(fc.entities){const trading=["ONC","KGP","BOB","SMO","ILT","TUT"].filter(e=>fc.entities[e]);const fl=e=>flowX(doc,fc,e,n);
    const sub=Z(n).map((_,i)=>trading.reduce((a,e)=>a+(+fl(e)[i]||0),0));
    h+=blank("Consolidated Entity Cash Flow");
    for(const e of trading)h+=row("",e+" · "+ENT[e],fl(e),{e});
    h+=row("tot","OpFCF (trading entities)",sub);
    if(fc.entities.HTL)h+=row("","HTL · "+ENT.HTL,fl("HTL"),{e:"HTL"});
    const cons=sub.map((v,i)=>v+(fc.entities.HTL?+fl("HTL")[i]||0:0));
    h+=row("grand","Consolidated FCF",cons);
    const chk=cons.map((v,i)=>v-fc.net[i]);if(chk.slice(0,n).some(x=>Math.abs(x)>=0.5))h+=row("kid","Check: Consolidated FCF − Total Cash Flow",chk);
    const order=["HTL","KGP","ONC","BOB","SMO","ILT","TUT"].filter(e=>fc.entities[e]);
    h+=blank("BoP Cash");
    for(const e of order)h+=row("",e,fc.entities[e].bop,{e,tot:fc.entities[e].bop[0]});
    h+=row("grand","BoP Cash",fc.bop,{tot:fc.bop[0]});
    h+=blank("EoP Cash");
    for(const e of order)h+=row("",e,fc.entities[e].eop,{e,tot:fc.entities[e].eop[n-1],cc});
    h+=row("grand","EoP Cash",fc.eop,{tot:fc.eop[n-1]});
    if(fc.entities.TUT||fc.entities.ILT){const ex=fc.eop.map((v,i)=>v-(fc.entities.TUT?fc.entities.TUT.eop[i]:0)-(fc.entities.ILT?fc.entities.ILT.eop[i]:0));h+=row("tot","Excl. TUT & ILT (Nexxus Sale)",ex,{tot:ex[n-1]})}
    if(pf)h+=row("kid","EoP Cash · previous forecast",pf.fc.eop,{tot:pf.fc.eop[n-1]})}
  else{h+=row("tot","BoP Cash",fc.bop,{tot:fc.bop[0]});h+=row("grand","EoP Cash",fc.eop,{tot:fc.eop[n-1]})}
  h+=`</tbody></table></div>
  ${how("How this maps to your Excel",`<ul class="gl2"><li>Lines and entity sub-rows (- ONC, - KGP…) follow Consol. FCF. Lines without entity rows in the Excel are shown as one line.</li><li>Subtotals keep the Excel names: Total Collections, Net Trade Payments - POs, Marketing, Trade Payments - Logistics, Total Opex Payments, Total Interest, Total Tax, OpFCF, One-offs, Total Cash Flow.</li><li><b>Consolidated Entity Cash Flow</b> is each entity's cash flow before intercompany, so it adds up to Total Cash Flow.</li><li>BoP and EoP are per entity in USD; red and amber in EoP mark negative and below the ${esc(fk(em))} entity minimum.</li><li>Cells underlined in amber have an adjustment made here (listed in the Cashflow tab).</li></ul>`)}
  </section>`;
  return h;
}

function catColor(cats,c){const i=cats.indexOf(c);return PAL[(i<0?7:i)%PAL.length]}
function xfBar(kind,cats,F,k,n,isTax,WA,ra,rb){
  return `<div class="card xf"><div class="xfr"><input class="f" type="search" id="xf-q-${kind}" data-xfq="${kind}" placeholder="Search ${isTax?"taxes":"one-offs"}: description, entity, note…" value="${esc(F.q)}" aria-label="Search">
    <div class="seg" role="group" aria-label="Type">${[["all","All"],["out","Payments"],["in",isTax?"Refunds":"Receipts"]].map(([v,l])=>`<button type="button" data-xft="${kind}:${v}" class="${F.t===v?"on":""}">${l}</button>`).join("")}</div>
    <div class="rcrg"><label>From<select class="f" data-xfwf="${kind}">${WA.map((w,q)=>`<option value="${q}"${q===ra?" selected":""}>${esc("Week of "+dt(w))}</option>`).join("")}</select></label><label>To<select class="f" data-xfwt="${kind}">${WA.map((w,q)=>`<option value="${q}"${q===rb?" selected":""}>${esc("Week of "+dt(w))}</option>`).join("")}</select></label></div>
    ${F.c.length||F.q||F.t!=="all"||F.w?`<button type="button" class="btn sm" data-xfx="${kind}">Clear filters</button>`:""}<span class="small">${k===n?`${n} items`:`${k} of ${n} items`}</span></div>
    <div class="xfc">${cats.map(c=>`<button type="button" class="xchip${F.c.includes(c)?" on":""}" data-xfc="${kind}" data-c="${esc(c)}" aria-pressed="${F.c.includes(c)}">${esc(c)}</button>`).join("")}</div></div>`}
/* potential uplift: funding that could come in but is NOT in the forecast (items kind "upl"); shown next to the forecast, never added to it */
const LIKS=["High","Medium","Low"],LIKC={High:"pos",Medium:"warn",Low:"neg"};
function upliftCard(doc,S,n,eop,X){const all=itemsOf(doc,"upl").filter(u=>S.grp||u.e===S.e).sort((a,b)=>LIKS.indexOf(a.lik||"Medium")-LIKS.indexOf(b.lik||"Medium")),ups=all.filter(u=>!u.removed),rmv=all.filter(u=>u.removed),edit=editable(doc);if(!all.length&&!edit)return "";
  const rmH=rmv.length?`<div class="uprm"><span class="small">Removed (${rmv.length}): </span>${rmv.map(u=>`<span class="chip">${esc(u.label)} · ${esc(fk(Object.values(u.pay||{}).reduce((a,b)=>a+(+b||0),0)))}${edit?` <button type="button" class="lnk" data-uplrs="${esc(u.id)}">Restore</button>`:""}</span>`).join(" ")}</div>`:"";
  const W=doc.weeks.slice(0,n),v=u=>W.map(w=>+((u.pay||{})[w])||0);
  const path=sel=>{let c=0;const t=W.map((w,i)=>ups.filter(u=>!u.inc&&sel(u)).reduce((a,u)=>a+v(u)[i],0));return eop.map((x,i)=>x+(c+=t[i]))};const nInc=ups.filter(u=>u.inc).length;
  const hm=path(u=>(u.lik||"Medium")!=="Low"),al=path(()=>true),hasLow=ups.some(u=>u.lik==="Low");
  const lo=a=>{let m=0;a.forEach((x,i)=>{if(x<a[m])m=i});return m},m0=lo(eop),m1=lo(hm),m2=lo(al),min=S.min;
  const cell=x=>Math.abs(x)<0.5?`<td class="c"></td>`:`<td class="c"><span class="pill ${x<0?"o":"i"}">${esc(fk(x))}</span></td>`;
  const cc=(x,i,mi)=>`<td class="n${x<0?" neg":""}"${i===mi?' style="font-weight:700"':""}>${esc(f0(x))}</td>`;
  const kpi=(l,a,m)=>`<div class="kpi"><span class="l">${l}</span><span class="v ${a[m]<min?"neg":"pos"}">${esc(fk(a[m]))}</span><span class="d">Low point · week of ${esc(dt(W[m]))}${a===eop?"":" · "+esc(fs(a[m]-eop[m0]))+" vs forecast"}</span></div>`;
  let h=`<div class="card"><div class="shead"><div><h3>Potential uplift</h3><span class="small">Funding that could come in, by likelihood. It stays out of the cashflow unless you include it; an included item goes into Funding in every tab and the board Excel.</span></div>${edit?`<button type="button" class="btn sm" data-newitem="upl">+ Add potential uplift</button>`:""}</div>`;
  if(!ups.length)return h+`<p class="small" style="margin:0">${rmv.length?"All items are removed.":"Nothing added yet."}</p>${rmH}</div>`;
  h+=`<div class="tw"><table class="tl"><thead><tr><th class="lab">Item</th><th>Likelihood</th><th>Cashflow</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>`;
  for(const u of ups){const a=v(u),lk=u.lik||"Medium";const tg=edit?`<button type="button" class="btn sm upi${u.inc?" on":""}" data-uplinc="${esc(u.id)}" aria-pressed="${!!u.inc}" title="${u.inc?"In the cashflow. Click to take it out":"Not in the cashflow. Click to add it"}">${u.inc?"Included · exclude":"Include"}</button> <button type="button" class="btn sm uprmb" data-uplrm="${esc(u.id)}" title="Remove it from the list; you can restore it below" aria-label="Remove ${esc(u.label)}">✕</button>`:`<span class="chip${u.inc?" pos":""}">${u.inc?"Included":"Excluded"}</span>`;
    h+=`<tr class="it${u.inc?" inc":""}"${edit?` data-item="${esc(u.id)}" tabindex="0"`:""}><td class="lab">${esc(u.label)}<br><span class="meta">${esc(ENT[u.e]||u.e)}${u.ccy&&u.lcpay?(()=>{const lv=Object.values(u.lcpay).map(y=>+y||0),pi=lv.filter(y=>y>0).reduce((x,y)=>x+y,0),po=lv.filter(y=>y<0).reduce((x,y)=>x+y,0);return " · "+esc(u.ccy)+" "+(pi&&po?esc(fk(pi))+"k in, "+esc(fk(-po))+"k back":esc(fs(pi+po))+"k")+" at "+esc(String(u.fx))})():""}${u.note?" · "+esc(u.note):""}</span></td><td style="text-align:left"><span class="chip ${LIKC[lk]||""}">${esc(lk)}</span></td><td style="text-align:left">${tg}</td>${a.map(cell).join("")}<td class="n tc">${esc(f0(a.reduce((x,y)=>x+y,0)))}</td></tr>`}
  const hasLowX=ups.some(u=>u.lik==="Low"&&!u.inc),hasHM=ups.some(u=>!u.inc&&(u.lik||"Medium")!=="Low");
  {const tw=W.map((w,i)=>ups.reduce((a,u)=>a+v(u)[i],0));h+=`<tr class="tot"><td class="lab" colspan="3">Total potential uplift</td>${tw.map(x=>`<td class="n">${esc(f0(x))}</td>`).join("")}<td class="n tc">${esc(f0(tw.reduce((a,b)=>a+b,0)))}</td></tr>`}
  /* closing-cash rows: blue = group incl. TUT, amber = group excl. TUT; the "with all uplift" row of each is the one to read */
  const tE=false/* Joanna 8 Dec: no Excl. TUT rows */,tg=x=>`<span class="utg">${x?"Excl. TUT":S.grp?"Group":esc(ENT[St.scope]||St.scope)}</span>`;
  const anyX=ups.some(u=>!u.inc);
  h+=`<tr class="uin"><td class="lab" colspan="3">${tg(0)}Closing cash · forecast${nInc?` (includes ${nInc} item${nInc>1?"s":""} switched on)`:""}</td>${eop.map((x,i)=>cc(x,i,m0)).join("")}<td></td></tr>${anyX?`<tr class="uin ub"><td class="lab" colspan="3">${tg(0)}Closing cash · with all uplift, incl. Low</td>${al.map((x,i)=>cc(x,i,m2)).join("")}<td></td></tr>`:""}`;
  /* group view without Tutti Bambini: its own closing cash and its uplift items come out */
  if(tE){const te=tE.eop.slice(0,n),xt=eop.map((x,i)=>x-(+te[i]||0)),alx=path(u=>u.e!=="TUT").map((x,i)=>x-(+te[i]||0)),mx0=lo(xt),mx2=lo(alx);
    h+=`<tr class="uex ysep"><td class="lab" colspan="3" title="Group closing cash less Tutti Bambini's closing cash; transfers between TUT and the other entities stay in their cash">${tg(1)}Closing cash · forecast</td>${xt.map((x,i)=>cc(x,i,mx0)).join("")}<td></td></tr>${ups.some(u=>!u.inc&&u.e!=="TUT")?`<tr class="uex ub"><td class="lab" colspan="3" title="Group closing cash less Tutti Bambini's closing cash and its uplift items; transfers between TUT and the other entities stay in their cash">${tg(1)}Closing cash · with all uplift, incl. Low</td>${alx.map((x,i)=>cc(x,i,mx2)).join("")}<td></td></tr>`:""}`}
  h+=`</tbody></table></div>`;
  return h+rmH+`</div>`}
/* Funding tab: capital injections and other funding that DO go into the cashflow (items kind "fund") */
const TIM_SEC=[["cobros","Collections"],["pos","POs, FXPC & financing"],["mkt","Marketing"],["log","Logistics & fulfilment"],["opex","Opex & payroll"],["tax","Tax"],["int","Interest"],["one","One-offs"]];
function timDec(it){const f=it.fcw||"",w=it.w||"",E=it.type==="early";return !w?(E?(f?"Forecast left as it is":"Nothing to take out"):f?"Left in wk "+dt(f):"Left out of the cashflow"):w==="x"?(E?"Taken out of wk "+dt(f):"Taken out of wk "+dt(f)):(E?"Taken out of wk ":"Moved to wk ")+dt(w)}
function timEff(it,W){const p=it.pay||{};const ks=Object.keys(p).filter(k=>Math.abs(p[k])>=0.0005).sort();if(!ks.length)return "No change to the cashflow";return ks.map(k=>`${f0(p[k])} wk ${dt(k)}`).join(" · ")}
function vTiming(doc,X,n){const edit=editable(doc),W=doc.weeks.slice(0,n),WA=doc.weeks,G=St.scope==="GRP";
  const all=itemsOf(doc,"tim").filter(i=>G||i.e===St.scope);const SL=Object.fromEntries(TIM_SEC);
  const wkOpt=(sel,extra,pre)=>extra+WA.map(w=>`<option value="${esc(w)}"${sel===w?" selected":""}>${esc((pre||"")+(doc.weekNums?"WK"+doc.weekNums[WA.indexOf(w)]+" · ":"")+dt(w))}</option>`).join("");
  const dec=it=>{const f=it.fcw||"",w=it.w||"";
    const E=it.type==="early",o=`<option value=""${!w?" selected":""}>${E?(f?"Leave the forecast as it is":"Nothing to take out"):f?"Leave it in wk "+esc(dt(f)):"Leave it out of the cashflow"}</option>`+(f?`<option value="x"${w==="x"?" selected":""}>${E?"Take it out of wk "+esc(dt(f)):"Will not happen: take it out"}</option>`:"");
    return edit?`<select class="f" data-timw="${esc(it.id)}" aria-label="Week for ${esc(it.label)}">${wkOpt(w,o,E?"Take it out of ":"Move to ")}</select>`:esc(timDec(it))};
  const net=Z(W.length);for(const it of all)W.forEach((w,i)=>net[i]+=+((it.pay||{})[w])||0);
  const tab=(type,title,sub)=>{const L=all.filter(i=>(i.type||"unpaid")===type);if(!L.length)return `<div class="card"><h3>${title}</h3><p class="small" style="margin:0">Nothing here this week.</p></div>`;
    return `<div class="card"><div class="shead"><h3>${title}</h3><span class="small">${sub}</span></div><div class="tw"><table><thead><tr><th class="lab">Entity</th><th class="lab">Item</th><th class="lab">Block</th><th class="n">Amount</th><th class="lab">In the WK${esc(doc.weekNums?doc.weekNums[0]:"")} forecast</th><th class="lab">Your decision</th><th class="lab">Effect on the cashflow</th>${edit?'<th></th>':''}</tr></thead><tbody>${L.map(it=>`<tr><td class="lab">${esc(ENT[it.e]||it.e)}</td><td class="lab" style="white-space:normal;min-width:220px"><b>${esc(it.label)}</b>${it.note?`<div class="small">${esc(it.note)}</div>`:""}</td><td class="lab">${esc(SL[it.sec]||it.sec)}</td><td class="n ${(+it.amt)<0?"neg":"pos"}">${esc(f0(+it.amt||0))}</td><td class="lab">${it.fcw?"Wk "+esc(dt(it.fcw)):"Not in the forecast"}</td><td class="lab">${dec(it)}</td><td class="lab small" style="white-space:normal;min-width:150px">${esc(timEff(it,W))}</td>${edit?`<td><button type="button" class="btn" data-timdel="${esc(it.id)}" title="Delete this line">Delete</button></td>`:""}</tr>`).join("")}</tbody></table></div></div>`};
  let h=`<section id="timing"><div class="shead"><div><div class="eyebrow">Timing · ${G?"Group":esc(ENT[St.scope])}</div><h2>Timing differences</h2></div></div>
  <p class="small" style="max-width:900px">From the reconciliation of last week: what was in the forecast and has not been paid or received yet, and what was paid or received earlier than the forecast had it. Nothing changes until you choose a week. Pick the week it will happen and the cashflow moves it there (taking it out of the week the forecast had it, if any). Every tab and the Board Excel (Timing sheet) update at once.</p>
  <div class="kpis" style="--k:3"><div class="kpi"><span class="l">Lines</span><span class="v">${all.length}</span><span class="d">${all.filter(i=>i.w).length} with a decision that changes the cashflow</span></div><div class="kpi"><span class="l">Net effect · ${n} weeks</span><span class="v ${sum(net,net.length)<0?"neg":""}">${esc(f0(sum(net,net.length)))}</span><span class="d">A move between two weeks nets to 0; a line that was not in the forecast adds or removes cash</span></div><div class="kpi"><span class="l">Biggest week</span><span class="v">${(()=>{let m=0;net.forEach((v,i)=>{if(Math.abs(v)>Math.abs(net[m]))m=i});return esc(f0(net[m]||0))})()}</span><span class="d">${(()=>{let m=0;net.forEach((v,i)=>{if(Math.abs(v)>Math.abs(net[m]))m=i});return Math.abs(net[m]||0)>=0.5?"Week of "+esc(dty(W[m])):"No change yet"})()}</span></div></div>`;
  h+=tab("unpaid","Not paid or not received yet","Was in last week's forecast and did not happen · choose the week it will happen");
  h+=tab("early","Paid or received earlier than forecast","Already happened · if the forecast still has it later, take it out");
  if(all.some(i=>Object.keys(i.pay||{}).length)){const ents=[...new Set(all.map(i=>i.e))];
    h+=`<div class="card"><h3>Effect by week</h3><div class="tw"><table><thead><tr><th class="lab">Entity</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>${ents.map(e=>{const v=W.map(w=>all.filter(i=>i.e===e).reduce((a,i)=>a+(+((i.pay||{})[w])||0),0));return `<tr><td class="lab">${esc(ENT[e]||e)}</td>${v.map(x=>`<td class="n ${x<0?"neg":""}">${Math.abs(x)<0.5?"":esc(f0(x))}</td>`).join("")}<td class="n tc">${esc(f0(sum(v,v.length)))}</td></tr>`}).join("")}<tr class="grand"><td class="lab">Total</td>${net.map(x=>`<td class="n">${Math.abs(x)<0.5?"":esc(f0(x))}</td>`).join("")}<td class="n tc">${esc(f0(sum(net,net.length)))}</td></tr></tbody></table></div></div>`}
  if(edit)h+=`<div class="card"><h3>Add a timing line</h3><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end">
    <label>Description<input class="f timf" id="tim-l" placeholder="e.g. AMZ Prep invoice not paid"></label>
    <label>Entity<select class="f timf" id="tim-e">${ENT_ORDER.map(e=>`<option${St.scope===e?" selected":""}>${e}</option>`).join("")}</select></label>
    <label>Block<select class="f timf" id="tim-s">${TIM_SEC.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join("")}</select></label>
    <label>Type<select class="f timf" id="tim-t"><option value="unpaid">Not paid / not received yet</option><option value="early">Paid / received earlier</option></select></label>
    <label>Amount USD'000 (+ in, − out)<input class="f timf" id="tim-a" inputmode="decimal" placeholder="-52"></label>
    <label>Week it is in the forecast<select class="f timf" id="tim-f">${wkOpt("",'<option value="">Not in the forecast</option>')}</select></label>
    <button type="button" class="btn pri" data-timadd="1">Add</button></div></div>`;
  return h+`</section>`}
function vFunding(doc,X,n){const edit=editable(doc),G=St.scope==="GRP",W=doc.weeks.slice(0,n);
  const its=fundIts(doc).filter(i=>G||i.e===St.scope);const v=u=>W.map(w=>+((u.pay||{})[w])||0),tot=W.map((w,i)=>its.reduce((a,u)=>a+v(u)[i],0));
  const en=G?null:X.fc.entities&&X.fc.entities[St.scope];const eop=(G?X.fc.eop:en?en.eop:Z(n)).slice(0,n);let c=0;const cum=tot.map(x=>c+=x),before=eop.map((x,i)=>x-cum[i]);
  const min=G?St.settings.minCash:St.settings.entityMin,lo=a=>{let m=0;a.forEach((x,i)=>{if(x<a[m])m=i});return m},m0=lo(before),m1=lo(eop);
  const cc=(x,i,mi)=>`<td class="n ${x<0?"cellneg":x<min?"celllow":""}"${i===mi?' style="font-weight:700"':""}>${esc(f0(x))}</td>`;
  let h=`<section id="funding"><div class="shead"><div><div class="eyebrow">Capital injections · ${G?"Group":esc(ENT[St.scope])}</div><h2>Funding${G?"":" · "+esc(ENT[St.scope])}</h2></div><div class="mact">${edit?`<button type="button" class="btn pri" data-newitem="fund">+ Add funding</button>`:`<span class="small">${ro()?"Read only":"Past weeks are not editable"}</span>`}</div></div>
  <p class="lede">Money you decide to put in: it goes into the cashflow of the entity and week you choose, below one-offs and outside OpFCF, and every tab, the transfers plan and the board Excel include it. Potential uplift (Summary) stays out of the forecast unless you switch it to Include there; included items are listed here too.</p>`;
  h+=`<div class="kpis" style="--k:3"><div class="kpi"><span class="l">Funding · ${n} weeks</span><span class="v ${sum(tot,n)>0?"pos":""}">${esc(fk(sum(tot,n)))}</span><span class="d">${its.length} item${its.length===1?"":"s"}</span></div>
   <div class="kpi"><span class="l">Low point · without funding</span><span class="v ${before[m0]<min?"neg":""}">${esc(fk(before[m0]))}</span><span class="d">Week of ${esc(dt(W[m0]))} · minimum ${esc(fk(min))}</span></div>
   <div class="kpi"><span class="l">Low point · with funding</span><span class="v ${eop[m1]<min?"neg":"pos"}">${esc(fk(eop[m1]))}</span><span class="d">Week of ${esc(dt(W[m1]))}${eop[m1]<min?" · still "+esc(fk(min-eop[m1]))+" short":""}</span></div></div>`;
  h+=`<div class="card" id="funding-items"><div class="shead"><h3>Funding by week</h3><span class="small">${edit?"Tap a row to change or delete it":"Detail of each item"} · USD'000</span></div>`;
  h+=`<div class="tw"><table class="tl"><thead><tr><th class="lab">Item</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>`;
  if(!its.length)h+=`<tr><td class="lab" colspan="${n+2}" style="color:var(--muted)">No funding added yet.${edit?" Use + Add funding to put in an amount, in any currency.":""}</td></tr>`;
  for(const u of its){const a=v(u);h+=`<tr class="it"${edit?` data-item="${esc(u.id)}" tabindex="0"`:""}><td class="lab">${esc(u.label)}<br><span class="meta">${esc(ENT[u.e]||u.e)} · ${esc(u.cat||"")}${u.ccy&&u.lcpay?(()=>{const lv=Object.values(u.lcpay).map(y=>+y||0),pi=lv.filter(y=>y>0).reduce((x,y)=>x+y,0),po=lv.filter(y=>y<0).reduce((x,y)=>x+y,0);return " · "+esc(u.ccy)+" "+(pi&&po?esc(fk(pi))+"k in, "+esc(fk(-po))+"k back":esc(fs(pi+po))+"k")+" at "+esc(String(u.fx))})():""}${u.note?" · "+esc(u.note):""}</span></td>${a.map(x=>Math.abs(x)<0.5?`<td class="c"></td>`:`<td class="c"><span class="pill ${x<0?"o":"i"}">${esc(fk(x))}</span></td>`).join("")}<td class="n tc">${esc(f0(a.reduce((x,y)=>x+y,0)))}</td></tr>`}
  h+=`<tr class="kid"><td class="lab">Closing cash · without funding</td>${before.map((x,i)=>cc(x,i,m0)).join("")}<td></td></tr><tr class="grand"><td class="lab">Closing cash · with funding</td>${eop.map((x,i)=>cc(x,i,m1)).join("")}<td></td></tr></tbody></table></div></div>`;
  if(G||St.scope==="TUT")h+=idfCard(doc,n,edit);
  return h+`</section>`}
/* HSBC ID facility (Joanna 7 Dec): what is owed, what the financed collections repay, what that frees up to draw again, and redraws she types by week */
function idfCard(doc,n,edit){const its=itemsOf(doc,"adj").filter(i=>i.mode==="idf");if(!its.length)return "";let h="";
  for(const it of its){const f=it.idf||{},S=(idfSched(doc,it.id)||[]).slice(0,n),c=f.ccy||"GBP",lim=+f.lim||0,W=S.map(x=>x.w);if(!S.length)continue;
    const fz=x=>Math.abs(x)<0.5?"–":esc(f0(x));const tdr=S.reduce((a,x)=>a+x.draw,0),trp=S.reduce((a,x)=>a+x.repay,0),last=S[S.length-1];
    const fr=S.map((x,i)=>S.slice(0,i+1).reduce((a,y)=>a+y.repay,0));
    const row=(l,a,cls,tot)=>`<tr class="${cls||""}"><td class="lab">${l}</td>${a.join("")}<td class="n tc">${tot===undefined?"":esc(f0(tot))}</td></tr>`;
    h+=`<div class="card" id="idf-${esc(it.id)}"><div class="shead"><h3>HSBC ID facility · ${esc(ENT[it.e]||it.e)}</h3><span class="small">${esc(c)}'000 · cash effect in USD'000</span></div>
    <p class="lede" style="margin:0">Owed now ${esc(c)} ${esc(fk(+f.bal||0))}k. The table works in three steps: what we owe HSBC, how much HSBC will lend, and what we can still draw. A redraw you type comes into ${esc(ENT[it.e]||it.e)}'s cash that week and every tab, the transfers plan and the board Excel include it.</p>
    ${(()=>{const z=S.findIndex(x=>x.close<0.5&&x.draw<0.5),zb=S.findIndex(x=>x.close<0.5);const iz=tdr>0?zb:z;return `<div class="callout info">${iz>=0?`At this forecast the facility is fully repaid in the week of <b>${esc(dt(S[iz].w))}</b>${S[iz].avail!=null?`, and ${esc(c)} ${esc(fk(S[iz].avail))}k can be drawn that week`:""}.`:`At this forecast the facility is not fully repaid within ${n} weeks (${esc(c)} ${esc(fk(last.close))}k still owed in the week of ${esc(dt(last.w))}).`} ${S[0]&&S[0].hasB?"Available to draw follows the borrowing base below. HSBC can still exclude invoices (overdue, disputed, concentration limits).":"Type the eligible invoices at the start below to follow the borrowing base; until then available to draw is limit − owed."}</div>`})()}
    <div class="kpis" style="--k:3"><div class="kpi"><span class="l">Repaid · ${n} weeks</span><span class="v">${esc(c)} ${esc(fk(trp))}k</span><span class="d">${S[0]&&S[0].hasB?"Repaid from collections; what can be drawn follows the borrowing base":"Frees the same amount to draw again"}</span></div>
    <div class="kpi"><span class="l">Redrawn · ${n} weeks</span><span class="v ${tdr>0?"pos":""}">${esc(c)} ${esc(fk(tdr))}k</span><span class="d">${tdr>0?"Typed by you":"None typed yet"}</span></div>
    <div class="kpi"><span class="l">Owed · week of ${esc(dt(last.w))}</span><span class="v">${esc(c)} ${esc(fk(last.close))}k</span><span class="d">${last.avail!=null?"Available to draw "+esc(c)+" "+esc(fk(last.avail))+"k":"No limit set"}</span></div></div>
    ${edit?`<div class="rcrg"><label>Facility limit (${esc(c)}'000)<input class="f" inputmode="decimal" data-idfl="${esc(it.id)}" value="${lim||""}" placeholder="e.g. 950" style="max-width:140px"></label><label>Eligible invoices at the start (${esc(c)}'000)<input class="f" inputmode="decimal" data-idfk="${esc(it.id)}|book" value="${f.book!=null?f.book:""}" placeholder="e.g. 1048" style="max-width:140px"></label><label>Advance rate (%)<input class="f" inputmode="decimal" data-idfk="${esc(it.id)}|adv" value="${f.adv!=null&&f.adv!==""?Math.round(f.adv*1000)/10:80}" style="max-width:90px"></label><span class="small">Limit: Ryan's TUT file, maximum facility ${esc(c)} 950k. Eligible invoices at the start: open invoices of the financed customers not yet due (NetSuite Open AR); overdue ones are left out. New invoices of each customer = its forecast collections one payment term later (Argos and Costco 13 weeks, Dunelm, Shop Direct, Asda 8, Next and Boots 6, Robert Dyas 5, others 4).</span></div>`:""}
    <div class="tw"><table class="tl"><thead><tr><th class="lab">${esc(c)}'000</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>`;
    h+=idfBuild(S,v=>v==null||isNaN(v)?"–":esc(f0(v)),{tc:true,pre:"idff",draws:edit?x=>`<input class="cm" inputmode="decimal" style="min-width:64px;width:72px;text-align:right" data-idfd="${esc(it.id)}|${x.w}" value="${x.draw?Math.round(x.draw*1000)/1000:""}" placeholder="0" aria-label="Redraw week of ${esc(dt(x.w))}">`:null});
    h+=`<tr class="sec"><td class="lab" colspan="${S.length+2}"><b>Cash effect</b></td></tr>`;
    h+=row("Cash effect for "+esc(it.e)+" · USD'000 at "+esc(String(f.fx||1))+" · redraw − repayment",S.map(x=>`<td class="n ${dcls(x.cash)}">${Math.abs(x.cash)<0.5?"–":esc(fs(x.cash))}</td>`),"kid",S.reduce((a,x)=>a+x.cash,0));
    h+=`</tbody></table></div>${IDF_HOW(c,Math.round(((S[0]||{}).adv||0.8)*100),lim)}${S.some(x=>x.avail!=null&&x.avail<-0.5)?`<div class="callout">In the weeks shown in red what is owed is above what can be borrowed (${S[0]&&S[0].hasB?"the lower of the borrowing base and the limit":"the limit"}): HSBC would ask for that part back or refuse a redraw.</div>`:""}</div>`}
  return h}
function vItems(doc,X,n,kind){
  const fc=X.fc,edit=editable(doc),WA=doc.weeks.slice(0,n),isTax=kind==="tax",id=isTax?"taxes":"oneoffs";
  /* date filter: a range of weeks inside the horizon */
  const F=St.xf[kind];const ra=Math.max(0,Math.min(n-1,F.w?+F.w[0]:0)),rb=Math.max(ra,Math.min(n-1,F.w?+F.w[1]:n-1)),W=WA.slice(ra,rb+1),nW=W.length,ranged=!(ra===0&&rb===n-1);
  const wLab=ranged?(nW>1?`weeks of ${dt(W[0])} to ${dt(W[nW-1])}`:`week of ${dt(W[0])}`):`${n} weeks`;
  const catOf=it=>isTax?(ENT[it.e]||it.e):(it.cat||"Other");
  const inH=it=>W.reduce((a,w)=>a+(+((it.pay||{})[w])||0),0);
  /* filters: category chips, text search, payments / receipts */
  const its0=[...itemsOf(doc,kind),...timAs(doc,kind)].filter(i=>St.scope==="GRP"||i.e===St.scope);
  const allCats=[...new Set(its0.map(catOf))].sort();
  const q=F.q.trim().toLowerCase();const tot=it=>Object.values(it.pay||{}).reduce((a,v)=>a+(+v||0),0);
  const its=its0.filter(it=>(!F.c.length||F.c.includes(catOf(it)))&&(!q||[it.label,it.note,it.cat,ENT[it.e],it.e,it.ccy].join(" ").toLowerCase().includes(q))&&(F.t==="all"||(F.t==="out"?inH(it)<0:inH(it)>0))&&(!ranged||W.some(w=>Math.abs(+((it.pay||{})[w])||0)>=0.5))&&(!isTax||WA.some(w=>Math.abs(+((it.pay||{})[w])||0)>=0.005)));/* Joanna 10 Dec: taxes at 0 over the whole horizon are not listed */
  const filtered=!!(F.c.length||q||F.t!=="all");const scoped=St.scope!=="GRP"||filtered;
  const cats=[...new Set(its.map(catOf))];
  const series=cats.map(c=>({name:c,color:catColor(cats,c),v:W.map(w=>its.filter(it=>catOf(it)===c).reduce((a,it)=>a+(+((it.pay||{})[w])||0),0))}));
  const sec=fc.sections.find(s=>s.id===(isTax?"tax":"one"));const secTot=sec?sec.total.slice(ra,rb+1):Z(nW);
  const itemTot=W.map((w,i)=>series.reduce((a,s)=>a+s.v[i],0));const resid=scoped?Z(nW):secTot.map((v,i)=>v-itemTot[i]);const hasRes=resid.some(x=>Math.abs(x)>=0.5);if(scoped)secTot.splice(0,nW,...itemTot);
  if(hasRes)series.push({name:isTax?"VAT in the entity sheets":"Other",color:"var(--c8)",v:resid});
  Charts[id]=Wd=>stackChart({labels:W.map(dt),series,aria:isTax?"Taxes by week":"One-offs by week"},Wd);
  const all=its.map(it=>({it,v:inH(it)})),outs=all.filter(x=>x.v<0).reduce((a,x)=>a+x.v,0),ins=all.filter(x=>x.v>0).reduce((a,x)=>a+x.v,0);
  let bw=0;for(let i=1;i<nW;i++)if(secTot[i]<secTot[bw])bw=i;
  const title=isTax?"Taxes":"One-offs";
  let h=`<section id="${id}"><div class="shead"><div><div class="eyebrow">${isTax?"Tax calendar":"Non-recurring items"} · ${St.scope!=="GRP"?esc(ENT[St.scope]):"Group"}</div><h2>${title}${St.scope!=="GRP"?" · "+esc(ENT[St.scope]):""}</h2></div><div class="mact">${edit?`<button type="button" class="btn pri" data-newitem="${kind}">+ Add ${isTax?"tax payment":"one-off"}</button>`:`<span class="small">${ro()?"Read only":"Past weeks are not editable"}</span>`}</div></div>
  ${xfBar(kind,[...new Set(allCats.concat(F.c))],F,its.length,its0.length,isTax,WA,ra,rb)}<div class="kpis" style="--k:4"><div class="kpi"><span class="l">Net${ranged?" · ":" "}${esc(wLab)}${filtered?" · filtered":""}</span><span class="v ${sum(secTot,nW)<0?"neg":""}">${esc(fk(sum(secTot,nW)))}</span><span class="d">What goes into the cashflow</span></div>
   <div class="kpi"><span class="l">Payments</span><span class="v neg">${esc(fk(outs))}</span><span class="d">${all.filter(x=>x.v<0).length} items</span></div>
   <div class="kpi"><span class="l">${isTax?"Refunds":"Receipts"}</span><span class="v pos">${esc(fk(ins))}</span><span class="d">${all.filter(x=>x.v>0).length} items</span></div>
   <div class="kpi"><span class="l">Heaviest week</span><span class="v">${esc(fk(secTot[bw]))}</span><span class="d">Week of ${esc(dty(W[bw]))}</span></div></div>
  <div class="grid2"><div class="card"><h3>${title} by week</h3><div class="chartwrap" data-chart="${id}"></div><div class="legend">${series.map(s=>`<span><i class="sq" style="background:${s.color}"></i>${esc(s.name)}</span>`).join("")}</div>
    ${how(null,isTax?`<p>Each bar is the tax paid (below zero) or refunded (above zero) in that week, coloured by entity. Tall bars are the weeks to fund in advance; check they are in the bank calendar and whether each amount is confirmed (see the list below).</p>`:`<p>Each bar is the one-offs paid or received that week, coloured by category. These sit below OpFCF: they explain why net cash differs from the operating cash flow. Watch for clusters of fees around deal milestones.</p>`)}</div>
   <div class="card"><h3>${isTax?"By entity":"By category"} · ${esc(wLab)}</h3>${hbars(series.map(s=>({t:s.name,v:sum(s.v,nW),color:s.color,go:cats.includes(s.name)?kind+"|"+s.name:null})).filter(r=>Math.abs(r.v)>=0.5).sort((a,b)=>a.v-b.v),{})}
   ${isTax||St.scope!=="GRP"?"":`<h3 style="margin-top:8px">By entity</h3>${hbars(ENT_ORDER.map(e=>({t:ENT[e],v:its.filter(i=>i.e===e).reduce((a,i)=>a+inH(i),0),go:kind+"|@"+e})).filter(r=>Math.abs(r.v)>=0.5).sort((a,b)=>a.v-b.v),{})}`}</div></div>`;
  if(isTax){
    h+=`<div class="card"><div class="shead"><h3>Calendar by entity</h3><span class="small">The stronger the colour, the bigger the payment</span></div><div class="tw"><table class="hm"><thead><tr><th class="lab">Entity</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>`;
    const mx=Math.max(1,...ENT_ORDER.flatMap(e=>W.map(w=>Math.abs(its.filter(i=>i.e===e).reduce((a,i)=>a+(+((i.pay||{})[w])||0),0)))));
    for(const e of ENT_ORDER){const v=W.map(w=>its.filter(i=>i.e===e).reduce((a,i)=>a+(+((i.pay||{})[w])||0),0));if(!v.some(x=>Math.abs(x)>=0.5))continue;
      h+=`<tr><td class="lab">${esc(ENT[e])}</td>${v.map(x=>Math.abs(x)<0.5?`<td class="c"></td>`:`<td class="c" style="background:color-mix(in srgb,${x<0?"var(--neg)":"var(--pos)"} ${Math.round(12+Math.abs(x)/mx*58)}%,transparent);color:var(--ink)">${esc(fk(x))}</td>`).join("")}<td class="n tc">${esc(f0(sum(v,nW)))}</td></tr>`}
    if(hasRes)h+=`<tr class="kid"><td class="lab">VAT in the entity sheets</td>${resid.map(x=>`<td class="c">${Math.abs(x)<0.5?"":esc(fk(x))}</td>`).join("")}<td class="n tc">${esc(f0(sum(resid,nW)))}</td></tr>`;
    h+=`</tbody></table></div></div>`}
  /* included potential uplift: it enters the cashflow in Funding, so it is listed here for reference and not added to the one-offs totals */
  if(!isTax){const ups=itemsOf(doc,"upl").filter(u=>u.inc&&!u.removed&&(St.scope==="GRP"||u.e===St.scope)).map(u=>({u,v:W.map(w=>+((u.pay||{})[w])||0)})).filter(x=>x.v.some(y=>Math.abs(y)>=0.5));
    if(ups.length)h+=`<div class="card"><div class="shead"><h3>Potential uplift included</h3><span class="small">In the cashflow under Funding, not in the one-offs totals above · ${edit?"tap one to change or exclude it":"detail"}</span></div><div class="tw"><table><thead><tr><th class="lab">Item</th><th class="lab">Entity</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>${ups.map(x=>`<tr${edit?` data-item="${esc(x.u.id)}" tabindex="0" role="button" style="cursor:pointer"`:""}><td class="lab">${esc(x.u.label||"Potential uplift")} <span class="small">${esc(x.u.lik||"")}</span></td><td class="lab">${esc(x.u.e||"")}</td>${x.v.map(v=>`<td class="n ${v<0?"neg":""}">${Math.abs(v)<0.5?"":esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(x.v.reduce((a,v)=>a+v,0)))}</td></tr>`).join("")}</tbody></table></div></div>`}
  const byAmt=F.sort==="amt";const sorted=its.slice().sort((a,b)=>{if(byAmt)return Math.abs(inH(b))-Math.abs(inH(a));const fa=Object.keys(a.pay||{}).sort()[0]||"9",fb=Object.keys(b.pay||{}).sort()[0]||"9";return fa<fb?-1:fa>fb?1:0});
  h+=`<div class="card" id="${id}-items"><div class="shead"><h3>Item by item${F.c.length?" · "+esc(F.c.join(", ")):""}</h3><div class="mact"><div class="seg" role="group" aria-label="Sort"><button type="button" data-xfs="${kind}:date" class="${byAmt?"":"on"}">By date</button><button type="button" data-xfs="${kind}:amt" class="${byAmt?"on":""}">Largest first</button></div><span class="small">${edit?"Tap an item to edit or delete it":"Detail of each item"}</span></div></div>`;
  if(!its.length)h+=`<p class="small" style="margin:0">No items ${ranged?"in the selected weeks":"for this week"}.${hasRes?` The ${esc(fk(sum(resid,nW)))} shown above comes from ${isTax?"VAT and other taxes in the entity sheets":"other lines in the model"}.`:""}</p>`;
  else{h+=`<div class="tw"><table class="tl"><thead><tr><th class="lab">Item</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">${ranged?"Selected weeks":n+" wks"}</th><th class="n">Later</th></tr></thead><tbody>`;
    for(const it of sorted){const after=Object.entries(it.pay||{}).filter(([k])=>doc.weeks.indexOf(k)>rb).reduce((a,[,v])=>a+(+v||0),0);
      h+=`<tr class="it"${it.kind==="tim"?` data-go="timing|0" tabindex="0" title="Moved in the Timing tab: change it there"`:edit?` data-item="${esc(it.id)}" tabindex="0"`:""}><td class="lab"><span class="tagc" style="background:${isTax?"var(--c1)":catColor(cats,catOf(it))}"></span>${esc(it.label)}<br><span class="meta">${esc(ENT[it.e]||it.e)}${isTax?"":" · "+esc(catOf(it))}${it.ccy&&it.lcpay?" · "+esc(it.ccy)+" "+esc(fs(Object.values(it.lcpay).reduce((a,v)=>a+(+v||0),0)))+"k at "+esc(String(it.fx)):""}${isTax?(it.paid?' · <span class="pos">confirmed</span>':' · <span class="neg">not confirmed</span>'):""}${it.note?" · "+esc(it.note):""}</span></td>${W.map(w=>{const v=+((it.pay||{})[w])||0;return `<td class="c">${Math.abs(v)<0.5?"":`<span class="pill ${v<0?"o":"i"}">${esc(fk(v))}</span>`}</td>`}).join("")}<td class="n tc">${esc(f0(inH(it)))}</td><td class="n">${esc(f0(after))}</td></tr>`}
    h+=`<tr class="grand"><td class="lab">Total items</td>${itemTot.map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(sum(itemTot,nW)))}</td><td></td></tr>`;
    if(hasRes)h+=`<tr class="kid"><td class="lab">${isTax?"VAT and other taxes in the entity sheets":"Other"}</td>${resid.map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(sum(resid,nW)))}</td><td></td></tr>`;
    {const oth=isTax?[]:otherExc(doc,kind).filter(it=>(St.scope==="GRP"||it.e===St.scope)&&W.some(w=>Math.abs(+((it.pay||{})[w])||0)>=0.5));
      if(oth.length){h+=`<tr class="sec"><td class="lab" colspan="${nW+3}">Only in other cases · in that case's colour, not in the totals above</td></tr>`;
        for(const it of oth){const k=ocKey(it),bg=EXT[k][1],bd=EXT[k][0],after=Object.entries(it.pay||{}).filter(([kk])=>doc.weeks.indexOf(kk)>rb).reduce((a,[,v])=>a+(+v||0),0);
          h+=`<tr class="it" style="background:${bg};font-style:italic"><td class="lab" style="box-shadow:inset 3px 0 0 ${bd}">${esc(it.label)}<br><span class="meta">${esc(ENT[it.e]||it.e)} · ${esc(it.cat||"Other")} · ${esc(ocTxt(it))}</span></td>${W.map(w=>{const v=+((it.pay||{})[w])||0;return `<td class="c">${Math.abs(v)<0.5?"":esc(fk(v))}</td>`}).join("")}<td class="n tc">${esc(f0(inH(it)))}</td><td class="n">${esc(f0(after))}</td></tr>`}}}
    h+=`</tbody></table></div>`}
  h+=`</div>`;
  if(X.changed){const b=(doc.base&&doc.base[kind])||[];const bm=new Map(b.map(x=>[x.id,x]));const ch=[];
    for(const it of its0){const o=bm.get(it.id);if(!o)ch.push(`Added: <b>${esc(it.label)}</b> (${esc(ENT[it.e]||it.e)})`);else if(JSON.stringify(o.pay)!==JSON.stringify(it.pay)||o.label!==it.label||o.e!==it.e)ch.push(`Changed: <b>${esc(it.label)}</b>`)}
    const allK=itemsOf(doc,kind);for(const o of b)if((St.scope==="GRP"||o.e===St.scope)&&!allK.find(i=>i.id===o.id))ch.push(`Deleted: <b>${esc(o.label)}</b>`);
    if(ch.length)h+=`<div class="callout info"><b>Changes vs the loaded cashflow:</b> ${ch.join(" · ")}</div>`}
  return h+`</section>`;
}
const COL_EN={"ene":"Jan","feb":"Feb","mar":"Mar","abr":"Apr","may":"May","jun":"Jun","jul":"Jul","ago":"Aug","sep":"Sep","oct":"Oct","nov":"Nov","dic":"Dec"};
function colEn(c){return String(c).replace(/[A-Za-zá]+/g,w=>{const k=w.toLowerCase();if(COL_EN[k])return COL_EN[k];return w})}
function vMonthly(){
  const ms=St.months;if(!ms.length)return `<section id="monthly"><div class="shead"><div><div class="eyebrow">Every month</div><h2>Month-end close</h2></div></div><div class="callout info">Each month send me the balance sheet (BS Detail) and the month's exceptionals and I build the cash bridge, working capital, P&L exceptionals to cash and the CF Mapping here.</div></section>`;
  if(!St.mid||!ms.find(m=>m.id===St.mid))St.mid=ms[0].id;const m=ms.find(x=>x.id===St.mid);
  const mlabel=x=>/^[\x00-\x7F]*$/.test(x.label||"")?x.label:(()=>{const [y,mm]=x.id.split("-");return ["January","February","March","April","May","June","July","August","September","October","November","December"][+mm-1]+" "+y+" close"})();
  let h=`<section id="monthly"><div class="shead"><div><div class="eyebrow">${esc(m.fy||"")} · source: balance sheet and P&L</div><h2>Month-end close · ${esc(mlabel(m))}</h2></div>${ms.length>1?`<div class="seg" role="group" aria-label="Close">${ms.map(x=>`<button type="button" data-mid="${esc(x.id)}" class="${x.id===m.id?"on":""}">${esc(mlabel(x))}</button>`).join("")}</div>`:""}</div>
  ${St.scope!=="GRP"?`<div class="callout">The month-end close is kept at group level; what you see here is the consolidated view.</div>`:""}<div class="callout info">Each month you send me the balance sheet (BS Detail) and the exceptionals and I update this close. Every close stays saved as history.</div>
  <div class="seg" role="tablist" aria-label="View">${[["bridge","Cash bridge"],["wc","Working capital"],["exc","P&L exceptionals → cash"],["map","CF Mapping"]].map(([k,l])=>`<button type="button" data-msub="${k}" class="${St.msub===k?"on":""}">${l}</button>`).join("")}</div>`;
  const tbl=(cols,rows,opt)=>{opt=opt||{};return `<div class="tw"><table><thead><tr><th class="lab">USD'000</th>${cols.map((c,i)=>`<th class="n${opt.tc&&opt.tc.includes(i)?" tc":""}">${esc(colEn(c))}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr class="${r.b?"tot":""}${r.cls?" "+r.cls:""}"><td class="lab">${esc(r.label)}</td>${r.v.map((v,i)=>`<td class="n${opt.tc&&opt.tc.includes(i)?" tc":""}">${esc(f0(v))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`};
  if(St.msub==="bridge"&&m.bridge){const B=bridgeLive(m),cols=B.cols;const ci=Math.min(St.mcol,cols.length-1);
    const rs=B.rows;const start=rs.find(r=>/^Starting/.test(r.label)),endC=rs.find(r=>/Calc/.test(r.label)),endR=rs.find(r=>/Reported/.test(r.label)),un=rs.find(r=>/Unreconciled/.test(r.label));
    const mid=rs.filter(r=>r!==start&&r!==endC&&r!==endR&&r!==un);
    const st=[{t:"Starting cash",v:start.v[ci],tot:true}];mid.forEach(r=>{if(Math.abs(r.v[ci])>=0.5)st.push({t:r.label,v:r.v[ci]})});
    /* Joanna 8 Dec: a total (calculated ending cash), then the difference to the reported ending cash */
    const acc=st.reduce((a,s,i)=>i?a+s.v:s.v,0),rep=(endR||endC).v[ci],diff=rep-acc;st.push({t:"Calculated ending cash",v:acc,tot:true});
    if(Math.abs(diff)>=0.5)st.push({t:"Difference vs reported cash (not explained)",v:diff});st.push({t:"Ending cash (reported)",v:rep,tot:true});
    h+=`<div class="card"><div class="shead"><h3>Where cash came from and where it went</h3><div class="seg" role="group" aria-label="Period">${cols.map((c,i)=>`<button type="button" data-mcol="${i}" class="${i===ci?"on":""}">${esc(colEn(c))}</button>`).join("")}</div></div>${wfHTML(st)}<p class="small" style="margin:0">${esc(m.fcnote||"Actuals to October; November and December are forecast.")}</p>
      ${how(null,`<p>Starts at cash at the beginning of the period and walks to cash at the end. EBITDA generation is the cash the business makes; the bars after it are where that cash went (working capital, debt, exceptionals, tax, interest). Pick the period with the buttons. If <b>Unreconciled</b> appears, the balance sheet movements do not explain all the cash: that needs a look.</p>`)}</div>`;
    h+=deferCard(B);
    if(m.notes&&m.notes.length)h+=`<div class="callout warn"><b>To check before closing</b><ul style="margin:6px 0 0 18px;padding:0">${m.notes.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`;
    h+=tbl(cols,rs.map(r=>({label:r.label,v:r.v,b:r===start||r===endC||r===endR||r.defer,cls:r===endR?"grand":r.defer?"hl":""})),{tc:[7,9]});
    if(m.tf)h+=`<div class="card"><h3>Trade finance · month-end balance</h3>${tbl(m.tf.cols,m.tf.rows.map(r=>({label:r.label,v:r.v,b:r.label==="TOTAL"})))}</div>`;
  }
  if(St.msub==="wc"&&m.wc){const rows=m.wc.rows;const tot=rows.find(r=>/^CHANGE IN NET WORKING/.test(r.label));
    if(tot){const mcols=m.wc.cols.slice(0,-1).map(colEn);Charts.wc=W=>stackChart({labels:mcols,series:rows.filter(r=>r.b&&r!==tot).map((r,i)=>({name:r.label,color:PAL[i%PAL.length],v:r.v.slice(0,mcols.length)})),aria:"Change in working capital by month",ext:false},W);
      h+=`<div class="card"><h3>Change in working capital by month</h3><div class="chartwrap" data-chart="wc"></div><div class="legend">${rows.filter(r=>r.b&&r!==tot).map((r,i)=>`<span><i class="sq" style="background:${PAL[i%PAL.length]}"></i>${esc(r.label[0]+r.label.slice(1).toLowerCase())}</span>`).join("")}</div>
      ${how(null,`<p>Positive releases cash, negative absorbs it. Each colour is one working capital block. Stock building up before peak season, or payables being paid down, show as negative bars; collecting receivables shows as positive.</p>`)}</div>`}
    h+=tbl(m.wc.cols,rows.map(r=>({label:r.label,v:r.v,b:r.b,cls:r===tot?"grand":""})),{tc:[m.wc.cols.length-1]});
  }
  if(St.msub==="exc"&&m.excpl){if(m.bridge)h+=deferCard(bridgeLive(m));const rows=m.excpl.rows.filter(r=>r.v.some(x=>Math.abs(x)>=0.5));const tot=rows.find(r=>/^Total/.test(r.label));const cats=rows.filter(r=>r!==tot);
    const ytd=cats.map(r=>({t:r.label,v:-r.v[10]})).filter(r=>Math.abs(r.v)>=0.5).sort((a,b)=>a.v-b.v);
    h+=`<div class="grid2e"><div class="card"><h3>P&L exceptionals · January to October</h3>${hbars(ytd.slice(0,12),{})}</div><div class="card"><h3>From P&L to cash paid</h3>${m.excadj?wfHTML((()=>{const r=m.excadj.rows;const pl=r.find(x=>/per P&L/.test(x.label)),wc=r.find(x=>/^Total working/.test(x.label));if(!pl||!wc)return [];const p=-pl.v[10],w=wc.v[10];return [{t:"Cost in P&L",v:p,tot:true},{t:"Accrued, not paid",v:w},{t:"Paid in cash",v:p+w,tot:true}]})()):""}<p class="small" style="margin:0">January to October. What is accrued and not yet paid reduces the cash outflow of the period, and will be paid later.</p></div></div>`;
    h+=`<h3>P&L by category</h3>`+tbl(m.excpl.cols,rows.map(r=>({label:r.label,v:r.v,cls:r===tot?"grand":""})),{tc:[10]});
    if(m.excadj)h+=`<h3>Adjustments from P&L to cash</h3>`+tbl(m.excadj.cols,m.excadj.rows.filter(r=>r.v.some(x=>Math.abs(x)>=0.5)).map(r=>({label:r.label,v:r.v,b:/^Total|^Exceptionals paid/.test(r.label)})),{tc:[10]});
    if(m.tariff)h+=`<h3>Tariff refunds (IEEPA)</h3>`+tbl(m.tariff.cols,m.tariff.rows.filter(r=>r.v.some(x=>Math.abs(x)>=0.5)).map(r=>({label:r.label,v:r.v,b:/^Total|EBITDA/.test(r.label)})),{tc:[10]});
  }
  if(St.msub==="map"&&m.cfmap){const M=m.cfmap;const groups={};M.rows.forEach(r=>{(groups[r.cf]=groups[r.cf]||[]).push(r)});
    h+=`<p class="lede">Each balance sheet and P&L account is mapped to a line of the cash bridge. The month's movement is the change in balance times the sign.</p><div class="tw"><table><thead><tr><th class="lab">Cash line · balance sheet account</th><th class="n">Sign</th>${M.mvCols.map(c=>`<th class="n">${esc(colEn(c))}</th>`).join("")}<th class="n tc">Jan–Oct</th></tr></thead><tbody>`;
    for(const [cf,rs] of Object.entries(groups)){const k="map:"+cf,open=St.open[k];const t=M.mvCols.map((_,i)=>rs.reduce((a,r)=>a+(r.mv[i]||0),0));
      h+=`<tr class="sec"><td class="lab"><button type="button" class="tog" data-open="${esc(k)}" aria-expanded="${!!open}" aria-label="Show accounts">${open?"▾":"▸"}</button>${esc(cf)} <span class="meta">${rs.length} account${rs.length>1?"s":""}</span></td><td></td>${t.map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(t.reduce((a,b)=>a+b,0)))}</td></tr>`;
      if(open)for(const r of rs)h+=`<tr class="kid"><td class="lab">${esc(r.bs)}</td><td class="n">${r.sign>0?"+":"−"}</td>${r.mv.map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(r.mv.reduce((a,b)=>a+b,0)))}</td></tr>`}
    if(M.check)h+=`<tr class="grand"><td class="lab">Check: movements less change in cash</td><td></td>${M.check.map(v=>`<td class="n">${esc(f0(v))}</td>`).join("")}<td class="n tc">${esc(f0(M.check.reduce((a,b)=>a+b,0)))}</td></tr>`;
    h+=`</tbody></table></div><p class="small" style="margin:0">The check equals the exceptionals accrued and not paid in the month.</p>`;
  }
  return h+`<p class="foot">Source: ${esc(m.source||"")}${m.updatedAt?" · updated "+esc(m.updatedAt):""}</p></section>`;
}
const NX_EN={"Contraprestación recibida":"Consideration received in the week","Comisiones y asesores":"Deal fees and advisers paid in the week","Ahorro nómina Amazon en HTL":"Amazon payroll saved in HTL","Caja que se va con KG Physio":"Cash going with KG Physio","Neto de la operación":"Net deal cash in the week"};
/* Nexxus deal: built live from the dashboard. Proceeds and deal fees are the One-off items (categories "Nexxus proceeds" and "Sanlucar fees"),
   the Amazon payroll saving is the HTL model line plus any adjustment made to it. Every edit here is the same item/adjustment the cashflow uses. */
const NX_PAY="Payroll - Amazon (goes with the sale)";
function nxData(doc,n){const W=doc.weeks.slice(0,n),nx=doc.nexxus||{rows:[]};
  const its=itemsOf(doc,"exc").filter(i=>!i.removed);const iv=it=>W.map(w=>+((it.pay||{})[w])||0);
  const grp=(cat,lab,k)=>{const L=its.filter(i=>(i.cat||"Other")===cat).sort((x,y)=>(Object.keys(x.pay||{}).sort()[0]||"9")<(Object.keys(y.pay||{}).sort()[0]||"9")?-1:1);return {k,lab,cat,kids:L.map(it=>({it,v:iv(it)})),v:W.map((_,j)=>L.reduce((a,it)=>a+(+((it.pay||{})[W[j]])||0),0))}};
  const ed=St.entdetail[doc.id],hl=ed&&ed.entities&&ed.entities.HTL&&ed.entities.HTL.lines&&ed.entities.HTL.lines.opex||[];const ml=hl.find(l=>l.label===NX_PAY);
  const adj=itemsOf(doc,"adj").filter(i=>i.sec==="opex"&&((i.line==="payroll"&&(i.label||"").startsWith(NX_PAY))||(i.eline&&i.e==="HTL"&&i.eline.label===NX_PAY)));
  const pv=W.map((w,j)=>(ml?+ml.v[j]||0:0)+adj.reduce((a,i)=>a+(+((i.pay||{})[w])||0),0));
  const kg=nx.rows.find(r=>r.label==="Caja que se va con KG Physio");const kv=kg?W.map((_,j)=>+kg.v[j]||0):Z(n);
  const rows=[grp("Nexxus proceeds","Consideration received","pr"),grp("Sanlucar fees","Deal fees and advisers","fe"),{k:"pa",lab:"Amazon payroll saved in HTL",v:pv,model:!!ml,adj:adj.length,after:pv.some(x=>Math.abs(x)>=0.5)?null:(()=>{const j=ml?ml.v.findIndex(x=>Math.abs(+x||0)>=0.5):-1;return j>=n?doc.weeks[j]:null})()},...(kv.some(x=>Math.abs(x)>=0.5)?[{k:"kg",lab:"Cash going with KG Physio",v:kv,static:true}]:[])];
  const net=W.map((_,j)=>rows.reduce((a,r)=>a+r.v[j],0));return {W,rows,net,cons:nx.consideration}}
/* Nexxus deal terms: the proceeds items are generated from a few terms (payments on a date, equal instalments, holdback) that Joanna edits in the Nexxus tab.
   The terms are stored on each generated item (field nxt), so the items stay the only source the cashflow reads. */
/* the proceeds items of this week's doc, per entity: [schedule item, holdback item, ...extras]; missing ones get new ids */
function nxIds(doc,ents){const its=itemsOf(doc,"exc").filter(i=>(i.cat||"")==="Nexxus proceeds");const fw=i=>Object.keys(i.pay||{}).sort()[0]||"9";const out={};
  for(const e of ents){const L=its.filter(i=>i.e===e).sort((a,b)=>fw(a)<fw(b)?-1:fw(a)>fw(b)?1:0);
    const sc=L.find(i=>i.nxt&&i.nxt.role==="sched")||L.find(i=>!(i.nxt&&i.nxt.role==="hold"));const ho=L.find(i=>i!==sc&&i.nxt&&i.nxt.role==="hold")||L.find(i=>i!==sc);
    out[e]={sched:sc?sc.id:newId("exc"),hold:ho?ho.id:newId("exc"),extra:L.filter(i=>i!==sc&&i!==ho).map(i=>i.id)}}return out}
function wkAdd(iso,k){const d=new Date(iso+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+7*k);return d.toISOString().slice(0,10)}
/* terms v2: fixed payments [{amt,w}] + equal instalments {amt,n,w1,every} + holdback = total − both, in its own week.
   Old terms (upfront + holdback % + instalments) are converted on read. */
function nxNorm(t,doc){if(t&&t.pays)return t;t=t||{};const up=+t.up||0,rem=(+t.total||0)-up,hb=rem*(+t.hbPct||0)/100;
  return {total:+t.total||0,pays:up?[{amt:f3(up),w:t.upW||doc.weeks[0]}]:[],inst:{amt:f3(rem-hb),n:Math.max(1,Math.round(+t.n||1)),w1:t.w1||doc.weeks[0],every:Math.max(1,Math.round(+t.every||1))},hbW:t.hbW||doc.weeks[0],shares:t.shares||{}}}
function nxTerms(doc){if(St.nxDraft&&St.nxDraft.doc===doc.id)return JSON.parse(JSON.stringify(St.nxDraft.t));const its=itemsOf(doc,"exc").filter(i=>(i.cat||"")==="Nexxus proceeds");const t=its.find(i=>i.nxt);if(t)return nxNorm(JSON.parse(JSON.stringify(t.nxt)),doc);
  const by={};for(const i of its){const v=Object.values(i.pay||{}).reduce((a,x)=>a+(+x||0),0);by[i.e]=(by[i.e]||0)+v}const tot=Object.values(by).reduce((a,x)=>a+x,0)||0;
  const sh={};for(const e in by)sh[e]=tot?by[e]/tot:0;const ws=its.flatMap(i=>Object.keys(i.pay||{})).sort();
  return {total:f3(tot),pays:[],inst:{amt:f3(tot),n:1,w1:ws[ws.length-1]||doc.weeks[0],every:1},hbW:ws[ws.length-1]||doc.weeks[0],shares:sh}}
function nxSchedule(t){const P=(t.pays||[]).filter(x=>+x.amt),pt=P.reduce((a,x)=>a+(+x.amt||0),0),I=t.inst||{},n=Math.max(1,Math.round(+I.n||1)),ia=+I.amt||0,ev=Math.max(1,Math.round(+I.every||1)),inst=ia/n;
  const tr=P.map((x,j)=>({w:x.w,v:+x.amt,k:"Payment "+(j+1)}));if(ia)for(let j=0;j<n;j++)tr.push({w:wkAdd(I.w1,j*ev),v:inst,k:"Instalment "+(j+1)});
  const hb=f3((+t.total||0)-pt-ia);return {pt,ia,inst,n,ev,tr,hb,last:ia?wkAdd(I.w1,(n-1)*ev):null}}
function nxItems(doc,t){const S=nxSchedule(t),out=[];const ents=[...new Set(Object.keys(t.shares||{}).concat(itemsOf(doc,"exc").filter(i=>(i.cat||"")==="Nexxus proceeds").map(i=>i.e)))];const I=nxIds(doc,ents);
  for(const e of ents){const s=+((t.shares||{})[e])||0;const ids=[I[e].sched,I[e].hold];const nm=ENT[e]||e;const pay={};
    for(const x of S.tr)if(Math.abs(x.v)>=0.0005&&s)pay[x.w]=f3((+pay[x.w]||0)+x.v*s);
    const base={kind:"exc",cat:"Nexxus proceeds",e,week:doc.id};
    out.push({...base,id:ids[0],label:"Nexxus proceeds, "+nm+": "+S.tr.length+" payment"+(S.tr.length>1?"s":""),pay,nxt:{...t,role:"sched"},note:"Generated from the deal terms in the Nexxus tab ("+(s*100).toFixed(1)+"% of the deal for "+nm+")."});
    out.push({...base,id:ids[1],label:"Nexxus holdback / not yet scheduled, "+nm,pay:Math.abs(S.hb)>=0.5&&s&&t.hbW?{[t.hbW]:f3(S.hb*s)}:{},nxt:{...t,role:"hold"},note:"Total consideration less the scheduled payments, generated from the deal terms in the Nexxus tab."})}
  out.extra=ents.flatMap(e=>I[e].extra);return out}
function nxRead(doc){const t0=nxTerms(doc),g=id=>{const el=document.getElementById(id);return el?el.value:""};const pays=[];for(let j=0;document.getElementById("nx-pa-"+j);j++)pays.push({amt:f3(+g("nx-pa-"+j)),w:g("nx-pw-"+j)});
  return {total:f3(+g("nx-total")),pays,inst:{amt:f3(+g("nx-ia")),n:Math.round(+g("nx-n")),w1:g("nx-w1"),every:Math.round(+g("nx-ev"))||1},hbW:g("nx-hbw"),shares:t0.shares}}
function nxTermsCard(doc){const t=nxTerms(doc),S=nxSchedule(t),W=doc.weeks,dr=!!(St.nxDraft&&St.nxDraft.doc===doc.id);
  const wsel=(id,v)=>`<select class="f" id="${id}">${(W.includes(v)?W:[v,...W]).map(w=>`<option value="${w}"${w===v?" selected":""}>${esc(dty(w))}</option>`).join("")}</select>`;
  const num=(id,v,st)=>`<input class="f" id="${id}" type="number" step="${st||"any"}" value="${esc(String(v))}" style="width:120px">`;
  const outH=[...S.tr.map(x=>x.w),...(Math.abs(S.hb)>=0.5&&t.hbW?[t.hbW]:[])].some(w=>!W.includes(w));
  const pr=(t.pays||[]).map((x,j)=>`<div class="nxpr"><label>Payment ${j+1} (USD'000)${num("nx-pa-"+j,x.amt)}</label><label>Week of${wsel("nx-pw-"+j,x.w)}</label><button type="button" class="lnk" data-nxpdel="${j}" aria-label="Remove payment ${j+1}">Remove</button></div>`).join("");
  return `<div class="card nxterms"><div class="shead"><h3>Deal terms · proceeds</h3><span class="small">Change any term and press Apply: the proceeds items are rebuilt and every tab follows</span></div>
  <div class="nxg"><label>Total consideration (USD'000)${num("nx-total",f3(+t.total||0))}</label></div>
  <h4 class="nxh">Payments on a date</h4>${pr||`<p class="small" style="margin:0">None.</p>`}<button type="button" class="btn sm" data-nxpadd="1" style="width:auto;display:inline-flex;align-self:flex-start">+ Add payment</button>
  <h4 class="nxh">Equal instalments</h4><div class="nxg"><label>Total of the instalments (USD'000)${num("nx-ia",t.inst.amt)}</label><label>Number of instalments${num("nx-n",t.inst.n,"1")}</label><label>First instalment week${wsel("nx-w1",t.inst.w1)}</label><label>Every … weeks${num("nx-ev",t.inst.every,"1")}</label></div>
  <h4 class="nxh">Holdback / not yet scheduled</h4><div class="nxg"><label>Amount (total less the above)<span class="nxv${S.hb<-0.5?" neg":""}">${esc(fk(S.hb))}</span></label><label>Week of<select class="f" id="nx-hbw"><option value=""${t.hbW?"":" selected"}>Not in the cashflow yet</option>${W.map(w=>`<option value="${w}"${w===t.hbW?" selected":""}>${esc(dty(w))}</option>`).join("")}</select></label></div>
  <p class="small" style="margin:8px 0">${dr?"<b>Not applied yet.</b> ":"Now: "}${(t.pays||[]).filter(x=>+x.amt).map(x=>esc(fk(+x.amt))+" on "+esc(dty(x.w))).join(" · ")}${S.ia?`${(t.pays||[]).length?" · ":""}${S.n} × ${esc(fk(S.inst))} from ${esc(dty(t.inst.w1))} to ${esc(dty(S.last))}`:""}${Math.abs(S.hb)>=0.5?` · holdback ${esc(fk(S.hb))} ${t.hbW?"on "+esc(dty(t.hbW)):"not in the cashflow yet"}`:""}. Split by entity: ${Object.entries(t.shares||{}).map(([e,v])=>esc(ENT[e]||e)+" "+(v*100).toFixed(1)+"%").join(", ")}.${outH?" Some payments fall after the forecast weeks and are not in the cashflow.":""}</p>
  <button type="button" class="btn pri" data-nxapply="1" style="width:auto;display:inline-flex;align-self:flex-start">Apply to the cashflow</button>${dr?` <button type="button" class="btn" data-nxundo="1" style="width:auto;display:inline-flex;align-self:flex-start">Discard changes</button>`:""}</div>`}
function vNexxus(doc,n){if(!doc.nexxus)return "";const D=nxData(doc,n),W=D.W,edit=editable(doc);
  const tds=(v,cls)=>v.map(x=>`<td class="n${cls||""}">${esc(f0(x))}</td>`).join("")+`<td class="n tc">${esc(f0(v.reduce((a,x)=>a+x,0)))}</td>`;
  const pr=D.rows[0].v.reduce((a,x)=>a+x,0);
  let body="";for(const r of D.rows){
    if(r.kids){const ok="nx:"+r.k,op=!!St.open[ok];
      body+=`<tr class="sub"><td class="lab"><span class="r" role="button" tabindex="0" data-open="${ok}" aria-expanded="${op}">${op?"▾":"▸"} ${esc(r.lab)}</span> <span class="small">${r.kids.length} item${r.kids.length===1?"":"s"}</span>${edit?` <button type="button" class="btn sm" data-newitem="exc" data-cat="${esc(r.cat)}" title="Add a ${esc(r.cat)} item">+ Add</button>`:""}</td>${tds(r.v)}</tr>`;
      if(op)for(const k of r.kids)body+=`<tr class="kid"><td class="lab">${edit?`<span class="r" role="button" tabindex="0" data-item="${esc(k.it.id)}" title="Edit or delete">${esc(k.it.label)}</span>`:esc(k.it.label)}${k.it.ccy&&k.it.ccy!=="USD"?` <span class="small">${esc(k.it.ccy)}</span>`:""} <span class="small">${(k.it.label||"").includes(ENT[k.it.e]||k.it.e)?"":"· "+esc(ENT[k.it.e]||k.it.e)}${(()=>{const o=Object.keys(k.it.pay||{}).filter(w=>Math.abs(+k.it.pay[w]||0)>=0.5&&!W.includes(w)).sort();return o.length?" · "+o.map(w=>dty(w)).join(", ")+" (after these weeks)":""})()}</span></td>${tds(k.v)}</tr>`}
    else if(r.k==="pa"){body+=`<tr class="sub"><td class="lab">${esc(r.lab)} <span class="small">${r.model?"model line"+(r.adj?" + "+r.adj+" adjustment"+(r.adj>1?"s":""):""):"no model line"}${r.after?" · first saving "+esc(dty(r.after))+" (after these weeks)":""}${edit?" · tap a week to change it":""}</span></td>${r.v.map((x,i)=>edit&&r.model?`<td class="n ed" tabindex="0" data-adj="opex/payroll" data-i="${i}" data-e="HTL" data-cur="${x}" data-lab="${esc(NX_PAY)}" title="Adjust">${esc(f0(x))}</td>`:`<td class="n">${esc(f0(x))}</td>`).join("")}<td class="n tc">${esc(f0(r.v.reduce((a,x)=>a+x,0)))}</td></tr>`}
    else body+=`<tr class="sub"><td class="lab">${esc(r.lab)} <span class="small">from the model</span></td>${tds(r.v)}</tr>`}
  body+=`<tr class="grand"><td class="lab">Net deal cash in the week</td>${tds(D.net)}</tr>`;
  return `<section id="nexxus"><div class="shead"><div><div class="eyebrow">Corporate transaction</div><h2>Nexxus deal</h2></div><span class="small">${St.scen==="nosale"?"No Nexxus sale in this case":nxOffNow()?"Nexxus button off: no Nexxus sale in this case (Onco, KG Physio, Boba as in the Downside)":`Total consideration 9,250: 8,750 in three payments + 500 holdback in 2028 · in the cashflow: ${esc(fk(pr))}`}</span></div>
    <p class="small" style="margin:0 0 8px">${edit?"Edit here and every tab changes with it: proceeds and fees are One-off items (open a row to edit or add), the Amazon payroll saving is the HTL payroll line (tap a week to adjust it).":"Built from the One-off items and the HTL payroll line."}</p>
    ${edit?nxTermsCard(doc):""}    <div class="tw"><table><thead><tr><th class="lab">Item</th>${W.map(w=>`<th class="n${yc(w)}">${yt(w)}${esc(dt(w))}</th>`).join("")}<th class="n tc">Total</th></tr></thead><tbody>${body}</tbody></table></div></section>`}

/* ---------- sources: everything I need from you ---------- */
const NS="https://6914496.app.netsuite.com/app/common/search/searchresults.nl?searchid=";
const SOURCES=[
 {f:"Every Monday",id:"bank",t:"Bank balances, all entities",why:"Opening cash per entity and the actual vs forecast reconciliation",fmt:"The Heroes Cash Flow Tracker, or a balance per account (Relay, HSBC, the rest)",links:[]},
 {f:"Every Monday",id:"mov",t:"Last week's bank movements",why:"Line-by-line actual vs forecast for the week just closed",fmt:"CSV or Excel export per account, Monday to Sunday",links:[]},
 {f:"Every Monday",id:"fxpc",t:"FXPC balance and repayments",why:"FXPC Repayment / Drawdown lines",fmt:"Flexport billing export (billing-summary.csv), filter Invoiced By = Flexport Capital LLC. Replaces NetSuite search 8038, so nothing is counted twice",links:[["Flexport billing","https://app.flexport.com/billing"]]},
 {f:"Every Monday",id:"ap",t:"Open AP",why:"Supplier payments by week (opex, logistics, POs)",fmt:"NetSuite saved search export",links:[["NetSuite search 10006",NS+"10006&saverun=T&whence="]]},
 {f:"Every Monday",id:"ar",t:"Open AR",why:"B2B collections by week",fmt:"NetSuite Open Invoices report (Excel export)",links:[["NetSuite Open Invoices report","https://6914496.app.netsuite.com/app/reporting/reportrunner.nl?cr=261&whence=&siaT=1764886241563&siaWhc=%2Fapp%2Freporting%2Freportrunner.nl&siaPs=4&siaPfx=&siaQ=open+invoices&siaNv=ps"]]},
 {f:"Every Monday",id:"amz",t:"Amazon payouts",why:"AMZ Collections by entity and marketplace",fmt:"Seller Central settlement / disbursement report",links:[]},
 {f:"Every Monday",id:"dtc",t:"DTC check",why:"D2C Collections",fmt:"Looker explore (agg performance tracker)",links:[["Looker DTC check","https://heroestechnologyibi.cloud.looker.com/explore/heroes_budget/agg_performance_tracker?qid=62w6wa7GypvuuYzde3wf0T&origin_space=12&toggle=fil"]]},
 {f:"Every Monday",id:"pos",t:"Live POs (FOX POs)",why:"Live and New POs: deposit, balance, freight",fmt:"Google Sheet",links:[["Live POs sheet","https://docs.google.com/spreadsheets/d/1w0cTg77YpyDwKgXrXr8j4K9fw9qrDkURw-CZjhvw3eA/edit?gid=913500872#gid=913500872"]]},
 {f:"Every Monday",id:"flex",t:"Flexport invoices",why:"Freight and duty on live and closed POs",fmt:"Flexport report export",links:[["Flexport report 38461","https://app.flexport.com/reports/38461"]]},
 {f:"Every Monday",id:"hap",t:"HAP unpaid POs",why:"Il Tutto (HAP) PO payments",fmt:"NetSuite saved search export",links:[["NetSuite search 10625",NS+"10625&whence="]]},
 {f:"Every Monday",id:"tut",t:"TUT HSBC",why:"HSBC Repayment / Drawdown for Tutti Bambini",fmt:"Olga's daily email \"Cashflow dd.mm.yyyy\" (Cash Flow Forecasts 2026 - ORDERWISE.xlsm). Claude takes Friday's file every Monday at 8:37 (Madrid): sheet Loan Bonds, nothing to send",links:[]},
 {f:"Every Monday",id:"one",t:"One-offs check",why:"New, moved or cancelled one-offs (check with GC)",fmt:"A short list in the chat is enough, or edit them in the One-offs tab",links:[]},
 {f:"Every Monday",id:"tax",t:"Tax payments and refunds",why:"VAT, GST/BAS, sales tax and corporate tax by week",fmt:"Returns filed or due; or edit them in the Taxes tab",links:[]},
 {f:"Every Monday",id:"ent",t:"Changes per entity",why:"Payroll, rent, software and other opex by entity",fmt:"Anything that changed vs last week",links:[]},
 {f:"Every Monday",id:"fx",t:"FX rates",why:"GBP, AUD and EUR conversion to USD",fmt:"Rate of the week: Friday's closing rate before the week starts, loaded with each new week (Claude takes it; nothing to send)",links:[]},
 {f:"Every month",id:"bs",t:"Balance sheet detail (BS Detail)",why:"Cash bridge, working capital and CF Mapping",fmt:"Month-end BS by account, all entities",links:[]},
 {f:"Every month",id:"plx",t:"P&L exceptionals",why:"Exceptionals P&L → cash",fmt:"The month's exceptional costs by category",links:[]},
 {f:"Every month",id:"debt",t:"Debt balances",why:"Crayhill debt and Shopify Capital loans",fmt:"Month-end balance per facility",links:[]},
 {f:"Once",id:"bud",t:"Budget 2027 or assumptions per entity",why:"Replaces the extrapolation from June to December 2027",fmt:"Monthly budget, or growth, margin and payment terms by entity",links:[]}
];
function vSources(doc){
  const edit=editable(doc),wk=SOURCES.filter(s=>s.f==="Every Monday");const got=wk.filter(s=>note(doc,"src:"+s.id)==="1").length;
  let h=`<section id="sources"><div class="shead"><div><div class="eyebrow">What I need from you</div><h2>Sources</h2></div><span class="small">${esc(doc.label)} · ${got} of ${wk.length} weekly inputs received</span></div>
  <p class="lede">Everything that feeds the cashflow, how often and in what format. Send them in the chat; a screenshot, export or pasted table all work. Tick each one as it arrives so we both see what is missing for the week.</p>`;
  for(const f of ["Every Monday","Every month","Once"]){const rs=SOURCES.filter(s=>s.f===f);
    h+=`<div class="card"><div class="shead"><h3>${esc(f)}</h3>${f==="Every Monday"?`<span class="small">Checklist saved per week</span>`:""}</div><div class="src">${rs.map(s=>{const on=note(doc,"src:"+s.id)==="1";return `<div class="srow">
      <label class="chk"><input type="checkbox" data-src="${esc(s.id)}"${on?" checked":""}${edit?"":" disabled"} aria-label="Received: ${esc(s.t)}"></label>
      <div class="sm"><b>${esc(s.t)}</b><span>${esc(s.why)}</span></div>
      <div class="sf">${esc(s.fmt)}</div>
      <div class="sl">${s.links.length?s.links.map(([l,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a>`).join(""):'<span class="small">No link</span>'}</div></div>`}).join("")}</div></div>`}
  h+=`<div class="callout info">Links open with your own logins (NetSuite, Looker, Flexport, Google). Nothing is connected automatically. If you want, later I can read some of these directly (for example from Google Drive or NetSuite), but only once you say so.</div></section>`;
  return h;
}

/* ---------- render ---------- */
function render(){try{LEVIMP.clear();CASELIVE.clear()}catch(_){}try{shpUI()}catch(_){}
  scenSync();
  const app=$("app");
  if(!St.weeks.length){app.innerHTML=`<div class="empty"><b>No weeks loaded yet</b><span>Send Claude the week's cashflow or bank movements and it will show up here as a new tab.</span></div>`;$("wtabs").innerHTML="";return}
  if(!St.cur||!St.weeks.find(w=>w.id===St.cur))St.cur=St.weeks[0].id;
  St.yy=false;
  $("wtabs").innerHTML=St.weeks.map((w,i)=>`<button type="button" role="tab" class="wtab${w.id===St.cur?" on":""}" data-w="${esc(w.id)}" aria-selected="${w.id===St.cur}"><span class="tag${i?" hist":""}">${i?"History":"Current"}</span><b>${esc(w.label)}</b><span>${esc(range(w.weekStart))}</span></button>`).join("");
  const doc0=St.weeks.find(w=>w.id===St.cur);const X0=C(doc0);const pf=prevForecast(doc0);
  const ext=St.horizon==="Y27"?extendDoc(doc0,X0):{doc:doc0,X:X0,extFrom:doc0.weeks.length};const doc=ext.doc,X=ext.X;const n=St.horizon==="Y27"?doc.weeks.length:Math.min(13,doc.weeks.length);St.extFrom=ext.extFrom;const n0=Math.min(n,doc0.weeks.length);
  St.yy=n>52;
  for(const k in Charts)delete Charts[k];
  let h="";
  const S={overview:()=>vOverview(doc0),summary:()=>vSummary(doc,X,pf,n),consol:()=>vConsol(doc,X,pf,n),reconciliation:()=>vRecon(doc0,X0,pf,n0),timing:()=>vTiming(doc0,X0,n0),adjust:()=>vAdjust(doc0,X0,n0),transfers:()=>vTransfers(doc0,X0,n0),funding:()=>vFunding(doc,X,n),cashflow:()=>vCashflow(doc,X,pf,n),oneoffs:()=>vItems(doc,X,n,"exc"),taxes:()=>vItems(doc,X,n,"tax"),monthly:()=>vMonthly(),nexxus:()=>vNexxus(doc0,doc0.weeks.length),where:()=>vWhere(doc0,X0),ebitda:()=>vEbitda(doc0,X0),sources:()=>vSources(doc0)};
  const avail={overview:1,summary:1,consol:0,reconciliation:1,timing:1,adjust:!!(St.recon[doc0.id]&&St.recon[doc0.id].adj),transfers:1,funding:1,cashflow:1,oneoffs:1,taxes:1,monthly:1,nexxus:!!doc.nexxus,where:1,ebitda:1,sources:1};
  if(!avail[St.sec])St.sec="summary";
  if(St.scope!=="GRP"&&!(X.fc.entities&&X.fc.entities[St.scope]))St.scope="GRP";
  const nn=n,sc=[["GRP","Group",X.fc.eop]].concat(X.fc.entities?ENT_ORDER.filter(e=>X.fc.entities[e]).map(e=>[e,ENT[e],X.fc.entities[e].eop]):[]);
  $("scope").innerHTML=sc.map(([k,l,a])=>{const neg=a.slice(0,nn).some(v=>v<0);return `<button type="button" role="tab" data-scope="${k}" class="${St.scope===k?"on":""}" aria-selected="${St.scope===k}"><b>${neg?'<i class="rd" aria-label="goes negative"></i>':""}${esc(l)}</b><span>${esc(fk(a[nn-1]))} at ${nn} wks</span></button>`}).join("");
  if(St.horizon==="Y27"&&["summary","consol","cashflow","oneoffs","taxes"].includes(St.sec))h+=`<div class="callout"><b>Up to ${esc(dty(doc0.weeks[doc0.weeks.length-1]))} this is your forecast.</b> From ${esc(dty(doc.weeks[ext.extFrom]||doc0.weeks[0]))} to the end of 2027 it is an extrapolation: each line repeats the average of its last 13 weeks, there are no one-offs, and Onco, KG Physio and Boba have no movements because they have no collections after the sale. Extrapolated columns are italic and hatched. To make it a real forecast, send me the 2027 budget or the assumptions per entity (see Sources).</div>`;
  if(false)h+=`<div class="scnbar"><b>2027: no growth.</b> 2027 sales of Tutti, Il Tutto and Snuggle Me are flat on 2026 (FY27 budget scaled to 2026 net revenue, month by month), with marketing, fulfilment and SMO stock moving in proportion. Fixed costs, Nexxus, debt and taxes unchanged.</div>`;
  if(St.sec!=="overview")h+=caseNote();
  h+=S[St.sec]();
  if(St.sec!=="sources")h+=`<p class="foot">Source: ${esc(doc.source||"")}${doc.updatedAt?" · loaded "+esc(doc.updatedAt):""}. Each week is kept as it was closed; only the current week can be edited.</p>`;
  app.innerHTML=h;
  if(ext.extFrom<n){const labs=new Set(doc.weeks.slice(ext.extFrom).map(dt));
    app.querySelectorAll("table").forEach(t=>{const hr=t.tHead&&t.tHead.rows[0];if(!hr)return;const idx=[];[...hr.cells].forEach((c,i)=>{const yg=c.querySelector(".ytag");const tx=c.textContent.trim().slice(yg?yg.textContent.length:0);for(const l of labs)if(tx===l||(tx.startsWith(l)&&!/\d/.test(tx[l.length]||""))){idx.push(i);c.classList.add("ext");break}});
      if(!idx.length)return;for(const r of t.tBodies[0]?t.tBodies[0].rows:[]){if(r.cells.length!==hr.cells.length)continue;idx.forEach(i=>{const c=r.cells[i];c.classList.add("ext");c.classList.remove("ed");c.removeAttribute("data-adj")})}})}
  document.querySelectorAll("#stabs [data-sec]").forEach(b=>{const on=b.dataset.sec===St.sec;b.classList.toggle("on",on);b.setAttribute("aria-selected",on);b.hidden=!avail[b.dataset.sec]});
  $("board").hidden=false;$("boardx").hidden=false;/* Model · Excel taken out (Joanna 7 Dec); the code stays for the weekly check */document.body.dataset.sec=St.sec;
  drawCharts();floatHeads();
}
/* jump from any number to its detail: the tab, filtered to that week (and entity), sorted by amount */
function goTo(sec,i,ent){const k=sec==="taxes"?"tax":sec==="oneoffs"?"exc":null;
  if(k){const F=St.xf[k];F.c=[];F.q="";F.t="all";if(!isNaN(i))F.w=[i,i];F.sort="amt"}
  St.scope=ent&&ent!=="GRP"?ent:"GRP";St.wfe=null;St.sec=sec;render();const tb=document.getElementById(sec+"-items")||document.getElementById(sec)||document.getElementById("app");const nav=document.querySelector("nav.sub");window.scrollTo({top:Math.max(0,tb.getBoundingClientRect().top+scrollY-(nav?nav.getBoundingClientRect().bottom:0)-60),behavior:"smooth"})}
/* keep each table's header row visible under the sticky bar while the page scrolls past the table */
function floatHeads(){const nav=document.querySelector("nav.sub");const top=nav?nav.getBoundingClientRect().bottom:0;
  document.querySelectorAll("#app .tw").forEach(tw=>{const th=tw.querySelector("thead");if(!th)return;const r=tw.getBoundingClientRect(),hh=th.offsetHeight;
    const d=Math.max(0,Math.min(top-r.top-tw.clientTop-1,r.height-hh*2));const t=d>0.5?`translateY(${Math.floor(d)}px)`:"";
    if(th.dataset.fy===t)return;th.dataset.fy=t;tw.classList.toggle("fl",!!t);for(const c of th.querySelectorAll("th"))c.style.transform=t})}
let fhq=0;const fhs=()=>{if(fhq)return;fhq=requestAnimationFrame(()=>{fhq=0;floatHeads()})};window.addEventListener("scroll",fhs,{passive:true});window.addEventListener("resize",fhs);document.addEventListener("click",()=>setTimeout(fhs,0));document.addEventListener("toggle",fhs,true);window.addEventListener("beforeprint",()=>document.querySelectorAll(".tw thead th").forEach(c=>c.style.transform=""));window.addEventListener("afterprint",()=>{document.querySelectorAll(".tw thead").forEach(t=>delete t.dataset.fy);fhs()});try{new ResizeObserver(fhs).observe(document.getElementById("app"))}catch(_){}

/* ---------- forms ---------- */
const M={st:null};
/* model FX (USD per 1 unit), from the Input sheet of the Excel model; each item can override its rate */
const FX0={EUR:1.09505,GBP:1.31015,AUD:0.6656};const CCYS=["USD","EUR","GBP","AUD"];
/* the week's rate: the rate loaded with the week (doc.fx, or the entity sheet in that currency), then a manual setting, then the model default */
function fxOf(c){if(c==="USD")return 1;const d=St.weeks.find(w=>w.id===St.cur);const wf=d&&d.fx&&+d.fx[c];if(wf>0)return wf;const ed=d&&St.entdetail[d.id]&&St.entdetail[d.id].entities;if(ed)for(const e in ed)if(ed[e].ccy===c&&+ed[e].fx>0)return +ed[e].fx;const f=St.settings.fx&&+St.settings.fx[c];return f>0?f:FX0[c]||1}
function entCcy(doc,e){const d=St.entdetail[doc.id];const c=d&&d.entities&&d.entities[e]&&d.entities[e].ccy;return CCYS.includes(c)?c:"USD"}
const f3=v=>Math.round(v*1000)/1000;
function weekOpts(doc,sel){return doc.weeks.map((w,i)=>`<option value="${w}"${w===sel?" selected":""}>WK${esc(doc.weekNums?doc.weekNums[i]:i+1)} · week of ${esc(dty(w))}</option>`).join("")}
function openItem(doc,kind,it,cat0){
  const isTax=kind==="tax";const isNew=!it;
  it=it?JSON.parse(JSON.stringify(it)):{id:newId(kind),week:doc.id,kind,label:"",cat:cat0||(isTax?"Tax":kind==="upl"?"Funding":kind==="fund"?"Capital injection":"Other"),...(kind==="upl"?{lik:"Medium"}:{}),e:St.scope!=="GRP"?St.scope:"HTL",pay:{},paid:false,_new:true};
  if(isNew){it.ccy=entCcy(doc,it.e);if(it.ccy==="USD")delete it.ccy}
  if(!it.ccy||it.ccy==="USD"){it.ccy="USD";it.fx=1}else if(!(+it.fx>0))it.fx=fxOf(it.ccy);
  const src=it.ccy!=="USD"&&it.lcpay?it.lcpay:it.ccy!=="USD"?Object.fromEntries(Object.entries(it.pay||{}).map(([w,v])=>[w,f3(+v/it.fx)])):it.pay;
  let pays=Object.entries(src||{}).map(([w,v])=>({w,v:+v}));if(!pays.length)pays=[{w:doc.weeks[1]||doc.weeks[0],v:NaN,pos:kind==="upl"||kind==="fund"}];
  const sc=it.sched||null;
  M.st={doc,kind,it,pays,isNew,confirmDel:false,sm:sc?"rec":"once",sc:sc||{freq:"M",start:pays[0].w,end:doc.weeks[Math.min(doc.weeks.length-1,12)],amt:NaN,sign:kind==="upl"||kind==="fund"?1:-1}};drawModal();
}
/* recurring schedule → weekly amounts: W weekly, 2W fortnightly, M monthly, Q quarterly (same day of month as the start week) */
function schedPays(doc,sc){const W=doc.weeks,i0=W.indexOf(sc.start),i1=W.indexOf(sc.end);if(i0<0||i1<i0||isNaN(sc.amt)||!sc.amt)return {};
  const v=Math.round(sc.sign*Math.abs(sc.amt)*1000)/1000,pay={};
  if(sc.freq==="W"||sc.freq==="2W"){const st=sc.freq==="W"?1:2;for(let i=i0;i<=i1;i+=st)pay[W[i]]=v;return pay}
  const d0=new Date(sc.start+"T00:00:00Z"),day=+sc.day||d0.getUTCDate(),step=sc.freq==="Q"?3:sc.freq==="Y"?12:1,end=new Date(W[i1]+"T00:00:00Z").getTime()+6*864e5;
  /* the first payment is the first such day on or after the From week (Joanna 4 Dec: quarterly/annual must not skip the first one) */
  const ws0=new Date(W[i0]+"T00:00:00Z").getTime(),l0=new Date(Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth()+1,0)).getUTCDate(),k0=Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),Math.min(day,l0))<ws0?1:0;
  for(let k=k0;k<400;k+=step){const y=d0.getUTCFullYear(),m=d0.getUTCMonth()+k;const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();const t=Date.UTC(y,m,Math.min(day,last));if(t>end)break;
    const w=W.find(x=>{const a=new Date(x+"T00:00:00Z").getTime();return t>=a&&t<a+7*864e5});if(w&&W.indexOf(w)>=i0)pay[w]=Math.round(((pay[w]||0)+v)*1000)/1000}
  return pay}
function drawModal(err){
  const s=M.st;if(!s){$("modal").innerHTML="";return}
  const {doc,kind,it,pays}=s;const isTax=kind==="tax";
  const cats=kind==="fund"?["Capital injection","Shareholder loan","Bank loan","Repayment"]:[...new Set(St.items.filter(i=>i.kind==="exc").map(i=>i.cat).concat(EXC_CATS))].filter(Boolean);
  $("modal").innerHTML=`<div class="ovl" data-close="1"><div class="mod" role="dialog" aria-modal="true" aria-labelledby="mt">
    <div class="shead"><h2 id="mt" style="font-size:19px">${s.isNew?"Add":"Edit"} ${isTax?"tax payment":kind==="upl"?"potential uplift":kind==="fund"?"funding":"one-off"}</h2><span class="small">${esc(it.ccy)}'000</span></div>
    <label>Description<input class="f" id="m-label" value="${esc(it.label)}" placeholder="${isTax?"e.g. Tutti Bambini Q4 VAT":kind==="upl"?"e.g. Shopify loan, Amazon early payout":kind==="fund"?"e.g. Shareholder capital injection":"e.g. Legal fees, closing"}" maxlength="140"></label>
    <div class="row"><label>Entity<select class="f" id="m-e">${ENT_ORDER.map(e=>`<option value="${e}"${e===it.e?" selected":""}>${esc(ENT[e])}</option>`).join("")}</select></label>
    ${isTax?`<label class="chk" style="align-self:end;padding-bottom:8px"><input type="checkbox" id="m-paid"${it.paid?" checked":""}> Amount confirmed</label>`:kind==="upl"?`<label>Likelihood<select class="f" id="m-lik">${LIKS.map(l=>`<option${(it.lik||"Medium")===l?" selected":""}>${l}</option>`).join("")}</select></label>`:`<label>Category<input class="f" id="m-cat" list="m-cats" value="${esc(it.cat||"")}"><datalist id="m-cats">${cats.map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label>`}</div>
    <div class="row"><label>Currency<select class="f" id="m-ccy">${CCYS.map(c=>`<option value="${c}"${c===it.ccy?" selected":""}>${c}</option>`).join("")}</select></label>
    ${it.ccy==="USD"?`<span class="small" style="align-self:end;padding-bottom:10px">Amounts in USD'000.</span>`:`<label>Rate (USD per 1 ${esc(it.ccy)})<input class="f" id="m-fx" inputmode="decimal" value="${isNaN(it.fx)?"":esc(String(it.fx))}" style="max-width:120px"></label><span class="small" style="align-self:end;padding-bottom:10px">Amounts in ${esc(it.ccy)}'000 (changing the currency keeps the numbers you typed). I convert them to USD at this rate (model rate ${esc(String(fxOf(it.ccy)))}).</span>`}</div>
    <div><div class="small" style="font-weight:600;color:var(--ink2);margin-bottom:6px">When</div><div class="seg" role="group" aria-label="Timing" style="margin-bottom:10px"><button type="button" data-mm="once" class="${s.sm==="once"?"on":""}">Specific weeks</button><button type="button" data-mm="rec" class="${s.sm==="rec"?"on":""}">Recurring</button></div>
    ${s.sm==="rec"?(()=>{const sc=s.sc,pv=schedPays(doc,sc),ks=Object.keys(pv);return `<div class="row"><label>Amount each time<input class="f" id="m-amt" inputmode="decimal" value="${isNaN(sc.amt)?"":esc(String(Math.round(Math.abs(sc.amt)*10)/10))}" placeholder="${esc(it.ccy)}'000"></label><label>Type<select class="f" id="m-sign"><option value="-1"${sc.sign<0?" selected":""}>Payment</option><option value="1"${sc.sign>0?" selected":""}>${isTax?"Refund":"Receipt"}</option></select></label></div>
      <div class="row"><label>Every<select class="f" id="m-freq">${[["W","Week"],["2W","Two weeks"],["M","Month"],["Q","Quarter"],["Y","Year"]].map(([k,l])=>`<option value="${k}"${sc.freq===k?" selected":""}>${l}</option>`).join("")}</select></label><label id="m-dayl"${sc.freq==="M"||sc.freq==="Q"||sc.freq==="Y"?"":' hidden'}>Day of month<input class="f" id="m-day" inputmode="numeric" value="${esc(String(sc.day||new Date(sc.start+"T00:00:00Z").getUTCDate()))}" style="max-width:90px"></label><label>From<select class="f" id="m-start">${weekOpts(doc,sc.start)}</select></label><label>Until<select class="f" id="m-end">${weekOpts(doc,sc.end)}</select></label></div>
      <p class="small" id="m-prev" style="margin:6px 0 0">${ks.length?`${ks.length} payment${ks.length>1?"s":""}, in the weeks of ${ks.slice(0,8).map(w=>esc(dt(w))).join(", ")}${ks.length>8?"…":""} · total ${esc(it.ccy==="USD"?"":it.ccy+" ")}${esc(fs(ks.reduce((a,k)=>a+pv[k],0)))}k${it.ccy==="USD"?"":` = USD ${isNaN(it.fx)?"? (enter the rate)":esc(fs(ks.reduce((a,k)=>a+pv[k],0)*it.fx))+"k"}`}. Monthly, quarterly and annual payments fall in the week that holds that day of the month.`:"Enter the amount and the dates to see the payments."}</p>`})():`<div class="small" style="font-weight:600;color:var(--ink2);margin-bottom:6px">Payments and receipts</div><div class="pays">${pays.map((p,i)=>`<div class="pay"><select class="f" data-pw="${i}" aria-label="Week">${weekOpts(doc,p.w)}</select><select class="f" data-ps="${i}" aria-label="Type"><option value="-1"${!(p.v>0)&&!p.pos?" selected":""}>Payment</option><option value="1"${p.pos||p.v>0?" selected":""}>${isTax?"Refund":"Receipt"}</option></select><input class="f" data-pv="${i}" inputmode="decimal" placeholder="Amount" value="${isNaN(p.v)?"":esc(String(Math.round(Math.abs(p.v)*10)/10))}" aria-label="Amount"><button type="button" class="x" data-prm="${i}" aria-label="Remove">×</button></div>`).join("")}</div>
      <button type="button" class="btn sm" data-padd="1" style="margin-top:8px">+ Another week</button>${it.ccy!=="USD"?`<p class="small" id="m-usd" style="margin:6px 0 0">${usdLine(s)}</p>`:""}`}</div>
    <label>Note (optional)<input class="f" id="m-note" value="${esc(it.note||"")}" maxlength="200"></label>
    ${err?`<div class="err">${esc(err)}</div>`:""}
    <div class="acts"><div>${s.isNew?"":`<button type="button" class="btn danger" data-mdel="1">${s.confirmDel?"Click again to delete":"Delete"}</button>`}</div><div style="display:flex;gap:8px"><button type="button" class="btn" data-close="1">Cancel</button><button type="button" class="btn pri" data-msave="1">${kind==="upl"?"Save":"Save and recalculate"}</button></div></div>
  </div></div>`;
  const f=$("m-label");if(f&&!err)f.focus();
}
function usdLine(s){const t=s.pays.reduce((a,p)=>a+(isNaN(p.v)?0:p.v),0);if(isNaN(s.it.fx))return `<span class="neg">Enter a valid rate (USD per 1 ${esc(s.it.ccy)}, e.g. ${esc(String(fxOf(s.it.ccy)))}).</span>`;return `Total ${esc(s.it.ccy)} ${esc(fs(t))}k = USD ${esc(fs(t*s.it.fx))}k at ${esc(String(s.it.fx))}.`}
function readModal(){const s=M.st;const g=id=>$(id);s.it.label=g("m-label").value.trim();
  const cc=g("m-ccy");if(cc){const nc=cc.value;if(nc!==s.it.ccy){s.it.ccy=nc;s.it.fx=fxOf(nc)}else if(g("m-fx")){const f=parseNum(g("m-fx").value);s.it.fx=f>0.01&&f<100?f:NaN}}s.it.e=g("m-e").value;s.it.note=g("m-note").value.trim();
  if(s.kind==="tax")s.it.paid=g("m-paid").checked;else if(s.kind==="upl"){s.it.lik=g("m-lik").value;s.it.cat="Funding"}else{s.it.cat=g("m-cat").value.trim()||"Other"}
  if(s.sm==="rec"){const v=parseNum(g("m-amt").value);const dd=g("m-day")&&(["M","Q","Y"].includes(s.sc.freq)||["M","Q","Y"].includes(g("m-freq").value))?Math.min(31,Math.max(1,parseInt(g("m-day").value,10)||0)):0;s.sc={freq:g("m-freq").value,start:g("m-start").value,end:g("m-end").value,amt:isNaN(v)?NaN:Math.abs(v),sign:+g("m-sign").value,day:dd||undefined};if(!s.sc.day)delete s.sc.day;return}
  s.pays=s.pays.map((p,i)=>{const w=document.querySelector(`[data-pw="${i}"]`).value,sg=+document.querySelector(`[data-ps="${i}"]`).value,v=parseNum(document.querySelector(`[data-pv="${i}"]`).value);return {w,v:isNaN(v)?NaN:sg*Math.abs(v),pos:sg>0}})}
$("modal").addEventListener("click",async e=>{
  const s=M.st;if(!s)return;
  if(e.target.closest("[data-close]")&&(e.target.dataset.close||e.target.closest("button[data-close]"))){if(e.target.classList.contains("ovl")||e.target.closest("button[data-close]")){M.st=null;drawModal()}return}
  if(e.target.closest(".mod")===null)return;
  if(s.mode==="adj")return adjClick(e);
  if(s.mode==="erule")return elRuleClick(e);
  if(s.mode==="eman")return elManClick(e);
  const mm=e.target.closest("[data-mm]");if(mm){readModal();if(mm.dataset.mm==="rec"&&s.sm==="once"){const ks=s.pays.filter(p=>!isNaN(p.v)&&p.v);if(ks.length){s.sc.amt=Math.abs(ks[0].v);s.sc.sign=ks[0].v>0?1:-1;s.sc.start=ks[0].w;if(ks.length>1)s.sc.end=ks[ks.length-1].w}}
    if(mm.dataset.mm==="once"&&s.sm==="rec"){const pv=schedPays(s.doc,s.sc);const ks=Object.keys(pv);if(ks.length)s.pays=ks.map(w=>({w,v:pv[w]}))}s.sm=mm.dataset.mm;drawModal();return}
  if(e.target.closest("[data-padd]")){readModal();const W=s.doc.weeks,used=new Set(s.pays.map(p=>p.w)),last=s.pays[s.pays.length-1];const i=W.indexOf(last&&last.w);
    /* next free week after the last row (same weekday spacing as the previous two rows when they look monthly), else the first free week */
    let j=-1;if(s.pays.length>1){const i2=W.indexOf(s.pays[s.pays.length-2].w);const gap=i-i2;if(gap>=4&&gap<=5){const d=new Date(W[i]+"T00:00:00Z");d.setUTCMonth(d.getUTCMonth()+1);const t=d.toISOString().slice(0,10);const k=W.findIndex(w=>w<=t&&t<addDays(w,7));if(k>i&&!used.has(W[k]))j=k}else if(gap>1&&i+gap<W.length&&!used.has(W[i+gap]))j=i+gap}
    if(j<0)for(let k=(i<0?0:i)+1;k<W.length;k++)if(!used.has(W[k])){j=k;break}
    if(j<0)for(let k=0;k<W.length;k++)if(!used.has(W[k])){j=k;break}
    if(j<0){drawModal("Every week of the forecast already has a row.");return}
    const v0=last&&!isNaN(last.v)?last.v:NaN;s.pays.push({w:W[j],v:v0,pos:(s.kind==="upl"||s.kind==="fund")&&isNaN(v0)});drawModal();
    const ni=s.pays.length-1,inp=document.querySelector(`[data-pv="${ni}"]`);if(inp){inp.scrollIntoView({block:"center"});inp.focus();inp.select&&inp.select();const row=inp.closest(".pay");if(row){row.style.outline="2px solid var(--accent)";row.style.borderRadius="8px";setTimeout(()=>{row.style.outline=""},1600)}}return}
  const rm=e.target.closest("[data-prm]");if(rm){readModal();s.pays.splice(+rm.dataset.prm,1);if(!s.pays.length)s.pays.push({w:s.doc.weeks[0],v:NaN});drawModal();return}
  if(e.target.closest("[data-mdel]")){if(!s.confirmDel){readModal();s.confirmDel=true;drawModal();return}const id=s.it.id;M.st=null;drawModal();await delItem(id);toast(s.kind==="upl"?"Potential uplift deleted.":"Item deleted. Cashflow recalculated.");return}
  if(e.target.closest("[data-msave]")){readModal();if(!s.it.label)return drawModal("Add a description.");let pay={};
    if(s.sm==="rec"){if(isNaN(s.sc.amt)||!s.sc.amt)return drawModal("Enter the amount each time.");if(s.doc.weeks.indexOf(s.sc.end)<s.doc.weeks.indexOf(s.sc.start))return drawModal("Until must be on or after From.");pay=schedPays(s.doc,s.sc);s.it.sched=s.sc}else{delete s.it.sched;for(const p of s.pays){if(isNaN(p.v)||!p.v)continue;pay[p.w]=Math.round(((pay[p.w]||0)+p.v)*1000)/1000}}
    if(!Object.keys(pay).length)return drawModal("Add at least one amount.");
    if(s.it.ccy&&s.it.ccy!=="USD"){if(!(s.it.fx>0))return drawModal("Enter a valid exchange rate (USD per 1 "+s.it.ccy+").");s.it.lcpay=pay;s.it.pay=Object.fromEntries(Object.entries(pay).map(([w,v])=>[w,f3(v*s.it.fx)]))}else{s.it.pay=pay;delete s.it.lcpay;delete s.it.ccy;delete s.it.fx}const it=s.it;M.st=null;drawModal();try{await saveItem(it);toast(s.kind==="upl"?"Potential uplift saved (not in the forecast).":"Saved. Cashflow recalculated.")}catch(_){toast("Could not save")}}
});
function recPrev(){const s=M.st;if(!s||s.sm!=="rec")return;readModal();const dl=$("m-dayl");if(dl)dl.hidden=!["M","Q","Y"].includes(s.sc.freq);const pv=schedPays(s.doc,s.sc),ks=Object.keys(pv),el=$("m-prev");if(!el)return;
  const i0=s.doc.weeks.indexOf(s.sc.start),i1=s.doc.weeks.indexOf(s.sc.end);
  const tt=ks.reduce((a,k)=>a+pv[k],0),cy=s.it.ccy||"USD";el.innerHTML=i1<i0?"Until must be on or after From.":ks.length?`${ks.length} payment${ks.length>1?"s":""}, in the weeks of ${ks.slice(0,8).map(w=>esc(dt(w))).join(", ")}${ks.length>8?"…":""} · total ${cy==="USD"?"":esc(cy)+" "}${esc(fs(tt))}k${cy==="USD"?"":` = USD ${isNaN(s.it.fx)?"? (enter the rate)":esc(fs(tt*s.it.fx))+"k"}`}. Monthly, quarterly and annual payments fall in the week that holds that day of the month.`:"Enter the amount and the dates to see the payments."}
["input","change"].forEach(ev=>$("modal").addEventListener(ev,e=>{if(e.target.closest("#m-amt,#m-sign,#m-freq,#m-start,#m-end,#m-day"))recPrev();
  {const s=M.st;if(s&&s.mode==="erule"&&e.target.closest("#r-amt,#r-ccy,#r-sign,#r-freq,#r-day,#r-start,#r-end")){readElRule();if(ev==="change"&&e.target.id==="r-freq"){drawElRule();return}const pv=$("r-prev");if(pv)pv.innerHTML=elPrev(s);return}}
  const s=M.st;if(!s||s.mode==="adj"||s.mode==="erule"||s.mode==="eman")return;
  if(ev==="change"&&e.target.id==="m-e"&&s.isNew&&!s.ccyTouched){const c=entCcy(s.doc,e.target.value);if(c!==s.it.ccy){readModal();s.it.ccy=c;s.it.fx=fxOf(c);drawModal();const el=$("m-e");if(el)el.focus()}return}
  if(ev==="change"&&e.target.id==="m-ccy"){s.ccyTouched=true;readModal();drawModal();const c=$("m-ccy");if(c)c.focus();return}
  if(e.target.closest("#m-fx,[data-pv],[data-ps]")&&s.sm!=="rec"){readModal();const u=$("m-usd");if(u)u.innerHTML=usdLine(s)}
  if(e.target.id==="m-fx"&&s.sm==="rec")recPrev()}));
$("modal").addEventListener("keydown",e=>{if(e.key==="Escape"&&M.st){M.st=null;drawModal()}else if(e.key==="Enter"&&M.st&&M.st.mode==="eman"&&e.target.id==="e-v"){e.preventDefault();elManClick({target:document.querySelector("[data-msv]")})}else if(e.key==="Enter"&&M.st&&M.st.mode==="erule"&&e.target.matches("input")){e.preventDefault();elRuleClick({target:document.querySelector("[data-rsave]")})}});
/* adjust one cashflow cell */
function elList(doc,e0,ed1){const its=itemsOf(doc,"adj").filter(i=>i.eline&&(!e0||i.e===e0));const g={};
  for(const it of its){const ix=elIdx(doc,it.e,it.eline.cat,it.eline);const k=ELK(it.e,it.eline.cat,ix);(g[k]=g[k]||{k,e:it.e,cat:it.eline.cat,label:it.eline.label,ix,rule:null,set:null,man:[]});if(it.mode==="rule")g[k].rule=it;else if(it.mode==="set")g[k].set=it;else g[k].man.push(it)}
  const rows=Object.values(g);
  return `<div class="card"><div class="shead"><h3>Your line assumptions and typed weeks${e0?" · "+esc(ENT[e0]||e0):""}</h3><span class="small">${rows.length?rows.length+" line"+(rows.length>1?"s":"")+" changed · ":""}set them in each entity's Cashflow view</span></div>${rows.length?`<div class="tw"><table><thead><tr><th class="lab">Line</th><th style="text-align:left">Entity</th><th style="text-align:left">Assumption</th><th style="text-align:left">Typed weeks (USD'000)</th><th class="cmt">Note</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td class="lab">${esc(r.label)} <span class="small">· ${esc((CATS.find(c=>c[0]===r.cat)||[,r.cat])[1])}</span></td><td style="text-align:left">${esc(ENT[r.e]||r.e)}</td><td style="text-align:left">${r.rule?`<span class="rulc" style="margin:0">${esc(ruleTxt(r.rule.rule))}</span>${ed1&&r.ix>=0?` <button type="button" class="lnk" data-eln="${esc(r.k)}">Change</button> · <button type="button" class="lnk" data-del="${esc(r.rule.id)}">Remove</button>`:""}`:""}${r.set?`${r.rule?"<br>":""}<span class="rulc" style="margin:0">${esc(r.set.chip||"Weekly values")}</span>${ed1?` <button type="button" class="lnk" data-del="${esc(r.set.id)}">Remove</button>`:""}`:""}${r.rule||r.set?"":"–"}</td><td style="text-align:left">${r.man.sort((a,b)=>a.w<b.w?-1:1).map(m=>`<span class="lg man" style="margin:0 4px 2px 0">${esc(dt(m.w))}: ${esc(f0(m.val))}</span>${ed1?`<button type="button" class="lnk" data-del="${esc(m.id)}" title="Clear this typed week">✕</button> `:""}`).join("")||"–"}</td><td class="cmt">${esc([r.rule&&r.rule.note,r.set&&r.set.note].concat(r.man.map(m=>m.note)).filter(Boolean).join("; "))}</td><td></td></tr>`).join("")}</tbody></table></div>`:`<p class="small" style="margin:0">None yet. In an entity's Cashflow view, open a block (▸) and use <b>Set assumption</b> on a line, or click a week to type a value.</p>`}</div>`}
function ruleTxt(r){const f=(FREQS.find(x=>x[0]===r.freq)||[,r.freq])[1];return `${f} · ${r.sign<0?"pay":"receive"} ${r.ccy} ${fk(Math.abs(+r.amt||0))}k${["M","Q","Y"].includes(r.freq)&&r.day?" · day "+r.day:""} · ${dt(r.start)}${r.freq==="1"?"":" to "+dt(r.end)}`}
function elLine(doc,key){const [e,cat,ix]=key.split("|");const raw=St.entdetail[doc.id].entities[e],ln=raw.lines[cat][+ix];return {e,cat,ix:+ix,ln,raw}}
function openElRule(doc,key){const L=elLine(doc,key),W=doc.weeks;const ex=St.items.find(i=>i.week===doc.id&&i.kind==="adj"&&i.mode==="rule"&&i.eline&&i.e===L.e&&i.eline.cat===L.cat&&elIdx(doc,L.e,L.cat,i.eline)===L.ix);
  const ccy=L.raw.ccy||"USD",fx=fxOf(ccy),nz=L.ln.v.filter(x=>Math.abs(x)>=0.05),cnt={};nz.forEach(x=>{const k=Math.round(Math.abs(x)/fx);cnt[k]=(cnt[k]||0)+1});const guess=nz.length?+Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0][0]:NaN;
  const r=ex?{...ex.rule}:{amt:guess,ccy,sign:nz.reduce((a,b)=>a+b,0)>0?1:-1,freq:"M",day:1,start:W[0],end:W[W.length-1]};
  M.st={mode:"erule",doc,key,L,ex,r,note:ex?ex.note||"":""};drawElRule()}
function readElRule(){const s=M.st,g=id=>$(id);if(!g("r-amt"))return;const v=parseNum(g("r-amt").value);s.r={...s.r,amt:isNaN(v)?NaN:Math.abs(v),ccy:g("r-ccy").value,sign:+g("r-sign").value,freq:g("r-freq").value,day:Math.min(31,Math.max(1,parseInt(g("r-day").value,10)||1)),start:g("r-start").value,end:g("r-end").value};s.note=g("r-note").value.trim()}
function elPrev(s){const doc=s.doc,n=Math.min(13,doc.weeks.length),W=doc.weeks.slice(0,n),mv=s.L.ln.v,r=s.r,sch=isNaN(r.amt)?{}:ruleSched(doc,r),i0=doc.weeks.indexOf(r.start),i1=r.freq==="1"?i0:doc.weeks.indexOf(r.end);
  const man=new Set(St.items.filter(i=>i.week===doc.id&&i.mode==="man"&&i.eline&&i.e===s.L.e&&i.eline.cat===s.L.cat&&elIdx(doc,s.L.e,s.L.cat,i.eline)===s.L.ix).map(i=>i.w));
  const nw=W.map((w,i)=>man.has(w)?null:i0>=0&&i>=i0&&i<=i1?(sch[w]||0):mv[i]);
  return `<div class="tw" style="margin-top:8px"><table class="hm"><thead><tr><th class="lab">USD'000</th>${W.map(w=>`<th class="n">${esc(dt(w))}</th>`).join("")}</tr></thead><tbody><tr><td class="lab">Model now</td>${W.map((w,i)=>`<td class="n">${esc(f0(mv[i]))}</td>`).join("")}</tr><tr class="grand"><td class="lab">With this assumption</td>${nw.map(v=>v===null?`<td class="n man" title="typed in for this week: it stays">typed</td>`:`<td class="n rul">${esc(f0(v))}</td>`).join("")}</tr></tbody></table></div>`}
function drawElRule(err){const s=M.st,r=s.r,doc=s.doc,L=s.L,ccy0=L.raw.ccy||"USD";
  $("modal").innerHTML=`<div class="ovl" data-close="1"><div class="mod" role="dialog" aria-modal="true" aria-labelledby="mt" style="max-width:860px">
   <div><div class="eyebrow">${esc(ENT[L.e]||L.e)} · ${esc((CATS.find(c=>c[0]===L.cat)||[,L.cat])[1])} · assumption for this line</div><h2 id="mt" style="font-size:19px">${esc(L.ln.label)}</h2></div>
   <div class="row"><label>Amount each time (thousands)<input class="f" id="r-amt" inputmode="decimal" value="${isNaN(r.amt)?"":esc(String(r.amt))}" placeholder="e.g. 20; 0 stops the line"></label><label>Currency<select class="f" id="r-ccy">${[...new Set([ccy0,"USD"])].map(c=>`<option${c===r.ccy?" selected":""}>${esc(c)}</option>`).join("")}</select></label><label>Type<select class="f" id="r-sign"><option value="-1"${r.sign<0?" selected":""}>Payment</option><option value="1"${r.sign>0?" selected":""}>Receipt</option></select></label></div>
   <div class="row"><label>How often<select class="f" id="r-freq">${FREQS.map(([k,l])=>`<option value="${k}"${r.freq===k?" selected":""}>${l}</option>`).join("")}</select></label><label id="r-dayl"${["M","Q","Y"].includes(r.freq)?"":" hidden"}>Day of month<input class="f" id="r-day" inputmode="numeric" value="${esc(String(r.day||1))}" style="max-width:90px"></label><label>${r.freq==="1"?"Week":"From"}<select class="f" id="r-start">${weekOpts(doc,r.start)}</select></label><label${r.freq==="1"?" hidden":""}>Until<select class="f" id="r-end">${weekOpts(doc,r.end)}</select></label></div>
   <label>Note (optional)<input class="f" id="r-note" value="${esc(s.note||"")}" maxlength="200" placeholder="e.g. new rent from January"></label>
   <p class="small" style="margin:6px 0 0">From the first to the last week chosen, this line becomes exactly this assumption: it replaces the model there, and weeks outside keep the model. Enter 0 to stop the line in those weeks. Monthly, quarterly and annual payments fall in the week holding that day; quarterly and annual count from the month of the From week. ${r.ccy!=="USD"?`Converted at ${esc(r.ccy)} ${esc(String(fxOf(r.ccy)))}. `:""}Weeks where you typed a value keep it.</p>
   <div id="r-prev">${elPrev(s)}</div>
   ${err?`<div class="err">${esc(err)}</div>`:""}
   <div class="acts"><div>${s.ex?`<button type="button" class="btn danger" data-rdel="1">Remove assumption (back to the model)</button>`:""}</div><div style="display:flex;gap:8px"><button type="button" class="btn" data-close="1">Cancel</button><button type="button" class="btn pri" data-rsave="1">Save and recalculate</button></div></div></div></div>`}
async function elRuleClick(e){const s=M.st;
  if(e.target.closest("[data-rdel]")){const id=s.ex.id;M.st=null;drawModal();await delItem(id);toast("Assumption removed: the line is back to the model.");return}
  if(!e.target.closest("[data-rsave]"))return;readElRule();const r=s.r,W=s.doc.weeks;
  if(isNaN(r.amt))return drawElRule("Enter the amount (0 stops the line).");if(r.freq!=="1"&&W.indexOf(r.end)<W.indexOf(r.start))return drawElRule("Until must be on or after From.");
  if(r.freq==="1")r.end=r.start;if(!["M","Q","Y"].includes(r.freq))delete r.day;
  const it={...(s.ex||{}),id:s.ex?s.ex.id:newId("eln"),week:s.doc.id,kind:"adj",sec:s.L.cat,line:"eadj",e:s.L.e,eline:{cat:s.L.cat,idx:s.L.ix,label:s.L.ln.label},mode:"rule",rule:{...r,fx:r.ccy==="USD"?1:fxOf(r.ccy)},label:s.L.ln.label+" · "+(ENT[s.L.e]||s.L.e)+" (assumption)",note:s.note,pay:{}};
  M.st=null;drawModal();try{await saveItem(it);toast("Assumption saved. Cashflow, entity cash and the board Excel recalculated.")}catch(_){toast("Could not save")}}
function openElMan(doc,key,i,cur){const L=elLine(doc,key.split("|").slice(0,3).join("|")),w=doc.weeks[i];
  const ex=St.items.find(x=>x.week===doc.id&&x.kind==="adj"&&x.mode==="man"&&x.w===w&&x.eline&&x.e===L.e&&x.eline.cat===L.cat&&elIdx(doc,L.e,L.cat,x.eline)===L.ix);
  const ccy=ex&&ex.ccy||L.raw.ccy||"USD",fx=ccy==="USD"?1:(ex&&+ex.fx||fxOf(ccy)),v0=ex?+ex.val:+cur;
  M.st={mode:"eman",doc,L,w,i,cur:+cur,ex,ccy,fx,amt:ex?(ex.lc!==undefined?Math.abs(+ex.lc):Math.abs(v0)/fx):NaN,sign:v0>0?1:-1};drawElMan()}
function drawElMan(err){const s=M.st,L=s.L,c0=L.raw.ccy||"USD";
  $("modal").innerHTML=`<div class="ovl" data-close="1"><div class="mod" role="dialog" aria-modal="true" aria-labelledby="mt">
   <div><div class="eyebrow">${esc(ENT[L.e]||L.e)} · week of ${esc(dty(s.w))} · typed value</div><h2 id="mt" style="font-size:19px">${esc(L.ln.label)}</h2></div>
   <div class="row"><label>Now (USD'000)<input class="f" value="${esc(f0(s.cur))}" readonly></label><label>Without your changes (USD'000)<input class="f" value="${esc(f0(L.ln.v[s.i]))}" readonly></label></div>
   <div class="row"><label>New amount (thousands)<input class="f" id="e-v" inputmode="decimal" value="${isNaN(s.amt)?"":esc(String(f3(s.amt)))}" placeholder="e.g. 25; 0 for nothing this week"></label><label>Currency<select class="f" id="e-c">${[...new Set([c0,"USD"])].map(c=>`<option${c===s.ccy?" selected":""}>${esc(c)}</option>`).join("")}</select></label><label>Type<select class="f" id="e-s"><option value="-1"${s.sign<0?" selected":""}>Payment</option><option value="1"${s.sign>0?" selected":""}>Receipt</option></select></label></div>
   <label>Reason (optional)<input class="f" id="e-n" maxlength="200" value="${esc(s.ex&&s.ex.note||"")}"></label>
   <p class="small" style="margin:6px 0 0">Only this week changes, and the cell turns orange. It wins over any assumption set for the line.${c0!=="USD"?` ${esc(c0)} is converted at ${esc(String(fxOf(c0)))}.`:""}</p>
   ${err?`<div class="err">${esc(err)}</div>`:""}
   <div class="acts"><div>${s.ex?`<button type="button" class="btn danger" data-mdelv="1">Clear the typed value</button>`:""}</div><div style="display:flex;gap:8px"><button type="button" class="btn" data-close="1">Cancel</button><button type="button" class="btn pri" data-msv="1">Save and recalculate</button></div></div></div></div>`;
  if(!err){const el=$("e-v");el.focus();el.select&&el.select()}}
async function elManClick(e){const s=M.st;
  if(e.target.closest("[data-mdelv]")){const id=s.ex.id;M.st=null;drawModal();await delItem(id);toast("Typed value cleared.");return}
  if(!e.target.closest("[data-msv]"))return;const a=parseNum($("e-v").value);if(isNaN(a))return drawElMan("Enter the amount (0 for nothing this week).");
  const ccy=$("e-c").value,fx=ccy==="USD"?1:(s.ex&&s.ex.ccy===ccy&&+s.ex.fx?+s.ex.fx:fxOf(ccy)),sg=+$("e-s").value,lc=sg*Math.abs(a);
  const it={...(s.ex||{}),id:s.ex?s.ex.id:newId("elm"),week:s.doc.id,kind:"adj",sec:s.L.cat,line:"eadj",e:s.L.e,eline:{cat:s.L.cat,idx:s.L.ix,label:s.L.ln.label},mode:"man",w:s.w,ccy,fx,lc:f3(lc),val:f3(lc*fx),label:s.L.ln.label+" · "+(ENT[s.L.e]||s.L.e)+" (typed, week of "+dt(s.w)+")",note:$("e-n").value.trim(),pay:{}};
  M.st=null;drawModal();try{await saveItem(it);toast("Saved for the week of "+dt(s.w)+". Cashflow recalculated.")}catch(_){toast("Could not save")}}
function openAdj(doc,key,i,ent,cur,lab){
  const [sid,lid]=key.split("/");const X=C(doc);const s=X.fc.sections.find(x=>x.id===sid);const l=s&&s.lines.find(x=>x.id===lid);if(!l)return;
  const w=doc.weeks[i];const by=(l.by||[]).slice().sort((a,b)=>Math.abs(b.v[i]||0)-Math.abs(a.v[i]||0));const e0=(by[0]&&Math.abs(by[0].v[i]||0)>0.5)?by[0].e:(l.by&&l.by[0]?l.by[0].e:"HTL");
  /* from an entity view, the amount shown there (that entity's) is the starting point, so the change is booked against it */
  const hc=cur!==undefined&&cur!==""&&!isNaN(+cur);M.st={mode:"adj",doc,sid,lid,label:lab||l.label,sec:s.label,w,cur:hc?+cur:l.v[i],e:ent||e0};drawAdj();
}
function drawAdj(err){const s=M.st;
  $("modal").innerHTML=`<div class="ovl" data-close="1"><div class="mod" role="dialog" aria-modal="true" aria-labelledby="mt">
   <div><div class="eyebrow">${esc(s.sec)} · week of ${esc(dty(s.w))}</div><h2 id="mt" style="font-size:19px">${esc(s.label)}</h2></div>
   <div class="row"><label>Current amount<input class="f" value="${esc(f0(s.cur))}" readonly></label><label>New amount<input class="f" id="a-v" inputmode="decimal" placeholder="Negative for a payment, e.g. -250"></label></div>
   <div class="row"><label>Entity that pays or collects<select class="f" id="a-e">${ENT_ORDER.map(e=>`<option value="${e}"${e===s.e?" selected":""}>${esc(ENT[e])}</option>`).join("")}</select></label><label>Reason<input class="f" id="a-n" maxlength="200" placeholder="e.g. supplier pushes the payment"></label></div>
   ${err?`<div class="err">${esc(err)}</div>`:""}
   <div class="acts"><span class="small">Saved as an adjustment; you can remove it at any time.</span><div style="display:flex;gap:8px"><button type="button" class="btn" data-close="1">Cancel</button><button type="button" class="btn pri" data-asave="1">Save and recalculate</button></div></div></div></div>`;
  if(!err)$("a-v").focus()}
async function adjClick(e){const s=M.st;if(!e.target.closest("[data-asave]"))return;const v=parseNum($("a-v").value);if(isNaN(v))return drawAdj("Enter the new amount.");
  const d=Math.round((v-s.cur)*1000)/1000;if(!d){M.st=null;drawModal();return}
  const it={id:newId("adj"),week:s.doc.id,kind:"adj",sec:s.sid,line:s.lid,label:s.label,e:$("a-e").value,note:$("a-n").value.trim(),pay:{[s.w]:d}};M.st=null;drawModal();
  try{await saveItem(it);toast(`Adjustment ${fs(d)} saved. Cashflow recalculated.`)}catch(_){toast("Could not save")}}

/* ---------- board version ---------- */
function boardHTML(){
  const yy=St.yy;St.yy=false;
  try{
  const doc0=St.weeks.find(w=>w.id===St.cur);const X0=C(doc0);const YH=St.horizon==="Y27";const ext=YH?extendDoc(doc0,X0):{doc:doc0,X:X0};
  const doc=ext.doc,X=ext.X,fc=X.fc,n=YH?doc.weeks.length:Math.min(13,doc.weeks.length);const pf13=prevForecast(doc0),pf=YH?null:pf13;const W=doc.weeks.slice(0,n);const n13=Math.min(13,doc0.weeks.length);
  /* v89: the PDF follows the scenario and the horizon of the page; past 13 weeks the tables go by month (cash = month end) */
  const scenTxt="Scenario: "+scName();const hzTxt=YH?"forecast to "+dty(W[n-1]):"13-week forecast";
  const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];const PC=[];
  if(YH){for(let i=0;i<n;i++){const k=W[i].slice(0,7);let c=PC[PC.length-1];if(!c||c.k!==k){c={k,lab:MN[+k.slice(5,7)-1]+" "+k.slice(2,4),ix:[]};PC.push(c)}c.ix.push(i)}}else for(let i=0;i<n;i++)PC.push({lab:dt(W[i]),ix:[i]});
  const pF=a=>PC.map(c=>c.ix.reduce((t,i)=>t+(+a[i]||0),0)),pE=a=>PC.map(c=>a[c.ix[c.ix.length-1]]),pB=a=>PC.map(c=>a[c.ix[0]]);const PL=PC.map(c=>c.lab);
  const ALT=otherCases().map(c=>({c,lab:CASES[c].lab,v:altGroupEop(doc0.id,n,c)})).filter(x=>x.v);
  let mi=0;for(let i=1;i<n;i++)if(fc.eop[i]<fc.eop[mi])mi=i;
  const strip=s=>s.replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  const tbl=(head,rows)=>`<table><thead><tr>${head.map((h,i)=>`<th${i?"":' class="l"'}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr class="${r.cls||""}">${r.c.map((c,i)=>`<td${i?"":' class="l"'}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const chart=cashChart({labels:W.map(dt),eop:fc.eop.slice(0,n),net:fc.net.slice(0,n),prev:pf?pf.fc.eop.slice(0,n):null,min:St.settings.minCash,minLabel:"Minimum cash"},1000);
  const kp=(l,v,d)=>`<div class="k"><div class="kl">${esc(l)}</div><div class="kv">${esc(v)}</div><div class="kd">${esc(d)}</div></div>`;
  const sumNote=note(doc,"summary");
  let p1=`<div class="page"><div class="top"><div><div class="eb">Heroes · Group treasury</div><h1>Cash flow ${esc(doc.label)} · ${esc(hzTxt)}</h1><div class="sub">Week of ${esc(dty(doc.weekStart))} · USD'000 · <b>${esc(scenTxt)}</b> · built ${esc(new Date().toISOString().slice(0,16).replace("T"," "))} UTC · page ${esc(PAGE_VER)}</div></div></div>
  <div class="kpis">${kp("Opening cash",fk(fc.bop[0]),"Actual bank balance")}${kp("Low point",fk(fc.eop[mi]),"Week of "+dty(doc.weeks[mi]))}${kp(YH?"Cash at "+dty(W[n-1]):"Cash at 13 weeks",fk(fc.eop[n-1]),pf?fs(fc.eop[n-1]-pf.fc.eop[n-1])+" vs previous forecast":ALT.map(x=>x.lab+": "+fk(x.v[n-1])).join(" · "))}${kp("Operating cash flow",fk(sum(fc.opfcf,n)),YH?n+" weeks":"13 weeks")}</div>
  <div class="chart">${chart}</div><div class="leg"><span><i></i>Closing cash ${esc(doc.label)}</span>${pf?`<span><i class="p"></i>Previous forecast</span>`:""}<span><i class="b"></i>Weekly net flow</span></div>
  <div class="two"><div><h2>Key points</h2><ul>${insights(doc0,X0.fc,pf13).map(x=>`<li>${esc(strip(x.t))}</li>`).join("")}</ul></div>${sumNote?`<div><h2>Commentary</h2><p>${esc(sumNote)}</p></div>`:""}</div></div>`;
  let p2=`<div class="page"><h2>${YH?"Cash flow by month":"13-week cash flow"} · ${esc(scenTxt)}</h2>`+tbl(["USD'000",...PL,"Total"],[{c:["Opening cash",...pB(fc.bop).map(f0),f0(fc.bop[0])],cls:"b"},...fc.sections.map(s=>({c:[s.label,...pF(s.total).map(f0),f0(sum(s.total,n))]})),{c:["Operating cash flow",...pF(fc.opfcf).map(f0),f0(sum(fc.opfcf,n))],cls:"b"},{c:["Net cash flow",...pF(fc.net).map(f0),f0(sum(fc.net,n))],cls:"b"},{c:["Closing cash",...pE(fc.eop).map(f0),f0(fc.eop[n-1])],cls:"g"}]);
  if(fc.entities)p2+=`<h2>Closing cash by entity</h2>`+tbl(["Entity","Opening",...PL],ENT_ORDER.filter(e=>fc.entities[e]).map(e=>({c:[ENT[e],f0(fc.entities[e].bop[0]),...pE(fc.entities[e].eop).map(f0)]})).concat([{c:["Group",f0(fc.bop[0]),...pE(fc.eop).map(f0)],cls:"g"}]).concat(ALT.map(x=>({c:["Group · "+x.lab,f0(fc.bop[0]),...pE(x.v).map(f0)],cls:"b"}))));
  p2+=`</div>`;
  let p3=`<div class="page"><h2>Reconciliation</h2>`;const orc=openingRecon(doc);
  if(orc)p3+=`<h3>Actual vs forecast · opening cash</h3>`+tbl(["Entity","Forecast","Actual bank","Difference","Explanation"],orc.rows.map(r=>({c:[ENT[r.e]||r.e,f0(r.prev),f0(r.real),fs(r.real-r.prev),note(doc,"open:"+r.e)]})).concat([{c:["Group",f0(orc.rows.reduce((a,b)=>a+b.prev,0)),f0(orc.rows.reduce((a,b)=>a+b.real,0)),fs(orc.rows.reduce((a,b)=>a+b.real-b.prev,0)),note(doc,"open:total")],cls:"g"}]));
  if(pf13){const fq=X0.fc,nq=n13;p3+=`<h3>New vs previous forecast · cash at 13 weeks</h3><div class="wfw">${wfHTML(bridge(fq,pf13,nq))}</div>`;
    p3+=tbl(["Block","Previous","New","Δ","Why it changes"],fq.sections.map(s=>{const ps=pf13.fc.sections.find(x=>x.id===s.id),a=ps?sum(ps.total,nq):0,b=sum(s.total,nq);return {c:[s.label,f0(a),f0(b),fs(b-a),note(doc,"fc:"+s.id)]}}))}
  p3+=`</div>`;
  const list=kind=>{const its=itemsOf(doc0,kind).filter(it=>nxOffNow()||!(St.scen==="sale"?it.scen==="nosale":it.scen==="sale")).map(it=>({it,v:W.reduce((a,w)=>a+(+((it.pay||{})[w])||0),0),w:Object.keys(it.pay||{}).filter(k=>W.includes(k)&&Math.abs(it.pay[k])>=0.5).sort()})).filter(x=>x.w.length).sort((a,b)=>a.w[0]<b.w[0]?-1:1);
    return tbl(["Item","Entity","Weeks","Amount"],its.map(x=>({cls:soIt(x.it)?"so so-"+soIt(x.it):"",c:[x.it.label,ENT[x.it.e]||x.it.e,x.w.length>4?dt(x.w[0])+" … "+dt(x.w[x.w.length-1])+" ("+x.w.length+")":x.w.map(dt).join(", "),f0(x.v)]})).concat([{c:["Total","","",f0(its.reduce((a,x)=>a+x.v,0))],cls:"g"}]))};
  let p4=`<div class="page"><div class="two"><div><h2>One-offs · ${YH?"to "+esc(dty(W[n-1])):"13 weeks"}</h2>${list("exc")}</div><div><h2>Taxes · ${YH?"to "+esc(dty(W[n-1])):"13 weeks"}</h2>${list("tax")}</div></div><p class="foot">Coloured = only in this case (case colour) or added by a button (purple).</p></div>`;
  let p5="";const m=St.months[0];
  if(m&&m.bridge){const B=bridgeLive(m);p5=`<div class="page"><h2>Cash bridge ${esc(m.fy||"")}</h2>`+tbl(["USD'000",...B.cols.map(colEn)],B.rows.map(r=>({c:[r.label,...r.v.map(f0)],cls:/^Starting|Ending/.test(r.label)?"b":""})))+`</div>`}
  const css=`@page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}body{font-family:Inter,system-ui,sans-serif;color:#14201C;margin:0;background:#fff;font-size:11px;--accent:#0E5E6F;--pos:#1E7A4C;--neg:#B4312A;--warn:#A86200;--line:#DDE1DA;--muted:#76827D;--ink:#14201C;--ink2:#47544F;--surface:#fff;--prev:#9AA5A0}
  .bar0{position:sticky;top:0;background:#14201C;color:#fff;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;font-size:13px}.bar0 button{font:inherit;font-weight:600;background:#fff;color:#14201C;border:0;border-radius:6px;padding:7px 12px;cursor:pointer}
  .page{padding:18px 22px;max-width:1120px;margin:0 auto;break-after:page;page-break-after:always}.page:last-child{break-after:auto}
  .eb{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#76827D;font-weight:600}h1{font-family:Manrope,Inter,sans-serif;font-size:22px;margin:2px 0}h2{font-family:Manrope,Inter,sans-serif;font-size:15px;margin:14px 0 8px;color:#0E5E6F}h3{font-size:12px;margin:12px 0 6px}.sub{color:#47544F}
  .top{border-bottom:2px solid #0E5E6F;padding-bottom:8px;margin-bottom:12px}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:10px}.k{border:1px solid #DDE1DA;border-radius:8px;padding:8px 10px}.kl{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#76827D;font-weight:600}.kv{font-family:Manrope,Inter,sans-serif;font-size:22px;font-weight:800}.kd{color:#47544F;font-size:10px}
  .chart svg{width:100%;height:auto;display:block}.leg{display:flex;gap:14px;color:#47544F;font-size:10px;margin:4px 0 8px}.leg i{display:inline-block;width:14px;border-top:2px solid #0E5E6F;vertical-align:middle;margin-right:5px}.leg i.p{border-top:2px dashed #9AA5A0}.leg i.b{width:9px;height:9px;border:0;background:#1E7A4C;opacity:.5}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:18px}ul{margin:0;padding-left:16px}li{margin-bottom:5px}
  table{width:100%;border-collapse:collapse;font-size:9.5px;margin-bottom:8px}th,td{padding:4px 5px;border-bottom:1px solid #DDE1DA;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}th{font-size:8.5px;text-transform:uppercase;color:#76827D;letter-spacing:.04em}.l{text-align:left;white-space:normal}tr.b td{font-weight:700}tr.g td{font-weight:800;background:#DCEDEF}tr.so-base td{background:#DDEFF2}tr.so-base td:first-child{box-shadow:inset 3px 0 0 #0E5E6F}tr.so-up td{background:#DCFAE6}tr.so-up td:first-child{box-shadow:inset 3px 0 0 #067647}tr.so-down td{background:#FEF0C7}tr.so-down td:first-child{box-shadow:inset 3px 0 0 #B54708}tr.so-bleed td{background:#F6E4DC}tr.so-bleed td:first-child{box-shadow:inset 3px 0 0 #7A2E0E}tr.so-lev td{background:#EBE9FE}tr.so-lev td:first-child{box-shadow:inset 3px 0 0 #5925DC}
  .wf{display:flex;flex-direction:column;gap:2px;max-width:760px}.wf .r{display:grid;grid-template-columns:220px 1fr 70px;gap:8px;align-items:center;min-height:20px}.wf .t{color:#47544F}.wf .end .t{font-weight:700;color:#14201C}.wf .trk{position:relative;height:12px}.wf .bar{position:absolute;top:0;height:12px;border-radius:2px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.wf .tot{background:#0E5E6F}.wf .up{background:#1E7A4C}.wf .dn{background:#B4312A}.wf .zero{position:absolute;top:-3px;bottom:-3px;width:1px;background:#47544F;opacity:.4}.wf .val{text-align:right}.neg{color:#B4312A}.pos{color:#1E7A4C}
  .foot{color:#76827D;font-size:9px;margin-top:10px}@media print{.bar0{display:none}.page{padding:0}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Heroes Cash Flow ${esc(doc.label)} · Board</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Inter:wght@400;600&display=swap"><style>${css}</style></head><body><div class="bar0"><span>Board version · ${esc(doc.label)}</span><button onclick="window.print()">Print or save as PDF</button></div>${p1}${p2}${p3}${p4}${p5}<div class="page" style="break-after:auto"><p class="foot">Prepared on ${esc(dty(new Date().toISOString().slice(0,10)))} from the Heroes weekly cash flow. USD'000. Source: ${esc(doc.source||"")}${X.changed?" · includes adjustments made in the dashboard":""}.</p></div></body></html>`;
  }finally{St.yy=yy}
}
/* v90 (Joanna 8 Dec: "el PDF tiene que ser idéntico a la tab de Summary"): the PDF is the Summary tab as it is drawn on the page (same scenario, horizon and scope),
   with the No sale rows by entity open, made static (no buttons, help or inputs) and scaled to fit the page */
function summaryPDF(){const sv=St.sec,so=St.open["sx:nos"];let out="";
  try{St.sec="summary";St.open["sx:nos"]=true;render();
    const live=document.getElementById("summary");if(!live)return boardHTML();
    const W0=Math.max(live.scrollWidth,live.clientWidth||0),cl=live.cloneNode(true);
    /* wide tables: scale each to its box instead of scrolling */
    const lw=[...live.querySelectorAll(".tw")],cw=[...cl.querySelectorAll(".tw")];lw.forEach((el,k)=>{const c=cw[k];if(!c)return;const sw=el.scrollWidth,w=el.clientWidth;c.style.overflow="visible";c.style.maxHeight="none";if(sw>w+2&&w>0)c.style.zoom=(w/sw).toFixed(4)});
    cl.querySelectorAll("details.how,.rcrg,.exmore,textarea[data-note]+.small,#sum-idf").forEach(x=>x.remove());/* Joanna 8 Dec: no HSBC facility in the exports */
    cl.querySelectorAll("button.tog").forEach(x=>x.remove());cl.querySelectorAll("button").forEach(x=>{const sp=document.createElement("span");sp.textContent=x.textContent;sp.className=x.className;x.replaceWith(sp)});
    cl.querySelectorAll("select").forEach(x=>{const sp=document.createElement("span");sp.textContent=x.options[x.selectedIndex]?x.options[x.selectedIndex].text:"";x.replaceWith(sp)});
    cl.querySelectorAll("input").forEach(x=>{const sp=document.createElement("b");sp.textContent=x.value;x.replaceWith(sp)});
    const lt=[...live.querySelectorAll("textarea")];cl.querySelectorAll("textarea").forEach((x,k)=>{const d=document.createElement("div");d.style.whiteSpace="pre-wrap";d.style.fontSize="13px";d.textContent=(lt[k]&&lt[k].value)||"–";x.replaceWith(d)});
    cl.querySelectorAll("[data-item],[data-go],[data-scope],[data-open]").forEach(x=>{x.removeAttribute("role");x.removeAttribute("tabindex")});
    const doc=St.weeks.find(w=>w.id===St.cur);const css=[...document.querySelectorAll("style")].map(x=>x.textContent).join("\n");
    const at=el=>[...el.attributes].map(a=>`${a.name}="${esc(a.value)}"`).join(" ");
    const z=W0>1480?(1480/W0).toFixed(4):"1";
    const scenTxt="Scenario: "+scName();
    const pr=`@page{size:A3 landscape;margin:8mm}html,body{background:#fff}#pdfw{width:${W0}px;zoom:${z};margin:0 auto}.card{break-inside:avoid;page-break-inside:avoid}.tw{overflow:visible!important;max-height:none!important}thead th{position:static!important}
      .bar0{position:sticky;top:0;z-index:9;background:#14201C;color:#fff;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;font:600 13px Inter,system-ui,sans-serif}.bar0 button{font:inherit;background:#fff;color:#14201C;border:0;border-radius:6px;padding:7px 12px;cursor:pointer}
      .pdfh{padding:6px 2px 12px;font:13px Inter,system-ui,sans-serif;color:#47544F}.pdfh b{font:800 20px Manrope,Inter,sans-serif;color:#14201C;display:block}
      @media print{.bar0{display:none}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
    out=`<!doctype html><html ${at(document.documentElement)}><head><meta charset="utf-8"><title>Heroes Cash Flow ${esc(doc.label)} · Summary</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Inter:wght@400;600&display=swap"><style>${css}\n${pr}</style></head><body ${at(document.body)}><div class="bar0"><span>Summary · ${esc(doc.label)} · ${esc(scenTxt)}</span><button onclick="window.print()">Print or save as PDF</button></div><div id="pdfw"><div class="pdfh"><b>Heroes · Cash flow ${esc(doc.label)} · Summary</b>Week of ${esc(dty(doc.weekStart))} · USD'000 · ${esc(scenTxt)} · ${St.horizon==="Y27"?"to "+esc(dty(HZ_END)):"13 weeks"} · ${St.scope==="GRP"?"Group":esc(ENT[St.scope]||St.scope)} · built ${esc(new Date().toISOString().slice(0,16).replace("T"," "))} UTC · page ${esc(PAGE_VER)}</div>${cl.outerHTML.replace(/<section([^>]*) hidden(="")?/,"<section$1")}</div></body></html>`}
  finally{St.sec=sv;if(so===undefined)delete St.open["sx:nos"];else St.open["sx:nos"]=so;render()}
  return out}
$("board").addEventListener("click",async()=>{
  if(!St.weeks.length)return;const doc=St.weeks.find(w=>w.id===St.cur);const html=summaryPDF();
  let dl=St.downloads;if(!dl){try{dl=await window.claude.use("downloads")}catch(_){dl=null}St.downloads=dl}
  if(!dl){toast("Download is not available in this view. Open it on claude.ai.");return}
  try{await dl.save({filename:`Heroes_Cashflow_${doc.label}_board.html`,data:html});toast("Downloaded. Open it and click “Print or save as PDF” (A3 landscape).")}
  catch(e){if(e&&e.code==="declined")return;toast(e&&e.code==="rate_limited"?"Wait a moment and try again":"Could not download")}
});

/* ---------- month-end close tabs from the model (Bridge Detail, Exceptionals, CF Mapping); Nov–Dec rebuilt live from this page ---------- */
const xcn=L=>[...L].reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0);
function xlLive(m,doc){
  let XL=m&&m.xl;if(!XL||!doc)return null;const sh={};
  for(const s of XL.sheets){const M=new Map(),F=new Map();for(const [r,cs] of s.rows)for(const [c,v,si,f] of cs){M.set(r+":"+c,{v,s:Object.assign({},XL.styles[si]||{})});if(f)F.set(r+":"+c,f)}sh[s.name]={s,M,F}}
  const g=(S,r,L)=>{const x=S.M.get(r+":"+xcn(L));return x&&typeof x.v==="number"?x.v:0};
  const setv=(S,r,L,v)=>{const k=r+":"+xcn(L);const x=S.M.get(k)||{v:null,s:{n:"#,##0;-#,##0;0"}};const old=typeof x.v==="number"?x.v:0;x.v=v;if(Math.abs(old-v)>0.05)x.s=Object.assign({},x.s,{bg:"E2EFDA"});S.M.set(k,x);S.F.delete(k)};
  /* the formula Excel gets for a cell set above (the value stays as its cached result) */
  const setf=(S,r,L,f)=>S.F.set(r+":"+xcn(L),f);const qn=n=>"'"+n.replace(/'/g,"''")+"'!";
  let lv=XL.live||{};
  if(lv.bridge&&sh[lv.bridge.sheet]&&!lv.bridge.defer){const b0=lv.bridge,bn=b0.sheet,at=b0.exc+1,S0=sh[bn];
    const RX=/((?:'[^']+'|[A-Za-z_][\w.]*)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(\w])/g,bq="'"+bn.replace(/'/g,"''")+"'!";
    const shiftF=(f,own)=>f.replace(RX,(m0,pre,d1,col,d2,row,off,str)=>{if(off>0&&/[\w$]/.test(str[off-1]))return m0;const mine=pre?(pre===bq||pre===bn+"!"):own;if(!mine||+row<at)return m0;return (pre||"")+d1+col+d2+(+row+1)});
    for(const n of Object.keys(sh)){const T=sh[n];if(n===bn){const M=new Map(),F=new Map();for(const [k,x] of T.M){const [r,c]=k.split(":").map(Number);M.set((r>=at?r+1:r)+":"+c,x)}for(const [k,f] of T.F){const [r,c]=k.split(":").map(Number);F.set((r>=at?r+1:r)+":"+c,shiftF(f,true))}T.M=M;T.F=F}
      else for(const [k,f] of T.F)if(f.includes(bn))T.F.set(k,shiftF(f,false))}
    for(const [k,x] of [...S0.M]){const [r,c]=k.split(":").map(Number);if(r===at-1){const v=c===2?"Exceptionals deferred or moved (Summary + Timing)":(typeof x.v==="number"||x.v===null?0:x.v);S0.M.set(at+":"+c,{v:c===2?v:(typeof x.v==="number"?0:null),s:Object.assign({},x.s||{})})}}
    const nb={};for(const [k,v] of Object.entries(b0))nb[k]=typeof v==="number"&&v>=at&&k!=="start"?v+1:v;nb.defer=at;
    for(const L of [b0.act]){const f=S0.F.get((at-1)+":"+xcn(L));if(f)S0.F.set(at+":"+xcn(L),f.replace(new RegExp("([A-Z]+)"+(at-1)+"\\b","g"),"$1"+at))}
    lv=Object.assign({},lv,{bridge:nb})}
  const XLo=XL;XL=Object.assign({},XLo,{live:lv});
  const E=lv.exc&&sh[lv.exc.sheet],B=lv.bridge&&sh[lv.bridge.sheet];
  if(E){const ex=lv.exc;const rowOf={};
    for(let r=ex.r0;r<=ex.r1;r++){const x=E.M.get(r+":2");if(x&&typeof x.v==="string")rowOf[x.v.trim().toLowerCase()]=r}
    const otherR=rowOf[String(ex.other||"Other").toLowerCase()];const items=itemsOf(doc,"exc");
    /* exceptional items, gross (hedge, AlixPartners and the rest by category, or by name when the category has no row). Timing moves and deferrals switched on are a separate bridge row (Joanna 7 Dec: Exceptionals paid is a difference, so they must not hide inside it) */
    const KW=[[/hedge/i,"hedge unwind"],[/alix/i,"alixpartners"],[/\bCH\b|crayhill/i,"ch fees"],[/sanlucar/i,"sanlucar fees"],[/stock clear/i,"stock clearance"]];
    const rowFor=it=>rowOf[String(it.cat||"").trim().toLowerCase()]||(KW.find(([re,k])=>re.test(it.label||"")&&rowOf[k])||[])[1]&&rowOf[KW.find(([re,k])=>re.test(it.label||"")&&rowOf[k])[1]]||otherR;
    /* Joanna 8 Dec: exceptionals already paid in past weeks of the live months come from the reconciliations (actual One-offs per entity, by line) */
    const past=[];const d0=new Date(doc.weeks[0]+"T00:00:00Z");
    for(const [rid,R] of Object.entries(St.recon||{})){if(!R||!R.periods||!R.entities||rid>doc.id)continue;const np=R.periods.length;
      R.periods.forEach((P,pi)=>{const t=new Date(rid+"T00:00:00Z");t.setUTCDate(t.getUTCDate()-7*(np-pi));const iso=t.toISOString().slice(0,10);if(t>=d0)return;
        for(const [e,H] of Object.entries(R.entities)){const o=H&&H.cats&&H.cats.one;if(!o||!o.act)continue;const tot=+o.act[pi]||0;if(Math.abs(tot)<0.05)continue;let used=0;
          for(const ln of o.actLines||[]){const v=+(ln.v||[])[pi]||0;if(Math.abs(v)<0.05)continue;used+=v;past.push({label:ln.label,cat:"",e,pay:{[iso]:v}})}
          if(Math.abs(tot-used)>=0.05)past.push({label:"Other",cat:"",e,pay:{[iso]:tot-used}})}})}
    for(const [mo,L] of Object.entries(ex.cols)){const acc={};
      for(const it of items)for(const [iso,a] of Object.entries(it.pay||{})){if(iso.slice(0,7)!==mo||doc.weeks.indexOf(iso)<0)continue;const r=rowFor(it);if(r)acc[r]=(acc[r]||0)-(+a||0)*1000}
      for(const it of past)for(const [iso,a] of Object.entries(it.pay)){if(iso.slice(0,7)!==mo)continue;const r=rowFor(it);if(r)acc[r]=(acc[r]||0)-(+a||0)*1000}
      let t=0;const cats=[...new Set(Object.values(rowOf))].filter(r=>!(ex.sums||[]).includes(r)&&r!==ex.check);for(const r of cats){const v=Math.round(acc[r]||0);t+=v;setv(E,r,L,v)}
      for(const r of ex.sums||[]){setv(E,r,L,t);if(cats.length)setf(E,r,L,`SUM(${cats.map(x=>L+x).join(",")})`)}if(ex.check){const ck=E.F.get(ex.check+":"+xcn(L));setv(E,ex.check,L,0);if(ck)setf(E,ex.check,L,ck)}}}
  if(B&&E){const b=lv.bridge,ex=lv.exc,Ls=Object.values(ex.cols);
    const rowE=lab=>{for(let r=ex.r0;r<=ex.r1;r++){const x=E.M.get(r+":2");if(x&&String(x.v).trim()===lab)return r}return 0};
    const tot=r=>r?Ls.reduce((a,L)=>a+g(E,r,L),0)/1000:0;
    const hedge=-tot(rowE(b.hedgeLabel)),alix=-tot(rowE(b.alixLabel)),all=-tot((ex.sums||[])[1]);
    setv(B,b.hedge,b.col,hedge);setv(B,b.alix,b.col,alix);setv(B,b.exc,b.col,all-hedge-alix);
    if(b.defer){const D=closeDefer(doc,lv.months||[]);setv(B,b.defer,b.col,Math.round(D.reduce((a,x)=>a+x.v,0)*10)/10)}
    /* Joanna 8 Dec: capital injections typed on the Funding tab for Nov–Dec go into the bridge's capital injection row (Excel: linked to the Funding sheet total) */
    {let fr=0;for(let r=b.start;r<=b.r1;r++){const x=B.M.get(r+":2");if(x&&/capital injection/i.test(String(x.v||"")))fr=r}
      if(fr){let fv=0;for(const it of itemsOf(doc).filter(i=>i.kind==="fund"))for(const [w,a] of Object.entries(it.pay||{}))if((lv.months||[]).includes(w.slice(0,7))&&doc.weeks.indexOf(w)>=0)fv+=+a||0;
        setv(B,fr,b.col,Math.round(fv*10)/10);setf(B,fr,b.col,"__FUND__")}}
    const QE=qn(ex.sheet),ef=r=>r?"("+Ls.map(L=>QE+L+r).join("+")+")/1000":"0",rH=rowE(b.hedgeLabel),rA=rowE(b.alixLabel),rS=(ex.sums||[])[1];
    setf(B,b.hedge,b.col,"-"+ef(rH));setf(B,b.alix,b.col,"-"+ef(rA));if(rS)setf(B,b.exc,b.col,`-${ef(rS)}-${b.col}${b.hedge}-${b.col}${b.alix}`);
    /* Joanna 8 Dec: Nov–Dec amounts she types for a bridge row (months doc field kover {row label: USD'000}); orange = typed */
    if(m.kover)for(const [lab,v] of Object.entries(m.kover)){if(typeof v!=="number"||!isFinite(v))continue;for(let r=b.start;r<=b.r1;r++){const x=B.M.get(r+":2");if(x&&String(x.v).trim()===lab){setv(B,r,b.col,v);const y=B.M.get(r+":"+xcn(b.col));y.s=Object.assign({},y.s,{bg:"FCE4D6"})}}}
    let s=0;for(let r=b.start;r<=b.r1;r++)s+=g(B,r,b.col);setv(B,b.calc,b.col,s);setf(B,b.calc,b.col,`SUM(${b.col}${b.start}:${b.col}${b.r1})`);
    const wi=doc.weeks.indexOf(b.eopWeek);if(wi<0)return null;setv(B,b.rep,b.col,C(doc).fc.eop[wi]);
    setv(B,b.unrec,b.col,Math.round(g(B,b.calc,b.col)-g(B,b.rep,b.col)));setf(B,b.unrec,b.col,`ROUND(${b.col}${b.calc}-${b.col}${b.rep},0)`);
    for(let r=b.r0;r<=b.r1;r++){setv(B,r,b.fy,g(B,r,b.act)+g(B,r,b.col));setf(B,r,b.fy,`${b.act}${r}+${b.col}${r}`)}
    let sf=0;for(let r=b.start;r<=b.r1;r++)sf+=g(B,r,b.fy);setv(B,b.calc,b.fy,sf);setf(B,b.calc,b.fy,`SUM(${b.fy}${b.start}:${b.fy}${b.r1})`);
    setv(B,b.rep,b.fy,g(B,b.rep,b.col));setf(B,b.rep,b.fy,b.col+b.rep);setv(B,b.unrec,b.fy,Math.round(g(B,b.calc,b.fy)-g(B,b.rep,b.fy)));setf(B,b.unrec,b.fy,`ROUND(${b.fy}${b.calc}-${b.fy}${b.rep},0)`)}
  return {XL,sh,g}}
/* Joanna 7 Dec: exceptional deferrals (potential items switched on in the Summary: postponed hedge, CH fees...) move cash out of Nov–Dec, so the close bridge must show them */
function closeDefer(doc,mos){if(!doc)return [];const out=[];for(const u of [...itemsOf(doc,"upl").filter(u=>u.inc&&!u.removed),...timAs(doc,"exc")]){let v=0;for(const [w,a] of Object.entries(u.pay||{}))if(mos.includes(w.slice(0,7))&&doc.weeks.indexOf(w)>=0)v+=+a||0;if(Math.abs(v)>=0.5)out.push({id:u.id,label:u.label+(u.kind==="upl"?" (deferral switched on in the Summary)":""),e:u.e,v:Math.round(v*10)/10})}return out.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))}
/* exceptional deferrals card (Cash bridge and P&L exceptionals → cash sub-tabs) */
function deferCard(B){if(!B||!B.defer)return "";const Dd=B.defer;return `<div class="card"><div class="shead"><h3>Exceptionals moved or deferred · Nov–Dec</h3><span class="small">USD'000 · Timing moves and deferrals switched on in the Summary. Their total is its own row of the bridge, below Exceptionals paid</span></div>
      <div class="tw"><table><thead><tr><th class="lab">USD'000</th><th class="n">Entity</th><th class="n">Nov–Dec</th></tr></thead><tbody>
      ${Dd.items.map(x=>`<tr><td class="lab">${esc(x.label)}</td><td class="n">${esc(x.e||"")}</td><td class="n">${esc(f0(x.v))}</td></tr>`).join("")||`<tr><td class="lab">None switched on</td><td></td><td class="n">–</td></tr>`}
      <tr class="tot"><td class="lab">Total moved or deferred (row in the bridge)</td><td></td><td class="n">${esc(f0(Dd.total))}</td></tr>
      <tr><td class="lab">Unreconciled without them</td><td></td><td class="n">${esc(f0(Dd.unBefore))}</td></tr>
      <tr class="grand"><td class="lab">Unreconciled now (with them, as in the bridge)</td><td></td><td class="n">${esc(f0(Dd.unAfter))}</td></tr></tbody></table></div>
      <p class="small" style="margin:6px 0 0">Hedge, AlixPartners and Exceptionals paid show the exceptional payments in full, before any deferral (Exceptionals paid is total exceptionals less hedge and AlixPartners). What you defer in the Summary or move in Timing is the row \u201cExceptionals deferred or moved (Summary + Timing)\u201d, with this total. What is still unreconciled comes from EBITDA, working capital, trade finance, interest and capex for Nov–Dec, which are still the WK49 model figures in Bridge Detail, and from the exceptionals paid in the November weeks before 30 Nov. It closes with the November and December P&L and balance sheet.</p></div>`}
/* the page's cash bridge with the Nov–Dec and FY columns taken from the live Bridge Detail */
function bridgeLive(m){const B=m&&m.bridge;if(!B)return B;const doc=St.weeks.find(w=>w.id===St.cur);let L;try{L=xlLive(m,doc)}catch(_){L=null}
  const b=L&&L.XL.live&&L.XL.live.bridge;const S=b&&L.sh[b.sheet];if(!S)return B;
  const byLab={};for(const [k,x] of S.M){const [r,c]=k.split(":").map(Number);if(c===2&&typeof x.v==="string"&&r>=b.start&&r<=b.unrec)byLab[x.v.trim()]=r}
  const fi=B.cols.length-1,ki=fi-1;
  const rows0=B.rows.slice();if(byLab['Exceptionals deferred or moved (Summary + Timing)']&&!rows0.some(r=>r.label==='Exceptionals deferred or moved (Summary + Timing)')){const ix=rows0.findIndex(r=>/^Exceptionals paid/.test(r.label));rows0.splice(ix<0?rows0.length-3:ix+1,0,{label:'Exceptionals deferred or moved (Summary + Timing)',v:B.cols.map(()=>0),defer:true})}
  const rows=rows0.map(row=>{const r=byLab[row.label.trim()];if(!r)return row;const v=row.v.slice();v[ki]=Math.round(L.g(S,r,b.col)*10)/10;v[fi]=Math.round(L.g(S,r,b.fy)*10)/10;return Object.assign({},row,{v})});
  const D=closeDefer(doc,L.XL.live.months||[]),dt0=Math.round(D.reduce((a,x)=>a+x.v,0)*10)/10,un=rows.find(r=>/Unreconciled/.test(r.label)),cal=rows.find(r=>/Calc/.test(r.label));
  const unAfter=un?un.v[ki]:0,unBefore=Math.round((unAfter-dt0)*10)/10;
  return Object.assign({},B,{cols:B.cols.map((c,i)=>i===ki?"Nov–Dec (forecast)":c),rows,defer:{items:D,total:dt0,unBefore,unAfter}})}
/* ---------- board version as an Excel workbook (same look as the Excel model: navy headers, grey subtotals, (negatives)) ---------- */
const PAGE_VER="v153";
const XL_SRC="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
let xlLoad=null;
const ZIP_SRC="https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js";let zipLoad=null;
function loadZip(){if(window.JSZip)return Promise.resolve(window.JSZip);if(!zipLoad)zipLoad=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=ZIP_SRC;const fail=()=>{zipLoad=null;s.remove();ko(new Error("load"))};const to=setTimeout(fail,20000);s.onload=()=>{clearTimeout(to);window.JSZip?ok(window.JSZip):fail()};s.onerror=()=>{clearTimeout(to);fail()};document.head.appendChild(s)});return zipLoad}
/* v90 (Joanna 8 Dec: "el gráfico tiene que ser dinámico como lo tengo yo"): native Excel charts that read the Summary cells, written into the file after ExcelJS (ExcelJS cannot make charts).
   XCH = list of chart specs filled while the Summary sheet is built. Also fixes sheetPr child order (tabColor, outlinePr, pageSetUpPr: ExcelJS writes outlinePr last, which Excel rejects and then wipes the sheet) and the outline flags (collapsed only on the summary row). */
let XCH=[];
const xEsc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function chXML(sp){
  const NS='xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const num=v=>(typeof v==="number"&&isFinite(v))?String(Math.round(v*1000)/1000):null;
  const numCache=(arr,fmt)=>`<c:numCache><c:formatCode>${xEsc(fmt||"General")}</c:formatCode><c:ptCount val="${arr.length}"/>${arr.map((v,i)=>num(v)===null?"":`<c:pt idx="${i}"><c:v>${num(v)}</c:v></c:pt>`).join("")}</c:numCache>`;
  const cat=sp.cat.str?`<c:cat><c:strRef><c:f>${xEsc(sp.cat.ref)}</c:f><c:strCache><c:ptCount val="${sp.cat.cache.length}"/>${sp.cat.cache.map((v,i)=>`<c:pt idx="${i}"><c:v>${xEsc(v)}</c:v></c:pt>`).join("")}</c:strCache></c:strRef></c:cat>`
    :`<c:cat><c:numRef><c:f>${xEsc(sp.cat.ref)}</c:f>${numCache(sp.cat.cache,sp.cat.fmt||"d mmm")}</c:numRef></c:cat>`;
  const fillSp=s=>s.noFill?`<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>`:s.type==="line"?`<c:spPr><a:ln w="${s.w||28575}" cap="rnd"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill>${s.dash?`<a:prstDash val="${s.dash}"/>`:""}<a:round/></a:ln></c:spPr>`:`<c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>`;
  const lbl=(s)=>s.labels?`<c:dLbls><c:numFmt formatCode="#,##0;(#,##0);;" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${s.lsz||700}" b="${s.lb?1:0}"><a:solidFill><a:srgbClr val="${s.lcol||"404040"}"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>${s.lpos?`<c:dLblPos val="${s.lpos}"/>`:""}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`:"";
  const ser=(s,i)=>{const tx=`<c:tx><c:v>${xEsc(s.name)}</c:v></c:tx>`,val=`<c:val><c:numRef><c:f>${xEsc(s.ref)}</c:f>${numCache(s.cache,"#,##0")}</c:numRef></c:val>`;
    return s.type==="line"?`<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}${fillSp(s)}<c:marker><c:symbol val="none"/></c:marker>${lbl(s)}${cat}${val}<c:smooth val="0"/></c:ser>`
      :`<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}${fillSp(s)}<c:invertIfNegative val="0"/>${lbl(s)}${cat}${val}</c:ser>`};
  const bars=sp.ser.map((s,i)=>[s,i]).filter(([s])=>s.type!=="line"),lines=sp.ser.map((s,i)=>[s,i]).filter(([s])=>s.type==="line");
  const AX=`<c:axId val="5001"/><c:axId val="5002"/>`;
  let pa="";
  if(bars.length)pa+=`<c:barChart><c:barDir val="${sp.barDir||"col"}"/><c:grouping val="${sp.stacked?"stacked":"clustered"}"/><c:varyColors val="0"/>${bars.map(([s,i])=>ser(s,i)).join("")}<c:gapWidth val="${sp.gap||60}"/><c:overlap val="${sp.stacked||sp.overlap?100:0}"/>${AX}</c:barChart>`;
  if(lines.length)pa+=`<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${lines.map(([s,i])=>ser(s,i)).join("")}<c:marker val="1"/>${AX}</c:lineChart>`;
  const hb=sp.barDir==="bar";
  const catAx=`<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="${hb?"maxMin":"minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${hb?"l":"b"}"/><c:numFmt formatCode="${xEsc(sp.cat.str?"General":(sp.cat.fmt||"d mmm"))}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
  const valAx=`<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${hb?"b":"l"}"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E7E7E7"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="5001"/><c:crosses val="${hb?"max":"autoZero"}"/><c:crossBetween val="between"/></c:valAx>`;
  const title=`<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-GB" sz="1200" b="1"><a:solidFill><a:srgbClr val="${sp.tcol||"1F3864"}"/></a:solidFill></a:rPr><a:t>${xEsc(sp.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`;
  const leg=sp.legendDel?"":`<c:legend><c:legendPos val="b"/>${sp.ser.map((s,i)=>s.noLegend?`<c:legendEntry><c:idx val="${i}"/><c:delete val="1"/></c:legendEntry>`:"").join("")}<c:overlay val="0"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr></c:legend>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace ${NS}><c:roundedCorners val="0"/><c:chart>${title}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${pa}${catAx}${valAx}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:plotArea>${leg}<c:plotVisOnly val="${sp.showHidden?0:1}"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>`}
async function addCharts(z,specs){
  if(!specs.length)return;
  const wbx=await z.file("xl/workbook.xml").async("string"),wbr=await z.file("xl/_rels/workbook.xml.rels").async("string");
  const sheetPath=name=>{const m=[...wbx.matchAll(/<sheet [^>]*name="([^"]*)"[^>]*r:id="([^"]*)"/g)].find(x=>x[1]===xEsc(name));if(!m)return null;const t=[...wbr.matchAll(/<Relationship [^>]*>/g)].map(x=>x[0]).find(x=>x.includes(`Id="${m[2]}"`));const tg=t&&(t.match(/Target="([^"]*)"/)||[])[1];return tg?("xl/"+tg.replace(/^\/?xl\//,"")).replace(/^xl\/\.\.\//,""):null};
  let ct=await z.file("[Content_Types].xml").async("string");
  const used=k=>Object.keys(z.files).filter(f=>new RegExp("^xl/"+k+"s/"+k+"\\d+\\.xml$").test(f)).map(f=>+f.match(/(\d+)\.xml$/)[1]);
  let nc=Math.max(0,...used("chart")),nd=Math.max(0,...used("drawing"));
  const bySheet={};for(const s of specs)(bySheet[s.sheet]=bySheet[s.sheet]||[]).push(s);
  for(const sh in bySheet){const sp=sheetPath(sh);if(!sp||!z.file(sp))continue;let sx=await z.file(sp).async("string");if(/<drawing /.test(sx))continue;
    nd++;const dPath=`xl/drawings/drawing${nd}.xml`;let anchors="",drel="";
    bySheet[sh].forEach((s,k)=>{nc++;z.file(`xl/charts/chart${nc}.xml`,chXML(s));ct=ct.replace("</Types>",`<Override PartName="/xl/charts/chart${nc}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>`);
      drel+=`<Relationship Id="rId${k+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${nc}.xml"/>`;
      anchors+=`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${s.from.c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${s.from.r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${s.to.c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${s.to.r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k+2}" name="Chart ${k+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${k+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`});
    z.file(dPath,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${anchors}</xdr:wsDr>`);
    z.file(`xl/drawings/_rels/drawing${nd}.xml.rels`,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drel}</Relationships>`);
    ct=ct.replace("</Types>",`<Override PartName="/${dPath}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
    const rp=sp.replace(/worksheets\/(sheet\d+\.xml)$/,"worksheets/_rels/$1.rels");let rx=z.file(rp)?await z.file(rp).async("string"):`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;
    const rid="rIdChX"+nd;rx=rx.replace("</Relationships>",`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${nd}.xml"/></Relationships>`);z.file(rp,rx);
    const tags=["<legacyDrawing","<legacyDrawingHF","<picture","<oleObjects","<controls","<webPublishItems","<tableParts","<extLst","</worksheet>"];let at=-1;for(const t of tags){const p=sx.indexOf(t);if(p>=0&&(at<0||p<at))at=p}
    sx=sx.slice(0,at)+`<drawing r:id="${rid}"/>`+sx.slice(at);z.file(sp,sx)}
  z.file("[Content_Types].xml",ct)}
function fixSheetXML(x){
  /* sheetPr children in schema order */
  x=x.replace(/<sheetPr([^>]*)>([\s\S]*?)<\/sheetPr>/,(m,a,b)=>{const g=t=>(b.match(new RegExp("<"+t+"[^>]*/>|<"+t+"[^>]*>[\\s\\S]*?</"+t+">"))||[""])[0];return `<sheetPr${a}>${g("tabColor")}${g("outlinePr")}${g("pageSetUpPr")}</sheetPr>`});
  /* 11 Dec (Overview blank in Excel): ExcelJS writes the data-bar x14 extLst before legacyDrawing (notes), which breaks the schema; keep plain data bars and put legacyDrawing before any extLst */
  x=x.replace(/<extLst><ext uri="\{B025F937-C7B1-47D3-B67F-A62EFF666E3E\}"[\s\S]*?<\/ext><\/extLst>/g,"");
  x=x.replace(/<extLst><ext uri="\{78C0D931-6437-407d-A8EE-F0AAD7539E65\}"[\s\S]*?<\/ext><\/extLst>/g,"");
  {const lg=x.match(/<legacyDrawing [^>]*\/>/),ex=x.indexOf("<extLst>",x.indexOf("</sheetData>"));if(lg&&ex>=0&&ex<x.indexOf(lg[0])){x=x.replace(lg[0],"");x=x.slice(0,ex)+lg[0]+x.slice(ex)}}
  if(!/outlineLevel="/.test(x.split("<sheetData")[1]||""))return x;
  /* outline: collapsed="1" only on the visible row just above a hidden detail block (summary rows above, summaryBelow=0) */
  x=x.replace(/ collapsed="1"/g,"");
  const rows=[...x.matchAll(/<row r="(\d+)"([^>]*)>/g)].map(m=>({r:+m[1],a:m[2],hid:/hidden="1"/.test(m[2]),lv:+((m[2].match(/outlineLevel="(\d+)"/)||[])[1]||0)}));
  const below=!/<outlinePr[^>]*summaryBelow="0"/.test(x);
  let mx=0;const col=new Set();rows.forEach((w,i)=>{mx=Math.max(mx,w.lv);if(w.hid)return;const nb=below?rows[i-1]:rows[i+1];if(nb&&nb.r===w.r+(below?-1:1)&&nb.hid&&nb.lv>w.lv)col.add(w.r)});
  x=x.replace(/<row r="(\d+)"([^>]*)>/g,(m,r,a)=>col.has(+r)?`<row r="${r}"${a} collapsed="1">`:m);
  x=x.replace(/(<sheetFormatPr[^>]*outlineLevelRow=")\d+(")/,"$1"+mx+"$2");
  return x}

/* Joanna 8 Dec ("no quiero notas de estas, sácalas"): explanatory note rows (italic text with no figures in the row) are cleared from the sheets this page builds */
function stripNotes(wb){const keep=["Bridge Detail","Exceptionals","CF Mapping","BS Detail"];
  for(const ws of wb.worksheets){if(keep.includes(ws.name))continue;
    ws.eachRow({includeEmpty:false},row=>{let fig=false;const notes=[];row.eachCell({includeEmpty:false},c=>{const v=c.value;if(v===null||v===undefined||v==="")return;
        if(typeof v==="number"||v instanceof Date||(typeof v==="object"&&(v.formula||v.sharedFormula)))fig=true;else if(typeof v==="string"&&c.font&&c.font.italic)notes.push(c)});
      if(!fig)for(const c of notes)c.value=null})}}
/* Joanna 8 Dec (Summary blank/repair in Excel): ExcelJS gives every picture the same a16:creationId; make them unique. If JSZip can't load, the file goes out as ExcelJS wrote it. */
async function fixXLSX(buf){try{const Z=await loadZip();const z=await Z.loadAsync(buf,{createFolders:false});let n=0;
  for(const f of Object.keys(z.files).filter(k=>/^xl\/drawings\/drawing\d+\.xml$/.test(k))){let x=await z.file(f).async("string");
    x=x.replace(/(<a16:creationId [^>]*id=")\{[0-9A-F-]+\}/g,(m,a)=>{n++;return a+"{00000000-0008-0000-0000-"+String(n).padStart(12,"0")+"}"});z.file(f,x)}
  for(const f of Object.keys(z.files).filter(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k))){const x=await z.file(f).async("string");z.file(f,fixSheetXML(x))}
  try{await addCharts(z,XCH)}catch(e){console.error("charts",e)}
  return await z.generateAsync({type:"uint8array",compression:"DEFLATE"})}catch(e){console.error("fixXLSX",e);return buf}}
function loadXL(){if(window.ExcelJS)return Promise.resolve(window.ExcelJS);if(!xlLoad)xlLoad=new Promise((ok,ko)=>{const s=document.createElement("script");s.src=XL_SRC;const fail=()=>{xlLoad=null;s.remove();ko(new Error("load"))};const to=setTimeout(fail,20000);s.onload=()=>{clearTimeout(to);window.ExcelJS?ok(window.ExcelJS):fail()};s.onerror=()=>{clearTimeout(to);fail()};document.head.appendChild(s)});return xlLoad}
const XC={navy:"1F3864",teal:"0E5E6F",grey:"F2F2F2",grand:"DDEBF7",negF:"F8E1DE",neg:"B4312A",lowF:"FFF2CC",low:"A86200",pos:"1E7A4C",posF:"DDF0E4",muted:"76827D",ink:"14201C",line:"D9D9D9",
  tab:{Summary:"0E5E6F","Consol. FCF":"1F3864","Cash by entity":"3C79B5",Transfers:"C2662D",Reconciliation:"6B5CA5","One-offs & taxes":"9A6B00","Nexxus deal":"0F7B8A","Where the cash goes":"0F7B8A","EBITDA to cash":"0F7B8A","2027 assumptions":"0F7B8A",Funding:"0F7B5A",Timing:"7A4E9E","Bridge Detail":"7A4E9E",Exceptionals:"A23B72","CF Mapping":"4B5563"},
  ent:{HTL:"1F3864",ONC:"B23A5B",KGP:"6B5CA5",BOB:"C2662D",SMO:"3C79B5",ILT:"9A6B00",TUT:"2F7D4F"}};
const NF='#,##0;(#,##0);"-"';
const LIGHT={"--bg":"#F4F5F2","--surface":"#FFFFFF","--sunk":"#EEF0EC","--line":"#DDE1DA","--ink":"#14201C","--ink2":"#47544F","--muted":"#76827D","--accent":"#0E5E6F","--accent-soft":"#DCEDEF","--pos":"#1E7A4C","--pos-soft":"#DDF0E4","--neg":"#B4312A","--neg-soft":"#F8E1DE","--warn":"#A86200","--warn-soft":"#F7EBD7","--prev":"#9AA5A0"};
function svgPNG(svg,W,H){return new Promise(ok=>{try{
  const s=svg.replace(/^<svg viewBox="([^"]+)" height="\d+"/,'<svg viewBox="$1"').replace(/var\((--[a-z0-9-]+)\)/g,(m,k)=>LIGHT[k]||"#76827D").replace("<svg ",`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial, sans-serif" `).replace(/font-family="JetBrains Mono,monospace"/g,'font-family="Arial, sans-serif"');
  const img=new Image();img.onload=()=>{try{const c=document.createElement("canvas");c.width=W*2;c.height=H*2;const g=c.getContext("2d");g.fillStyle="#FFFFFF";g.fillRect(0,0,c.width,c.height);g.scale(2,2);g.drawImage(img,0,0,W,H);ok(c.toDataURL("image/png"))}catch(_){ok(null)}};img.onerror=()=>ok(null);
  img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s)}catch(_){ok(null)}})}
async function boardXLSX(){
  const ExcelJS=await loadXL();const yy=St.yy;St.yy=false;
  try{
  const doc=St.weeks.find(w=>w.id===St.cur);const X=C(doc),fc=X.fc,pf=prevForecast(doc),n=St.horizon==="Y27"?doc.weeks.length:Math.min(13,doc.weeks.length),W=doc.weeks.slice(0,n);
  const mc=St.settings.minCash,em=St.settings.entityMin;
  const strip=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  const wb=new ExcelJS.Workbook();wb.creator="Heroes treasury";wb.created=new Date();
  const fill=a=>({type:"pattern",pattern:"solid",fgColor:{argb:"FF"+a}});
  const thin={style:"thin",color:{argb:"FF"+XC.line}};
  const dateOf=iso=>new Date(iso+"T00:00:00Z");
  const sheet=(name,frozenCols)=>{const ws=wb.addWorksheet(name,{properties:{tabColor:{argb:"FF"+(XC.tab[name]||XC.navy)}},views:[{state:"frozen",xSplit:frozenCols||0,ySplit:5,showGridLines:false}],pageSetup:{orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
    ws.getCell("B2").value=name==="Consol. FCF"?"Consolidated Cash Flow":name;ws.getCell("B2").font={bold:true,size:14,color:{argb:"FF"+(XC.tab[name]||XC.navy)}};
    ws.getCell("B3").value=`Heroes · ${doc.label} · week of ${dty(doc.weekStart)} · USD'000`;ws.getCell("B3").font={size:9,color:{argb:"FF"+XC.muted}};
    ws.getColumn(1).width=2;return ws};
  /* week header like the Excel: row 4 dates (d mmm), row 5 week numbers, navy with white bold text */
  const head=(ws,r,c0,labels,opt)=>{opt=opt||{};labels.forEach((l,i)=>{const c=ws.getCell(r,c0+i);c.value=l;c.fill=fill(opt.bg||XC.navy);c.font={bold:true,color:{argb:"FFFFFFFF"},size:opt.size||10};c.alignment={horizontal:i===0&&opt.left!==false?"left":"center",vertical:"middle",wrapText:!!opt.wrap};if(l instanceof Date)c.numFmt="d mmm"})};
  const weekHead=(ws,c0,first,extra)=>{head(ws,4,c0,[first,...W.map(dateOf),...(extra||[])]);head(ws,5,c0,["USD'000",...W.map((w,i)=>doc.weekNums?+doc.weekNums[i]:i+1),...(extra||[]).map(()=>"")]);ws.getRow(4).height=18};
  /* every number is either an input (the exact value, shown rounded) or a formula {f,v}: f is the Excel formula, v the dashboard value it must give */
  const r3=v=>Math.round(v*1000)/1000,FX=(f,v)=>({f,v});
  const CL=c=>{let s="";while(c>0){const m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=(c-m-1)/26}return s};
  const q=name=>"'"+name.replace(/'/g,"''")+"'!";
  const xval=v=>{if(v&&typeof v==="object"&&"f" in v){const n0=+v.v;return {formula:v.f,result:isNaN(n0)?0:r3(n0)}}return (v===null||v===undefined||isNaN(v))?null:r3(v)};
  /* set a formula on a cell already written (its value becomes the cached result); used for links to sheets written later */
  const setF=(ws,r,c,f)=>{const cell=ws.getCell(r,c);const cur=cell.value;const res=typeof cur==="number"?cur:cur&&typeof cur==="object"&&"result" in cur?cur.result:0;cell.value={formula:f,result:res}};
  const later=[],RG={};
  /* red below zero, amber below the minimum: conditional formatting, so it follows any change made in the Excel */
  const minCF=(ws,r,c1,c2,min)=>ws.addConditionalFormatting({ref:`${CL(c1)}${r}:${CL(c2)}${r}`,rules:[
    {type:"cellIs",operator:"lessThan",priority:1,stopIfTrue:true,formulae:["0"],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}},font:{bold:true,color:{argb:"FF"+XC.neg}}}},
    {type:"cellIs",operator:"lessThan",priority:2,formulae:[String(min)],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.lowF}},font:{color:{argb:"FF"+XC.low}}}}]});
  const put=(ws,r,c0,label,vals,st)=>{st=st||{};const L=ws.getCell(r,c0);L.value=label;L.font={bold:!!st.bold,italic:!!st.kid,size:st.kid?9:10,color:{argb:"FF"+(st.kid?XC.muted:st.lc||XC.ink)}};if(st.indent)L.alignment={indent:st.indent};
    vals.forEach((v,i)=>{const c=ws.getCell(r,c0+1+i);c.value=xval(v);c.numFmt=NF;c.font={bold:!!st.bold,italic:!!st.kid,size:st.kid?9:10,color:{argb:"FF"+(st.kid?XC.muted:XC.ink)}}});
    if(st.bg)for(let i=0;i<=vals.length;i++)ws.getCell(r,c0+i).fill=fill(st.bg);
    if(st.min!==undefined)minCF(ws,r,c0+1,c0+(st.minN||vals.length),st.min);
    if(st.top||st.bold)for(let i=0;i<=vals.length;i++)ws.getCell(r,c0+i).border={top:thin,bottom:st.grand?{style:"medium",color:{argb:"FF"+XC.navy}}:thin}};
  const sumL=(Lc,rows)=>rows.length?`SUM(${rows.map(x=>Lc+x).join(",")})`:"0";
  const widths=(ws,first,rest,n2)=>{ws.getColumn(2).width=first;for(let i=0;i<n2;i++)ws.getColumn(3+i).width=rest};
  const T=(v,k)=>sum(v,k||n);

  /* 1 · Summary: same order as the Summary tab (Joanna 7 Dec: "para que sea igual"): closing cash by entity with the exceptionals and taxes of each week,
     KPIs, chart, exceptional payments of the next 6 weeks, what moves cash, comment, potential uplift with what is included */
  const chartQ=[];XCH=[];
  /* 11 Dec (Joanna "el overview lo quiero IDÉNTICO en el excel descargable"): Overview sheet first, same content as the Overview tab: case cards (cash at Dec 27, lowest point, weeks under the minimum, main assumptions, buttons), common assumptions, weekly table per case (group cash with data bar + exceptionals with the detail as a cell note) and HTL Lite memo. Cash, KPIs and HTL Lite are formulas on the Summary sheet where its horizon covers the week. */
  {const OV=ovData(doc);const ks=OV.ks,OW=OV.W,mn=OV.mn,N=OW.length;const cur=St.scen==="nosale"?"down":(St.up?"up":"base");
    const ws=sheet("Overview");ws.properties.tabColor={argb:"FF101828"};ws.getCell("B1").value="Built "+new Date().toISOString().slice(0,16).replace("T"," ")+" UTC · page "+PAGE_VER;ws.getCell("B1").font={size:8,color:{argb:"FF"+XC.muted}};
    ws.getCell("B2").value="Overview · group cash by case";ws.getCell("B2").font={bold:true,size:18,color:{argb:"FF101828"}};
    ws.getCell("B3").value=`USD'000 · every week to ${dty(OW[N-1])} · each case with its own buttons (Refi, Shopify loan, GoGlobal) as you left them · pink cells = below the ${(mn/1000).toFixed(1)}M group minimum · next to each balance, that week's exceptionals in that case (the cell note has the detail)`;ws.getCell("B3").font={size:9,color:{argb:"FF"+XC.muted}};
    ws.getColumn(2).width=16;const cc=k=>3+2*k;ks.forEach((c,k)=>{ws.getColumn(cc(k)).width=30;ws.getColumn(cc(k)+1).width=12});const gapC=cc(ks.length),hlC=gapC+1;ws.getColumn(gapC).width=3;ws.getColumn(hlC).width=13;
    const strip2=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    const MF='#,##0.0,"M";-#,##0.0,"M"',DF="d mmm yy";
    /* minimum cash: one input cell, used by the KPIs and the pink cells */
    ws.getCell(4,2).value="Group minimum";ws.getCell(4,2).font={size:9,color:{argb:"FF"+XC.muted}};const mC=ws.getCell(4,3);mC.value=mn;mC.numFmt=NF;mC.font={bold:true,color:{argb:"FFD92D20"}};const mRef=`$C$4`;
    later.push(()=>{if(RG.sum&&RG.sum.mn)setF(ws,4,3,`${q("Summary")}${CL(3)}${RG.sum.mn}`)});
    /* weekly table position (rows) is needed by the card formulas */
    const I={};ks.forEach(c=>I[c]=caseNote(c,true));const nA=Math.max(...ks.map(c=>I[c].A.length));
    const r0=6,rA=r0+7,rL=rA+nA,rC=rL+2,rH=rC+2,rD=rH+1,rE=rD+N-1;
    const colRg=k=>`$${CL(cc(k))}$${rD}:$${CL(cc(k))}$${rE}`,wkRg=`$B$${rD}:$B$${rE}`;
    const cardF=(c,k,r,cs)=>{for(let j=0;j<2;j++){const x=ws.getCell(r,cc(k)+j);x.fill=fill(cs||CASES[c].bg)}};
    ks.forEach((c,k)=>{const K=CASES[c],a=OV.S[c]||[];if(!a.length)return;let li=0;a.forEach((v,i)=>{if(v<a[li])li=i});const under=a.filter(v=>v<mn).length,ui=a.findIndex(v=>v<mn);const C0=cc(k),C1=C0+1;
      ws.mergeCells(r0,C0,r0,C1);const h=ws.getCell(r0,C0);h.value=K.lab+" · group cash, USD";h.font={bold:true,size:13,color:{argb:"FFFFFFFF"}};h.fill=fill(K.col);h.alignment={vertical:"middle",indent:1};ws.getRow(r0).height=22;
      ws.mergeCells(r0+1,C0,r0+1,C1);const b=ws.getCell(r0+1,C0);b.value={formula:`${CL(C0)}${rE}`,result:r3(a[N-1])};b.numFmt=MF;b.font={bold:true,size:26,color:{argb:"FF"+K.col}};b.alignment={indent:1,vertical:"middle"};ws.getRow(r0+1).height=36;
      ws.mergeCells(r0+2,C0,r0+2,C1);const bs=ws.getCell(r0+2,C0);bs.value="at "+dty(OW[N-1]);bs.font={size:9,color:{argb:"FF"+XC.muted}};bs.alignment={indent:1};
      const kp=(r,l1,l2)=>{const x=ws.getCell(r,C0),y=ws.getCell(r,C1);x.value=l1;y.value=l2;[x,y].forEach(z=>{z.font={size:9,color:{argb:"FF475467"}};z.alignment={indent:1,wrapText:true}})};
      kp(r0+3,"Lowest point",`Weeks under the ${(mn/1000).toFixed(1)}M minimum`);
      {const x=ws.getCell(r0+4,C0);x.value={formula:`MIN(${colRg(k)})`,result:r3(a[li])};x.numFmt=MF;x.font={bold:true,size:14,color:{argb:"FF"+(a[li]<mn?"D92D20":"101828")}};x.alignment={indent:1};
       const y=ws.getCell(r0+4,C1);y.value={formula:`COUNTIF(${colRg(k)},"<"&${mRef})`,result:under};y.numFmt="0";y.font={bold:true,size:14,color:{argb:"FF"+(under?"D92D20":"101828")}};y.alignment={indent:1}}
      {const x=ws.getCell(r0+5,C0);x.value={formula:`INDEX(${wkRg},MATCH(MIN(${colRg(k)}),${colRg(k)},0))`,result:Date.parse(OW[li]+"T00:00:00Z")/864e5+25569};x.numFmt=DF;x.font={size:9,color:{argb:"FF667085"}};x.alignment={indent:1,horizontal:"left"};
       const y=ws.getCell(r0+5,C1);y.value=under?{formula:`INDEX(${wkRg},MATCH(1,INDEX((${colRg(k)}<${mRef})*1,0),0))`,result:Date.parse(OW[ui]+"T00:00:00Z")/864e5+25569}:"never";y.numFmt='"from "d mmm yy';y.font={size:9,color:{argb:"FF667085"}};y.alignment={indent:1,horizontal:"left"}}
      for(let r=r0+3;r<=r0+5;r++)cardF(c,k,r);
      I[c].A.forEach((t,j)=>{ws.mergeCells(rA+j,C0,rA+j,C1);const x=ws.getCell(rA+j,C0);x.value="• "+strip2(t);x.font={size:9,color:{argb:"FF344054"}};x.alignment={wrapText:true,vertical:"top",indent:1}});
      ws.mergeCells(rL,C0,rL,C1);const lv=ws.getCell(rL,C0);lv.value=I[c].lv.map(([kk,t])=>(I[c].L[kk]===true?"ON · ":"off · ")+strip2(t).split(":")[0]).join("   ");lv.font={size:8,bold:I[c].lv.some(([kk])=>I[c].L[kk]===true),color:{argb:"FF"+(I[c].lv.some(([kk])=>I[c].L[kk]===true)?"5925DC":"667085")}};lv.alignment={wrapText:true,indent:1};
      const bd={style:"medium",color:{argb:"FF"+K.col}};for(let r=r0;r<=rL;r++){const L=ws.getCell(r,C0),R=ws.getCell(r,C1);L.border=Object.assign({},L.border||{},{left:bd});R.border=Object.assign({},R.border||{},{right:bd})}
      for(let j=0;j<2;j++){const x=ws.getCell(rL,C0+j);x.border=Object.assign({},x.border||{},{bottom:bd})}});
    for(let j=0;j<nA;j++){const L=Math.max(...ks.map(c=>strip2(I[c].A[j]||"").length));ws.getRow(rA+j).height=Math.max(14,Math.ceil(L/52)*12+2)}ws.getRow(rL).height=24;
    {const com=I[ks[0]].common.map(strip2);ws.mergeCells(rC,2,rC,hlC);const x=ws.getCell(rC,2);x.value={richText:[{text:"Common to all cases\n",font:{bold:true,size:10,color:{argb:"FF101828"}}},{text:com.map(t=>"• "+t).join("\n"),font:{size:9,color:{argb:"FF344054"}}}]};x.alignment={wrapText:true,vertical:"top",indent:1};x.fill=fill("F9FAFB");x.border={top:thin,bottom:thin,left:thin,right:thin};
     ws.getRow(rC).height=16+com.reduce((s,t)=>s+Math.ceil(t.length/150)*12,0)}
    /* table header */
    {const hc=(c0,t,bg,fc2)=>{const x=ws.getCell(rH,c0);x.value=t;x.fill=fill(bg);x.font={bold:true,color:{argb:"FF"+(fc2||"FFFFFF")},size:10};x.alignment={horizontal:"center",vertical:"middle",wrapText:true}};
     hc(2,"Week","101828");ks.forEach((c,k)=>{hc(cc(k),CASES[c].lab+" · group cash",CASES[c].col);hc(cc(k)+1,"exceptionals",CASES[c].col)});
     hc(hlC,"HTL Lite · memo, "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][htlM()-1]+" 27","FCE7F6","C11574");ws.getRow(rH).height=30}
    const SW=W;let pm="";
    OW.forEach((w,i)=>{const r=rD+i,m=w.slice(0,7),nm=m!==pm;pm=m;const d=ws.getCell(r,2);d.value=dateOf(w);d.numFmt=DF;d.font={size:10,bold:nm,color:{argb:"FF344054"}};
      const inS=i<SW.length&&SW[i]===w;
      ks.forEach((c,k)=>{const v=+(OV.S[c]||[])[i]||0;const x=ws.getCell(r,cc(k));x.value=r3(v);x.numFmt=NF;x.font={bold:true,size:10};
        const nx=OV.NX[c][w];if(nx)x.note=`${OV.ORD(nx.k)} Nexxus payment · ${CASES[c].lab} · week of ${dty(w)}: ${fk(nx.v)}`;
        if(inS)later.push(()=>{const row=c===cur?RG.sum.g:((RG.sum.alt||[]).find(z=>z.lab===CASES[c].lab)||{}).r;if(row)setF(ws,r,cc(k),`${q("Summary")}${CL(3+i)}${row}`)});
        const a=(OV.E[c]||{})[w]||[];const y=ws.getCell(r,cc(k)+1);if(a.length){const t=a.reduce((s,z)=>s+z.v,0);y.value=r3(t);y.numFmt='+#,##0;-#,##0;"-"';y.font={bold:true,size:9,color:{argb:"FF344054"}};y.fill=fill("F2F4F7");y.alignment={horizontal:"right"};
          y.note=`Exceptionals · ${CASES[c].lab} · week of ${dty(w)}\n`+a.map(z=>`${z.e?z.e+" · ":""}${strip2(z.l)}: ${fk(z.v)}`).join("\n")+`\nTotal: ${fk(t)}`;
          if(c===cur&&inS)later.push(()=>{if(RG.sum.excT)setF(ws,r,cc(k)+1,`${q("Summary")}${CL(3+i)}${RG.sum.excT}`)})}});
      const h=ws.getCell(r,hlC);h.value=r3(OV.HL[i].cum);h.numFmt=NF;h.font={size:9,color:{argb:"FFC11574"}};if(inS)later.push(()=>{if(RG.sum.htl)setF(ws,r,hlC,`${q("Summary")}${CL(3+i)}${RG.sum.htl}`)});
      if(nm)for(let cI=2;cI<=hlC;cI++){if(cI===gapC)continue;const z=ws.getCell(r,cI);z.border={top:{style:"thin",color:{argb:"FF98A2B3"}}}}});
    /* bars and pink cells below the minimum, as in the tab (conditional formatting, so they follow any change) */
    const lo=Math.min(0,...ks.flatMap(c=>(OV.S[c]||[]).map(v=>+v||0))),hi=Math.max(mn,...ks.flatMap(c=>(OV.S[c]||[]).map(v=>+v||0)));
    ks.forEach((c,k)=>{const ref=`${CL(cc(k))}${rD}:${CL(cc(k))}${rE}`;
      ws.addConditionalFormatting({ref,rules:[{type:"expression",priority:1,formulae:[`${CL(cc(k))}${rD}<${mRef}`],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FFFEE4E2"}},font:{bold:true,color:{argb:"FFB42318"}}}},
        {type:"dataBar",priority:2,gradient:false,cfvo:[{type:"num",value:Math.floor(lo)},{type:"num",value:Math.ceil(hi)}],color:{argb:"FFC4CAD4"}}]})});
    {const ref=`${CL(hlC)}${rD}:${CL(hlC)}${rE}`;ws.addConditionalFormatting({ref,rules:[{type:"dataBar",priority:3,gradient:false,cfvo:[{type:"num",value:0},{type:"max"}],color:{argb:"FFE9A8D2"}}]})}
    ws.views=[{showGridLines:false}];
    ws.pageSetup={orientation:"portrait",fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}}

  {const ws=sheet("Summary");ws.views=[{state:"frozen",xSplit:2,ySplit:5,topLeftCell:"C6",activeCell:"C6",showGridLines:false}];ws.getCell("B1").value="Built "+new Date().toISOString().slice(0,16).replace("T"," ")+" UTC · page "+PAGE_VER;ws.getCell("B1").font={size:8,color:{argb:"FF"+XC.muted}};ws.getColumn(2).width=44;for(let i=0;i<=n+2;i++)ws.getColumn(3+i).width=10;
    ws.getCell("B2").value=`Group · cash over ${n} weeks`;ws.getCell("B2").font={bold:true,size:18,color:{argb:"FF"+XC.navy}};ws.getCell("B3").value=`${doc.label} · week of ${range(doc.weekStart)} ${doc.weekStart.slice(0,4)} · USD'000${" · Scenario: "+scName()}`;
    /* v89: no merges on Summary. v90: grouping back, with sheetPr in schema order and collapsed flags fixed after ExcelJS (fixSheetXML) */
    ws.properties.outlineProperties={summaryBelow:false,summaryRight:false};
    const sec=(r,t,col)=>{const c=ws.getCell(r,2);c.value=t;c.font={bold:true,size:12,color:{argb:"FF"+(col||XC.navy)}}};
    let r=5;RG.sum={};
    /* closing cash by entity: linked to Cash by entity */
    if(fc.entities){sec(r,"Closing cash by entity");ws.getCell(r,4).value="each entity block lists its lines under it · the exceptionals and taxes of each week are at the bottom"+" · coloured = only in this case, purple = added by a button";ws.getCell(r,4).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;RG.sum.hr=r;head(ws,r,2,["Entity",...W.map(dateOf),"Total"]);r++;
      const su={};for(const e of ENT_ORDER.filter(e=>fc.entities[e])){su[e]=r;const a2=fc.entities[e].eop.slice(0,n),mn=entMin(e);put(ws,r,2,ENT[e],a2,{min:mn});ws.getCell(r,2).border={left:{style:"thick",color:{argb:"FF"+XC.ent[e]}}};
        r++;
        const ed=X.ed&&X.ed[e];if(ed){const kid=(l,v)=>{put(ws,r,2,l,v.slice(0,n),{indent:1,kid:true});ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++};
          const r0=r;kid("Opening cash",fc.entities[e].bop);const cr=[];for(const [c,l] of CATS){const v=ed.cats[c];if(!v||!v.slice(0,n).some(x=>Math.abs(x)>=0.5))continue;if(c!=="ic")cr.push(r);kid(l,v)}
          const bs=preSweep(fc.entities[e],ed,n);if(bs){
            put(ws,r,2,"Cash position before sweeps",bs.c.map((v,i)=>cr.length?FX(`${CL(3)}${r0}+`+cr.map(x=>`SUM(${CL(3)}${x}:${CL(3+i)}${x})`).join("+"),v):v),{indent:1,kid:true,bold:true});ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}
      const gr=r;put(ws,r,2,"Group",fc.eop.slice(0,n).map((v,i)=>FX(sumL(CL(3+i),Object.values(su)),v)),{bold:true,grand:true,bg:XC.grand,min:mc});
      r++;
      RG.sum.g=gr;
      RG.sum.alt=[];for(const c of rowCases()){const ag=altGroupEop(doc.id,n,c);if(!ag)continue;const K=CASES[c];put(ws,r,2,"Group · "+K.lab+(K.scen==="sale"&&((St.levBy||{})[c]||{}).nexxus!==true?" (Nexxus off)":""),ag.map(v=>Math.round(v*10)/10),{bold:true,min:mc,bg:K.bg});RG.sum.alt.push({r,v:ag,lab:K.lab,col:K.col});r++;
        if(c==="down"&&St.scen==="sale"){const AV=altView(doc.id,n);if(AV)for(const e of ENT_ORDER.filter(e=>AV.ent[e])){const a2=AV.ent[e],mn=entMin(e);put(ws,r,2,ENT[e]+" · Downside",a2.map(v=>Math.round(v*10)/10),{indent:1,kid:true,min:mn});
          ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}
      put(ws,r,2,"Minimum cash (group)",W.map(()=>mc),{kid:true});RG.sum.mn=r;r++;
      /* Joanna 10 Dec: HTL Lite memo rows (not in the cash): weekly saving rows (grouped) and accumulated rows as formulas */
      {const M=itemsOf(doc,"memo").filter(it=>!it.removed).sort((p2,q2)=>(+p2.ord||0)-(+q2.ord||0));if(M.length){
        const hr=r;ws.getCell(r,2).value="HTL Lite savings · accumulated (memo, not in the cash) · start "+["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][htlM()-1]+" 2027";ws.getCell(r,2).font={bold:true,color:{argb:"FF"+XC.muted}};for(let i=0;i<=n;i++)ws.getCell(r,2+i).border={top:thin};r++;
        const wr=[];for(const it of M){const pp=memoPay(it);const v=W.map(w=>r3(+((pp||{})[w])||0));const DT=memoDet(it,W),dr=[];
          for(const [l,p] of DT){put(ws,r,2,l,W.map(w=>r3(+(p[w])||0)),{kid:true,indent:3});ws.getRow(r).outlineLevel=2;ws.getRow(r).hidden=true;dr.push(r);r++}
          put(ws,r,2,it.label+" · saving in the week",dr.length?W.map((_,i)=>FX(sumL(CL(3+i),dr),v[i])):v,{kid:true,indent:2});ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;wr.push(r);r++}
        const cr=[];M.forEach((it,k)=>{let run=0;const pp=memoPay(it);const v=W.map(w=>run+=+((pp||{})[w])||0);put(ws,r,2,it.label,W.map((_,i)=>FX(`SUM(${CL(3)}${wr[k]}:${CL(3+i)}${wr[k]})`,v[i])),{indent:1});cr.push(r);r++});
        const tv=W.map((_,i)=>M.reduce((a3,it)=>{const pp=memoPay(it);return a3+W.slice(0,i+1).reduce((p3,w)=>p3+(+((pp||{})[w])||0),0)},0));
        RG.sum.htl=r;put(ws,r,2,"Total HTL Lite savings",W.map((_,i)=>FX(sumL(CL(3+i),cr),tv[i])),{bold:true});for(const x of cr)ws.getRow(x).outlineLevel=1;
        for(let rr=hr;rr<=r;rr++)for(let i=0;i<=n;i++){const c=ws.getCell(rr,2+i);c.fill=fill("FDF2FA");c.font=Object.assign({},c.font||{},{color:{argb:"FFC11574"}})}r++}}
      /* Joanna 8 Dec: "Group excl. TUT" row removed */
      later.push(()=>{const ce=RG.ce;if(!ce)return;for(const e in su)if(ce.close[e])for(let i=0;i<n;i++)setF(ws,su[e],3+i,`${q("Cash by entity")}${CL(3+i)}${ce.close[e]}`)});
      /* the exceptionals and taxes of each week, stacked inside each week's column as in the Summary tab (Joanna 8 Dec: "identical to the tab"): per item a label row and an amount row linked to the One-offs & taxes sheet, then the week total */
      /* v90 (Joanna 8 Dec "agrúpame cosas, está súper confuso"): one row per exceptional / tax, grouped under a weekly total row (click + to open); values linked to One-offs & taxes */
      for(const [kind,lab] of [["exc","Exceptionals"],["tax","Taxes"]]){const its=excIts(doc,kind).map(it=>({it,v:W.map(w=>+((it.pay||{})[w])||0)})).filter(x=>x.v.some(y=>Math.abs(y)>=0.5)).sort((p2,q2)=>p2.v.findIndex(y=>Math.abs(y)>=0.5)-q2.v.findIndex(y=>Math.abs(y)>=0.5)||Math.abs(q2.v.reduce((a3,b3)=>a3+b3,0))-Math.abs(p2.v.reduce((a3,b3)=>a3+b3,0)));
        if(!its.length)continue;const hr=r;r++;const a1=r;
        for(const x of its){const lc=ws.getCell(r,2);lc.value=String(x.it.label||"")+" · "+String(x.it.e||"");lc.font={size:9,color:{argb:"FF"+XC.muted}};lc.alignment={indent:1};
          for(let i=0;i<n;i++){if(Math.abs(x.v[i])<0.5)continue;const c=ws.getCell(r,3+i);c.value=r3(x.v[i]);c.numFmt=NF;c.font={size:9,color:{argb:"FF"+(x.v[i]<0?XC.neg:XC.pos)}};
            const id=x.it.id,up=x.it.kind==="upl",row2=r,col=3+i;later.push(()=>{const row=up?RG.fuRow&&RG.fuRow[id]:RG.ooRow&&RG.ooRow[id];if(row)setF(ws,row2,col,`${q(up?"Funding":"One-offs & taxes")}${CL(4+i)}${row}`)})}
          const tc=ws.getCell(r,3+n);tc.value=xval(FX(`SUM(${CL(3)}${r}:${CL(2+n)}${r})`,x.v.reduce((a3,b3)=>a3+b3,0)));tc.numFmt=NF;tc.font={size:9,color:{argb:"FF"+XC.muted}};
          if(soIt(x.it)){const yf={type:"pattern",pattern:"solid",fgColor:{argb:"FF"+EXT[soIt(x.it)][1].slice(1)}};for(let i=0;i<=n;i++)ws.getCell(r,2+i).fill=yf}
          ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
        const b1=r-1;if(kind==="exc")RG.sum.excT=hr;put(ws,hr,2,`${lab} · ${its.length} items over ${n} weeks (+ to open)`,W.map((_,i)=>FX(`SUM(${CL(3+i)}${a1}:${CL(3+i)}${b1})`,its.reduce((a3,x)=>a3+x.v[i],0))),{bold:true});
        ws.getCell(hr,2).font={bold:true,color:{argb:"FF"+XC.tab["One-offs & taxes"]}};for(let i=0;i<=n;i++)ws.getCell(hr,2+i).border={top:thin};
        {const tc=ws.getCell(hr,3+n);tc.value=xval(FX(`SUM(${CL(3)}${hr}:${CL(2+n)}${hr})`,its.reduce((a3,x)=>a3+x.v.reduce((p3,q3)=>p3+q3,0),0)));tc.numFmt=NF;tc.font={bold:true}}
        /* Joanna 10 Dec: exceptionals of the other cases, in their colour, below the group and outside its total */
        if(kind==="exc")for(const it of otherExc(doc,"exc")){const v=W.map(w=>+((it.pay||{})[w])||0);if(!v.some(y=>Math.abs(y)>=0.5))continue;const k=ocKey(it),yf={type:"pattern",pattern:"solid",fgColor:{argb:"FF"+EXT[k][1].slice(1)}};
          const lc=ws.getCell(r,2);lc.value=String(it.label||"")+" · "+String(it.e||"")+" · "+ocTxt(it);lc.font={size:9,italic:true,color:{argb:"FF"+XC.muted}};lc.alignment={indent:1};
          for(let i=0;i<n;i++){if(Math.abs(v[i])<0.5)continue;const c=ws.getCell(r,3+i);c.value=r3(v[i]);c.numFmt=NF;c.font={size:9,italic:true,color:{argb:"FF"+XC.muted}}}
          const tc=ws.getCell(r,3+n);tc.value=xval(FX(`SUM(${CL(3)}${r}:${CL(2+n)}${r})`,v.reduce((a3,b3)=>a3+b3,0)));tc.numFmt=NF;tc.font={size:9,italic:true,color:{argb:"FF"+XC.muted}};
          for(let i=0;i<=n;i++)ws.getCell(r,2+i).fill=yf;ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}
      r++;
      ws.getCell(r,2).value=`Red: negative. Amber: below the minimum (entity ${fk(em)}k, Snuggle Me 250k, group ${fk(mc)}k). Before the transfers in the Transfers tab.`;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r+=2}
    /* KPIs as in the tab */
    const eop=fc.eop.slice(0,n);let mi=0;for(let i=1;i<n;i++)if(eop[i]<eop[mi])mi=i;
    const S=(()=>{const sv=St.scope;St.scope="GRP";try{return scopeData(doc,X,pf)}finally{St.scope=sv}})();const {inn,out}=inOut(S,n);const avgOut=-sum(out,n)/n;const negW=eop.filter(v=>v<0).length;
    const K=[["Cash today",fc.bop[0],"Actual bank balance at the start of the week",XC.teal],["Low point",eop[mi],"Week of "+dty(doc.weeks[mi]),eop[mi]<mc?XC.neg:XC.pos],["Weeks below zero",negW,`of ${n} · ${eop.filter(v=>v<mc).length} below the minimum cash`,negW?XC.neg:XC.pos],[(eop[mi]<mc?"Shortfall":"Headroom")+" vs minimum",eop[mi]-mc,"Low point vs "+fk(mc)+" minimum",eop[mi]<mc?XC.neg:XC.pos],["Weeks of cover",avgOut>0.5?Math.round(fc.bop[0]/avgOut*10)/10:"–",`Cash today ÷ average weekly payments (${fk(avgOut)})`,XC.tab.Transfers],[`Cash at ${n} weeks`,eop[n-1],pf?fs(eop[n-1]-pf.fc.eop[n-1])+" vs previous forecast":"",XC.navy]];
    const kr=r;K.forEach(([l,v,d,col],i)=>{const c0=2+(i?1+i*2:0),c1=i?c0+1:2;const a2=ws.getCell(kr,c0);a2.value=l.toUpperCase();a2.font={bold:true,size:9,color:{argb:"FFFFFFFF"}};a2.fill=fill(col);a2.alignment={horizontal:"left",vertical:"middle",indent:1};
      const b2=ws.getCell(kr+1,c0);b2.value=typeof v==="number"?Math.round(v*10)/10:v;b2.numFmt=l==="Weeks of cover"?"0.0":l==="Weeks below zero"?"0":NF;b2.font={bold:true,size:18,color:{argb:"FF"+col}};b2.alignment={horizontal:"left",indent:1};b2.fill=fill("F7F9FC");
      const c2=ws.getCell(kr+2,c0);c2.value=d;c2.font={size:8,color:{argb:"FF"+XC.muted}};c2.alignment={horizontal:"left",indent:1,wrapText:true};c2.fill=fill("F7F9FC")});
    ws.getRow(kr+1).height=28;ws.getRow(kr+2).height=24;
    if(RG.sum.g){const g=RG.sum.g,rg=`${CL(3)}${g}:${CL(2+n)}${g}`;setF(ws,kr+1,3+2,`MIN(${rg})`);setF(ws,kr+1,3+4,`COUNTIF(${rg},"<0")`);setF(ws,kr+1,3+6,`MIN(${rg})-${mc}`);setF(ws,kr+1,3+10,`${CL(2+n)}${g}`)}
    later.push(()=>{const ce=RG.ce;if(!ce)return;setF(ws,kr+1,2,Object.values(ce.open).map(o=>`${q("Cash by entity")}${CL(3)}${o}`).join("+"))});
    r=kr+4;
    /* Joanna 8 Dec (Summary blank in Excel): no pictures on the Summary sheet; the charts go on their own "Charts" sheet at the end */
    const pic=async(svg,H,rows,title)=>{const png=await svgPNG(svg,1000,H);if(png){chartQ.push({png,H,title:title||""});ws.getCell(r,2).value="→ chart in the Charts sheet";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r+=2}};
    sec(r,"When do I run short of cash?",XC.teal);r++;ws.getCell(r,2).value=`Line: closing cash ${doc.label}${pf?" · dashed grey: previous forecast":""} · red: negative week · amber: below the minimum cash (${fk(mc)}k)`;ws.getCell(r,2).font={size:9,color:{argb:"FF"+XC.muted}};r++;
    /* v90: native Excel chart reading the Summary rows (dynamic) */
    const xRef=rw=>`'Summary'!$${CL(3)}$${rw}:$${CL(2+n)}$${rw}`,xDates=W.map(w=>Date.parse(w+"T00:00:00Z")/864e5+25569),xTo=Math.min(3+n,30);
    if(RG.sum.hr&&RG.sum.g){const ser=[{name:"Closing cash · Group",ref:xRef(RG.sum.g),cache:eop,color:XC.teal,type:"line",labels:true,lpos:"t",w:31750,lsz:700}];
      for(const x of (RG.sum.alt||[]))ser.push({name:"Group · "+x.lab,ref:xRef(x.r),cache:x.v,color:x.col,type:"line",dash:"sysDash",w:19050});
      if(RG.sum.mn)ser.push({name:"Minimum cash",ref:xRef(RG.sum.mn),cache:W.map(()=>mc),color:XC.low,type:"line",dash:"dash",w:15875});
      const H=20;XCH.push({sheet:"Summary",title:"When do I run short of cash?",from:{c:1,r:r-1},to:{c:xTo,r:r-1+H},cat:{ref:xRef(RG.sum.hr),cache:xDates,fmt:"d mmm"},ser});r+=H+1}
    /* exceptionals, whole period */
    {const hz=n,rows=[];for(const it of excIts(doc,"exc"))W.slice(0,hz).forEach((w,i)=>{const v=+((it.pay||{})[w])||0;if(Math.abs(v)>=0.5)rows.push({w,i,it,v})});rows.sort((a2,b2)=>a2.i-b2.i||a2.v-b2.v);
      r++;sec(r,`Exceptionals · next ${hz} weeks (payments and receipts)`+(rows.length?` · ${new Set(rows.map(x=>x.it.id)).size} items, ${rows.length} payments · net ${fk(rows.reduce((a2,x)=>a2+x.v,0))}`:""),XC.tab["One-offs & taxes"]);r++;head(ws,r,2,["Item","Week","Category","Entity","Amount"]);r++;
      for(const x of rows){ws.getCell(r,2).value=x.it.label;ws.getCell(r,3).value=dateOf(x.w);ws.getCell(r,3).numFmt="d mmm";ws.getCell(r,4).value=x.it.kind==="tim"?"Timing":x.it.cat||"One-off";ws.getCell(r,5).value=x.it.e;const c=ws.getCell(r,6);c.value=r3(x.v);c.numFmt=NF;c.font={color:{argb:"FF"+(x.v<0?XC.neg:XC.pos)}};if(soIt(x.it)){const yf={type:"pattern",pattern:"solid",fgColor:{argb:"FF"+EXT[soIt(x.it)][1].slice(1)}};for(let k2=2;k2<=6;k2++)ws.getCell(r,k2).fill=yf}r++}
      if(!rows.length){ws.getCell(r,2).value="Nothing material in these weeks.";r++}}
    r++;sec(r,"Which weeks burn cash?",XC.teal);r++;ws.getCell(r,2).value="Green: inflows · red: outflows · line: net";ws.getCell(r,2).font={size:9,color:{argb:"FF"+XC.muted}};r++;
    {const ir=r;put(ws,r,2,"Inflows",W.map((_,i)=>r3(inn[i]||0)),{});r++;const orr=r;put(ws,r,2,"Outflows",W.map((_,i)=>r3(out[i]||0)),{});r++;const nr=r;
      put(ws,r,2,"Net cash flow",W.map((_,i)=>FX(`${CL(3+i)}${ir}+${CL(3+i)}${orr}`,(inn[i]||0)+(out[i]||0))),{bold:true});r++;
      if(RG.sum.hr){const H=16;XCH.push({sheet:"Summary",title:"Which weeks burn cash?",from:{c:1,r:r-1},to:{c:xTo,r:r-1+H},cat:{ref:xRef(RG.sum.hr),cache:xDates,fmt:"d mmm"},overlap:true,gap:40,
        ser:[{name:"Inflows",ref:xRef(ir),cache:W.map((_,i)=>inn[i]||0),color:"7FBF9A",type:"bar"},{name:"Outflows",ref:xRef(orr),cache:W.map((_,i)=>out[i]||0),color:"E39A93",type:"bar"},{name:"Net",ref:xRef(nr),cache:W.map((_,i)=>(inn[i]||0)+(out[i]||0)),color:XC.navy,type:"line",w:22225,labels:true,lpos:"t"}]});r+=H+1}}
    /* what moves cash: the same steps as the tab (wfSteps), each block opens into its lines or items (grouped rows, closed) */
    {const st=wfSteps(doc,X,S,eop,n,0,n-1);const AVw=altView(doc.id,n),altS=AVw?AVw.steps:null;const WK=wfWeekly(doc,X,S,n),AW=AVw?AVw.wk:null;
      r++;sec(r,`What moves cash? · pick the period in the yellow cells`,XC.navy);r++;
      /* From / To: any week of the horizon (list from the dates row at the top of the sheet) */
      const hrD=RG.sum.hr,pr=r,H=`$${CL(3)}$${hrD}:$${CL(2+n)}$${hrD}`,FROM=`$C$${pr}`,TO=`$D$${pr}`;
      ws.getCell(pr,2).value="Period · From / To (week starting)";ws.getCell(pr,2).font={bold:true};
      for(const [cc,w] of [[3,W[0]],[4,W[n-1]]]){const c=ws.getCell(pr,cc);c.value=dateOf(w);c.numFmt="d mmm yy";c.fill=fill("FFF2CC");c.font={bold:true,color:{argb:"FF0000FF"}};c.border={top:thin,bottom:thin,left:thin,right:thin}}
      ws.dataValidations.add(`C${pr}:D${pr}`,{type:"list",allowBlank:false,showErrorMessage:true,formulae:[H]});
      r++;
      head(ws,r,2,altS?["Group · USD'000",CASES[curCase()].lab,"Downside","Difference"]:["Group","USD'000"]);r++;
      const pend=[];const ser=(rr,col,arr)=>{pend.push({rr,col,arr})};const sumA=a=>a.reduce((x,y)=>x+y,0);
      const stepArr=(D,x)=>{if(!D)return null;if(x.id&&D.upl[x.id])return D.upl[x.id];if(x.k&&D.step[x.k])return D.step[x.k];if(/^Other \(not in a block/.test(x.t))return D.res;return D.bop.map(()=>0)};
      const kidArr=(D,x,k)=>{if(!D)return null;const m=D.K[x.k]||{};const key=k.id?"id:"+k.id:"t:"+k.t;return m[key]||null};
      let opR=[],dnR=[],upR=[],c0=null,subR=null,c13=null,phase=0;const rec=[];const cols=altS?[3,4]:[3];
      const tf=(t,col)=>t.replace(/#/g,CL(col));
      const putF=(rr,tmpl,val,col)=>{const c=ws.getCell(rr,col);c.value={formula:tf(tmpl,col),result:r3(val)};c.numFmt=NF};
      for(const x of st){const rr=r;const c=ws.getCell(r,3);c.numFmt=NF;let label=x.t;
        const aStep=altS?altS.find(z=>z.t===x.t):null;
        if(x.tot&&phase===0){label="Cash at the start of the period";for(const col of cols)pend.push({rr,col,arr:col===3?WK.bop:AW.bop,bop:true});c0=rr;phase=1}
        else if(x.sub){const t=opR.length?opR.map(q2=>`#${q2}`).join("+"):"0";putF(rr,t,x.v,3);if(altS)putF(rr,t,aStep?aStep.v:0,4);subR=rr;phase=2}
        else if(x.tot&&phase===2){label="Cash at the end of the period";const t=`#${c0}+#${subR}${dnR.map(q2=>`+#${q2}`).join("")}`;putF(rr,t,x.v,3);if(altS)putF(rr,t,aStep?aStep.v:AVw.eop[n-1],4);c13=rr;phase=3}
        else if(x.tot&&phase===3){const t=`#${c13}${upR.map(q2=>`+#${q2}`).join("")}`;putF(rr,t,x.v,3);if(altS)putF(rr,t,aStep?aStep.v:0,4)}
        else{ser(rr,3,stepArr(WK,x));if(altS)ser(rr,4,stepArr(AW,x));(phase===1?opR:phase===2?dnR:upR).push(rr);c.font={color:{argb:"FF"+(x.v<0?XC.neg:XC.pos)}}}
        ws.getCell(r,2).value=label;
        if(x.tot||x.sub){ws.getCell(r,2).font={bold:true};for(const col of [3,...(altS?[4,5]:[])]){const cc=ws.getCell(r,col);cc.font={bold:true};cc.fill=fill(x.sub?XC.grey:XC.grand)}ws.getCell(r,2).fill=fill(x.sub?XC.grey:XC.grand)}
        if(altS){const f=ws.getCell(r,5);f.value={formula:`C${r}-D${r}`,result:0};f.numFmt=NF}
        rec.push({row:rr,t:label,v:x.v,tot:!!x.tot,sub:!!x.sub});r++;
        /* lines inside the block: each one adds up its weeks; the last "Other" line is what is left, so the lines always add up to the block */
        if(!x.tot&&!x.sub&&x.k){const kidsC=(x.kids||[]).slice().sort((p2,q2)=>Math.abs(q2.v)-Math.abs(p2.v));const keys=new Set();const kr=[];
          for(const k of kidsC){const isRest=/^(Other \(not split by line\)|In the model, not entered as items)$/.test(k.t);kr.push({k,isRest,label:"    "+k.t+(k.e?" · "+k.e:"")});if(!isRest)keys.add(k.id?"id:"+k.id:"t:"+k.t)}
          if(AW){const m=AW.K[x.k]||{};const a2=aStep&&aStep.kids||[];for(const k of a2){const key=k.id?"id:"+k.id:"t:"+k.t;if(keys.has(key)||/^(Other \(not split by line\)|In the model, not entered as items)$/.test(k.t)||Math.abs(k.v)<0.5)continue;keys.add(key);kr.splice(kr.length-(kr.length&&kr[kr.length-1].isRest?1:0),0,{k,isRest:false,label:"    "+k.t+(k.e?" · "+k.e:"")})}}
          if(!kr.some(z=>z.isRest))kr.push({k:{t:"Other (not split by line)"},isRest:true,label:"    Other (not split by line)"});
          for(const D of [[3,WK],[4,AW]]){if(!D[1])continue;const [col,DD]=D;const sa=stepArr(DD,x);let used=DD.bop.map(()=>0);
            kr.forEach((z,ix)=>{z.rows=z.rows||{};if(z.isRest)return;const a=kidArr(DD,x,z.k)||DD.bop.map(()=>0);z[col]=a;used=used.map((u,q)=>u+a[q])});
            for(const z of kr)if(z.isRest)z[col]=sa.map((v,q)=>v-used[q])}
          for(const z of kr){if(Math.abs(sumA(z[3]||[0]))<0.5&&(!AW||Math.abs(sumA(z[4]||[0]))<0.5))continue;ws.getCell(r,2).value=z.label;ws.getCell(r,2).font={size:9,color:{argb:"FF"+XC.muted}};
            for(const col of cols){ser(r,col,z[col]);ws.getCell(r,col).font={size:9,color:{argb:"FF"+XC.muted}}}
            if(altS){const f=ws.getCell(r,5);f.value={formula:`C${r}-D${r}`,result:0};f.numFmt=NF;f.font={size:9,color:{argb:"FF"+XC.muted}}}
            ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}
      ws.getCell(r,2).value="The + on the left of a block opens the lines inside it. Operating blocks first, then financing, interest, tax, one-offs, funding and intercompany, as in the dashboard. Downside = the Downside case for the same weeks.";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
      /* weekly data behind the period filter (grouped, closed) */
      {r++;ws.getCell(r,2).value="Weekly data behind the period filter (+ to open)";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
        const memo=new Map();
        for(const p of pend){const a=p.arr||W.map(()=>0);let dr=memo.get(a);if(!dr){dr=r;memo.set(a,r);ws.getCell(r,2).value=`${p.bop?"Opening cash":"row "+p.rr} · ${p.col===3?CASES[curCase()].lab:"Downside"}`;ws.getCell(r,2).font={size:8,color:{argb:"FF"+XC.muted}};
            for(let i=0;i<n;i++){const c=ws.getCell(r,3+i);c.value=Math.round((+a[i]||0)*1000)/1000;c.numFmt=NF;c.font={size:8,color:{argb:"FF"+XC.muted}}}ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
          const rg=`$${CL(3)}$${dr}:$${CL(2+n)}$${dr}`;const c=ws.getCell(p.rr,p.col);
          c.value=p.bop?{formula:`INDEX(${rg},MATCH(${FROM},${H},0))`,result:r3(a[0]||0)}:{formula:`SUMIFS(${rg},${H},">="&${FROM},${H},"<="&${TO})`,result:r3(sumA(a.map(v=>Math.round((+v||0)*1000)/1000)))};c.numFmt=NF}
        /* fix cached values of the sums and differences now that every input has its exact cache */
        const val=(rr,col)=>{const v=ws.getCell(rr,col).value;return typeof v==="number"?v:v&&typeof v==="object"?(+v.result||0):0};
        for(let rr=pr+2;rr<r;rr++)for(const col of cols){const c=ws.getCell(rr,col);const v=c.value;if(v&&typeof v==="object"&&v.formula&&/^[A-Z]+\d+(\+[A-Z]+\d+)*$|^0$/.test(v.formula)){const t=v.formula==="0"?0:v.formula.split("+").reduce((a,ref)=>{const m=ref.match(/^([A-Z]+)(\d+)$/);return a+val(+m[2],col)},0);c.value={formula:v.formula,result:r3(t)}}}
        if(altS)for(let rr=pr+2;rr<r;rr++){const f=ws.getCell(rr,5);if(f.value&&f.value.formula===`C${rr}-D${rr}`)f.value={formula:f.value.formula,result:r3(val(rr,3)-val(rr,4))}}}
      /* v90: waterfall chart (native, dynamic) from a grouped chart-data block: base (invisible) + increase + decrease + totals */
      const steps=rec.filter(z=>!z.sub);if(steps.length>1){ws.getCell(r,2).value="Chart data · waterfall (+ to open)";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};
        ["Value","Level","Base","Increase","Decrease","Total"].forEach((h,k)=>{const c=ws.getCell(r,3+k);c.value=h;c.font={italic:true,size:8,color:{argb:"FF"+XC.muted}}});r++;const a1=r;let lv=0;const C2={lab:[],b:[],u:[],d:[],t:[]};
        steps.forEach((z,k)=>{const T=z.tot||k===0;const prev=lv;lv=T?z.v:lv+z.v;ws.getCell(r,2).value={formula:`B${z.row}`,result:String(z.t)};
          const set=(c,f,v)=>{const x=ws.getCell(r,c);x.value={formula:f,result:Math.round(v*1000)/1000};x.numFmt=NF;x.font={size:8,color:{argb:"FF"+XC.muted}}};
          set(3,`C${z.row}`,z.v);set(4,T?`C${r}`:`D${r-1}+C${r}`,lv);
          const b=T?0:Math.min(prev,lv),u=T?0:Math.max(z.v,0),d=T?0:Math.max(-z.v,0),t=T?z.v:0;
          set(5,T?"0":`MIN(D${r-1},D${r})`,b);set(6,T?"0":`MAX(C${r},0)`,u);set(7,T?"0":`MAX(-C${r},0)`,d);set(8,T?`C${r}`:"0",t);
          C2.lab.push(String(z.t));C2.b.push(b);C2.u.push(u);C2.d.push(d);C2.t.push(t);ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++});
        const b1=r-1,cr=k=>`'Summary'!$${CL(k)}$${a1}:$${CL(k)}$${b1}`,H=Math.max(14,Math.ceil(steps.length*1.4)+4);
        XCH.push({sheet:"Summary",title:"What moves cash in the period",barDir:"bar",stacked:true,gap:40,showHidden:true,from:{c:1,r:r},to:{c:Math.min(xTo,13),r:r+H},cat:{str:true,ref:cr(2),cache:C2.lab},
          ser:[{name:"Base",ref:cr(5),cache:C2.b,noFill:true,noLegend:true,type:"bar"},{name:"Increase",ref:cr(6),cache:C2.u,color:"1E7A4C",type:"bar",labels:true,lcol:"1E7A4C"},{name:"Decrease",ref:cr(7),cache:C2.d,color:"B4312A",type:"bar",labels:true,lcol:"B4312A"},{name:"Cash",ref:cr(8),cache:C2.t,color:XC.navy,type:"bar",labels:true,lb:true}]});
        r+=H+2}}
    {const sn=note(doc,"summary")||"";r++;sec(r,"Comment for the week");r++;const c=ws.getCell(r,2);c.value=sn||"–";c.alignment={wrapText:true,vertical:"top"};ws.getRow(r).height=Math.min(400,Math.max(30,Math.ceil(sn.length/45)*13));r++}
    /* potential uplift: the same columns and rows as the tab (Item, Likelihood, Cashflow, weeks, Total) */
    {const ups=itemsOf(doc,"upl").filter(u=>!u.removed).sort((a2,b2)=>LIKS.indexOf(a2.lik||"Medium")-LIKS.indexOf(b2.lik||"Medium"));
      if(ups.length&&RG.sum.g){r++;sec(r,"Potential uplift",XC.tab.Funding);r++;
        const WC0=5,WL=i=>CL(WC0+i),TC=CL(WC0+n),EN=CL(WC0+n+1),LK=CL(3),IN=CL(4);
        head(ws,r,2,["Item","Likelihood","Cashflow",...W.map(dateOf),"Total","Entity"]);r++;const a1=r;
        const putW=(rr,label,vals,st)=>{st=st||{};ws.getCell(rr,2).value=label;if(st.bold)ws.getCell(rr,2).font={bold:true};vals.forEach((v,i)=>{const c=ws.getCell(rr,WC0+i);c.value=xval(v);c.numFmt=NF;const nv=typeof v==="object"&&v?v.result:v;if(st.min!==undefined&&typeof nv==="number"){c.font={bold:!!st.bold,color:{argb:"FF"+(nv<0?XC.neg:nv<st.min?XC.low:XC.ink)}}}else if(st.bold)c.font={bold:true}});if(st.bg)for(let i=0;i<=n+3;i++)ws.getCell(rr,2+i).fill=fill(st.bg)};
        for(const u of ups){const v=W.map(w=>+((u.pay||{})[w])||0);putW(r,`${u.label} · ${ENT[u.e]||u.e}`,v.map(r3));ws.getCell(r,3).value=u.lik||"Medium";const stc=ws.getCell(r,4);stc.value=u.inc?"Included":"Excluded";stc.font={bold:true,color:{argb:"FF"+(u.inc?XC.pos:XC.muted)}};
          const t=ws.getCell(r,WC0+n);t.value=xval(FX(`SUM(${WL(0)}${r}:${WL(n-1)}${r})`,v.reduce((p2,q2)=>p2+q2,0)));t.numFmt=NF;ws.getCell(r,WC0+n+1).value=u.e;if(u.inc)for(let i=0;i<=n+3;i++)ws.getCell(r,2+i).fill=fill(XC.posF);r++}
        const b1=r-1;
        putW(r,"Total potential uplift",W.map((_,i)=>FX(`SUM(${WL(i)}${a1}:${WL(i)}${b1})`,ups.reduce((p2,u)=>p2+(+((u.pay||{})[W[i]])||0),0))),{bold:true,bg:XC.grey});{const t=ws.getCell(r,WC0+n);t.value=xval(FX(`SUM(${WL(0)}${r}:${WL(n-1)}${r})`,ups.reduce((p2,u)=>p2+W.reduce((p3,w)=>p3+(+((u.pay||{})[w])||0),0),0)));t.numFmt=NF;t.font={bold:true}}r++;
        const path=sel=>{let c=0;return eop.map((x,i)=>x+(c+=ups.filter(u=>!u.inc&&sel(u)).reduce((a2,u)=>a2+(+((u.pay||{})[W[i]])||0),0)))};
        const cum=(i,cond)=>{const t=[];for(let j=0;j<=i;j++)t.push(`SUMIFS(${WL(j)}${a1}:${WL(j)}${b1},${IN}${a1}:${IN}${b1},"Excluded"${cond})`);return t.join("+")};
        const nInc=ups.filter(u=>u.inc).length,anyX=ups.some(u=>!u.inc);
        const g=RG.sum.g;putW(r,`Group · Closing cash · forecast${nInc?` (includes ${nInc} item${nInc>1?"s":""} switched on)`:""}`,eop.map((v,i)=>FX(`${CL(3+i)}${g}`,v)),{bold:true,min:mc});r++;
        if(anyX){putW(r,"Group · Closing cash · with all uplift, incl. Low",path(()=>true).map((v,i)=>FX(`${CL(3+i)}${g}+${cum(i,"")}`,v)),{bold:true,min:mc,bg:XC.grand});r++}
        if(RG.sum.gx){const te=fc.entities.TUT.eop,gx=RG.sum.gx;putW(r,"Excl. TUT · Closing cash · forecast",eop.map((v,i)=>FX(`${CL(3+i)}${gx}`,v-(+te[i]||0))),{bold:true,min:mc,bg:"FCE9D9"});r++;
          if(ups.some(u=>!u.inc&&u.e!=="TUT")){putW(r,"Excl. TUT · Closing cash · with all uplift, incl. Low",path(u=>u.e!=="TUT").map((v,i)=>FX(`${CL(3+i)}${gx}+${cum(i,`,${EN}${a1}:${EN}${b1},"<>TUT"`)}`,v-(+te[i]||0))),{bold:true,min:mc,bg:"FCE9D9"});r++}}
        ws.getCell(r,2).value="Included items are in Funding (and so in Cash by entity, Consol. FCF and the table at the top). Excluded items only show in the rows above. Switch an item on or off in the dashboard (Summary tab), not here.";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++}}
    /* Joanna 8 Dec: "en la tab de Summary en el Excel no quiero HSBC facility" (it stays in the Funding tab) */
    for(const x of []){r++;sec(r,`HSBC ID facility · ${ENT[x.it.e]||x.it.e} · how much can be drawn`,XC.tab.Funding);ws.getCell(r,8).value=`${x.c}'000 · limit ${x.lim?x.c+" "+fk(x.lim)+"k":"not set"} · redraws and detail in the dashboard Funding tab`;ws.getCell(r,8).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
      head(ws,r,2,[`${x.c}'000`,...W.map(dateOf)]);r++;
      const S=x.S,s0=S[0]||{},C=idfCust(S),col=i=>CL(3+i),kid=(l,v)=>{put(ws,r,2,l,v.map(r3),{indent:1,kid:true});r++};
      const secR=t=>{ws.getCell(r,2).value=t;ws.getCell(r,2).font={bold:true,size:10,color:{argb:"FF"+XC.navy}};r++};
      /* step 1: what we owe HSBC */
      secR("1 · What we owe HSBC");const os=r;put(ws,r,2,"Owed at the start of the week",S.map(v=>r3(v.open)),{});r++;
      const rp=r;put(ws,r,2,"− Repaid by the financed customers' payments",S.map(v=>r3(-v.repay)),{});r++;
      const rd=r;put(ws,r,2,"+ Redraws typed in the dashboard (Funding tab)",S.map(v=>r3(v.draw)),{});r++;
      const o=r;put(ws,r,2,"= Owed at the end of the week",S.map((v,i)=>FX(`${col(i)}${os}+${col(i)}${rp}+${col(i)}${rd}`,v.close)),{bold:true});r++;
      for(let i=1;i<S.length;i++)ws.getCell(os,3+i).value={formula:`${col(i-1)}${o}`,result:r3(S[i].open)};
      /* step 2: how much HSBC will lend */
      let up;
      if(s0.hasB){const ap=Math.round(s0.adv*100);secR(`2 · How much HSBC will lend · ${ap}% of the invoices the financed customers owe us`);
        const ar=r;put(ws,r,2,"Advance rate (input, one cell)",[s0.adv],{kid:true});ws.getCell(r,3).numFmt="0%";r++;
        const bk=r;put(ws,r,2,"Invoices owed at the start (input, one cell) · NetSuite Open AR not yet due",[r3(+x.it.idf.book||0)],{kid:true});r++;
        const st=r;put(ws,r,2,"Invoices they owe us at the start of the week",S.map((v,i)=>i?r3(v.bopen/v.adv):FX(`$C$${bk}`,v.bopen/v.adv)),{});r++;
        const iv=r;r++;const i0=r;for(const c of C)kid(`${c.l} · paid ${c.t} weeks after the invoice`,c.inv);const i1=r-1;
        put(ws,iv,2,"+ New invoices · the sales we forecast (+ opens each customer)",S.map((v,i)=>C.length?FX(`SUM(${col(i)}${i0}:${col(i)}${i1})`,v.inv):0),{});
        const cv=r;r++;const c0=r;for(const c of C)kid(c.l,c.v.map(v=>-v));const c1=r-1;
        put(ws,cv,2,"− Invoices paid · the collections we forecast (+ opens each customer)",S.map((v,i)=>C.length?FX(`SUM(${col(i)}${c0}:${col(i)}${c1})`,-v.fin):0),{});
        const en=r;put(ws,r,2,"= Invoices they owe us at the end of the week",S.map((v,i)=>FX(`${col(i)}${st}+${col(i)}${iv}+${col(i)}${cv}`,v.bclose/v.adv)),{bold:true});r++;
        for(let i=1;i<S.length;i++)ws.getCell(st,3+i).value={formula:`${col(i-1)}${en}`,result:r3(S[i].bopen/S[i].adv)};
        const bs=r;put(ws,r,2,`× ${ap}% = what HSBC lends against them`,S.map((v,i)=>FX(`${col(i)}${en}*$C$${ar}`,v.bclose)),{});r++;
        if(x.lim){const lr=r;put(ws,r,2,"Facility limit",S.map(()=>x.lim),{kid:true});r++;up=r;put(ws,r,2,"HSBC lends us up to · the lower of the two",S.map((v,i)=>FX(`MIN(${col(i)}${bs},${col(i)}${lr})`,v.upTo)),{bold:true});r++}
        else{up=r;put(ws,r,2,"HSBC lends us up to",S.map((v,i)=>FX(`${col(i)}${bs}`,v.upTo)),{bold:true});r++}}
      else{secR("2 · How much HSBC will lend");up=r;put(ws,r,2,"Facility limit",S.map(()=>x.lim||0),{bold:true});r++}
      /* step 3: what we can still draw */
      secR("3 · What we can still draw");
      put(ws,r,2,"HSBC lends us up to (step 2)",S.map((v,i)=>FX(`${col(i)}${up}`,v.upTo)),{});const u3=r;r++;
      put(ws,r,2,"− Owed at the end of the week (step 1)",S.map((v,i)=>FX(`-${col(i)}${o}`,-v.close)),{});const o3=r;r++;
      put(ws,r,2,"= Available to draw",S.map((v,i)=>FX(`${col(i)}${u3}+${col(i)}${o3}`,v.avail)),{bold:true,bg:XC.grey});r++;
      put(ws,r,2,`Available to draw · USD'000 at ${x.fx}`,S.map((v,i)=>FX(`${col(i)}${r-1}*${x.fx}`,v.avail*x.fx)),{kid:true});r++;
      ws.getCell(r,2).value=`How it works: 1) what we owe HSBC goes down with the financed customers' payments and up with any redraw. 2) HSBC lends ${Math.round((s0.adv||0.8)*100)}% of the invoices those customers still owe us: new invoices (the sales we forecast, collected one payment term later) add to it, payments take it away, never above the limit. 3) What we can still draw = 2 − 1. The + on the left opens each customer.`;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++}}

  /* 2 · Consol. FCF, same layout as the Excel sheet: the lines are the inputs, every subtotal, total and balance is a formula */
  const tie=(v,parts)=>{for(let i=0;i<n;i++)if(Math.abs((+v[i]||0)-parts.reduce((a,p)=>a+(+p[i]||0),0))>0.01)return false;return true};
  {const ws=sheet("Consol. FCF",2);widths(ws,38,10,n+1);weekHead(ws,2,"Consolidated Cash Flow",["Total"]);let r=7;if(srcOf(doc)){const c3=ws.getCell(2,3);c3.value="Yellow = from actual invoices / bills (Open AR, Open AP, Flexport Capital bills, HSBC loan bonds)";c3.fill=fill("FFF3BF");c3.font={size:9};const c4=ws.getCell(3,3);c4.value="Green = forecast / assumption";c4.fill=fill("DCFCE7");c4.font={size:9}}
    const c1=CL(3),cn=CL(2+n);const co=RG.co={bop:{},eop:{},fund:{},efcf:{}};
    /* st.f(L,i) = formula of the week in column L (null: keep the value); the Total column adds the weeks unless st.tf says otherwise */
    const row=(label,v,st)=>{st=st||{};const r0=r;const vals=v.slice(0,n).map((x,i)=>{const f=st.f&&st.f(CL(3+i),i);return f?FX(f,x):x});
      vals.push(FX(st.tf?st.tf(r0):`SUM(${c1}${r0}:${cn}${r0})`,st.tot!==undefined?st.tot:T(v)));
      put(ws,r,2,label,vals,st);ws.getCell(r,3+n).fill=fill(st.bg||"F7F7F7");if(st.src)for(let i=0;i<n;i++){const x=+v[i]||0;if(Math.abs(x)<0.5)continue;const sv=st.src[i];ws.getCell(r,3+i).fill=fill(sv!=null&&sv>=50?"FFF3BF":"DCFCE7")}r++;return r0};
    const nz=v=>v.slice(0,n).some(x=>Math.abs(x)>=0.0005);
    const ops=fc.sections.filter(s=>s.id!=="one"&&s.id!=="fund"),one=fc.sections.find(s=>s.id==="one"),fnd=fc.sections.find(s=>s.id==="fund");
    const secR=[];
    for(const s of ops){const lr=[],lv=[];
      for(const l of s.lines){if(l.id==="tim"){const te=[...new Set(itemsOf(doc,"tim").filter(i=>i.sec===s.id).map(i=>i.e))];lv.push(l.v);const p=row(l.label,l.v,{bold:true});lr.push(p);(co.tim=co.tim||[]).push({r:p,sec:s.id});
          for(const e of te){const b=(l.by||[]).find(x=>x.e===e);co.tim.push({r:row("- "+e,b?b.v:Z(n),{kid:true,indent:1}),sec:s.id,e})}continue}
        const kids=(l.by||[]).filter(b=>nz(b.v));if(!nz(l.v)&&!kids.length)continue;lv.push(l.v);
        const sx=s.id==="tax"?null:srcFc(doc,s.id,l.id),sk=e=>s.id==="tax"?null:srcFc(doc,s.id,l.id,e);
        if(kids.length&&tie(l.v,kids.map(k=>k.v))){const a=r+1,b=r+kids.length;lr.push(row(l.label,l.v,{bold:true,src:sx,f:L=>`SUM(${L}${a}:${L}${b})`}));for(const k of kids)row("- "+k.e,k.v,{kid:true,indent:1,src:sk(k.e)})}
        else{lr.push(row(l.label,l.v,{bold:true,src:sx}));for(const k of kids)row("- "+k.e,k.v,{kid:true,indent:1,src:sk(k.e)})}}
      if(s.id==="tax"&&lr.length===1)co.taxLine=lr[0];
      const okS=tie(s.total,lv);secR.push(row(SEC_XL[s.id]||("Total "+s.label),s.total,{bold:true,bg:XC.grey,f:okS?L=>sumL(L,lr):null}));r++}
    const okO=tie(fc.opfcf,ops.map(s=>s.total));const opR=co.op=row("OpFCF",fc.opfcf,{bold:true,bg:XC.grand,grand:true,f:okO?L=>sumL(L,secR):null});r++;
    const nets=[[opR,fc.opfcf]];
    if(one){const lr=[],lv=[];if(one.lines.length>1)for(const l of one.lines)if(nz(l.v)){lr.push(row(l.label,l.v,{bold:true}));lv.push(l.v)}
      const ok1=lr.length&&tie(one.total,lv);const oneR=co.one=row("One-offs",one.total,{bold:true,bg:XC.grey,f:ok1?L=>sumL(L,lr):null});co.oneLinked=!lr.length;nets.push([oneR,one.total])}
    /* funding always has its row, so an amount typed in the Funding sheet flows through */
    const fv=fnd?fnd.total:Z(n),fby={};for(const l of fnd?fnd.lines:[])for(const b of l.by||[]){const t=fby[b.e]=fby[b.e]||Z(n);for(let i=0;i<n;i++)t[i]+=+b.v[i]||0}
    for(const e of ENT_ORDER)if(fby[e]&&nz(fby[e]))co.fund[e]=row("- "+e,fby[e],{kid:true,indent:1});
    const fundR=co.fundT=row("Funding (capital injections)",fv,{bold:true,bg:XC.grey});nets.push([fundR,fv]);
    const okT=tie(fc.net,nets.map(x=>x[1]));const tcR=row("Total Cash Flow",fc.net,{bold:true,bg:XC.grand,grand:true,f:okT?L=>nets.map(x=>L+x[0]).join("+"):null});r++;
    if(fc.entities){const tr=["ONC","KGP","BOB","SMO","ILT","TUT"].filter(e=>fc.entities[e]);const fl=e=>flowX(doc,fc,e,n);
      head(ws,r,2,["Consolidated Entity Cash Flow",...W.map(()=>""),""]);r++;
      const sub=Z(n).map((_,i)=>tr.reduce((a,e)=>a+(+fl(e)[i]||0),0));const fr=tr.map(e=>co.efcf[e]=row(e+" · "+ENT[e],fl(e)));const subR=row("OpFCF (trading entities)",sub,{bold:true,bg:XC.grey,f:fr.length?L=>sumL(L,fr):null});
      const hR=fc.entities.HTL?co.efcf.HTL=row("HTL · "+ENT.HTL,fl("HTL")):0;const cfR=row("Consolidated FCF",sub.map((v,i)=>v+(fc.entities.HTL?+fl("HTL")[i]||0:0)),{bold:true,bg:XC.grand,grand:true,f:L=>L+subR+(hR?"+"+L+hR:"")});
      row("Check: entities less Total Cash Flow (should be 0)",Z(n),{kid:true,f:L=>L+cfR+"-"+L+tcR});r++;
      const order=["HTL","KGP","ONC","BOB","SMO","ILT","TUT"].filter(e=>fc.entities[e]);
      /* BoP and EoP by entity come from the Cash by entity sheet (opening + net flow = closing); the group lines add them up */
      head(ws,r,2,["BoP Cash",...W.map(()=>""),""]);r++;for(const e of order)co.bop[e]=row(e,fc.entities[e].bop,{tot:fc.entities[e].bop[0],tf:r0=>c1+r0});
      /* group cash runs on Total Cash Flow (opening = last week's closing), so any line changed above moves it; the entity rows are checked against it */
      const okB=tie(fc.bop,order.map(e=>fc.entities[e].bop)),okC=okT&&tie(fc.eop,[fc.bop,fc.net]),gb=r,ge=r+order.length+3;
      co.gB=row("BoP Cash",fc.bop,{bold:true,bg:XC.grand,grand:true,tot:fc.bop[0],tf:r0=>c1+r0,f:(L,i)=>i&&okC?CL(2+i)+ge:okB?sumL(L,order.map(e=>co.bop[e])):null});r++;
      head(ws,r,2,["EoP Cash",...W.map(()=>""),""]);r++;for(const e of order)co.eop[e]=row(e,fc.entities[e].eop,{tot:fc.entities[e].eop[n-1],tf:r0=>cn+r0,min:em,minN:n});
      const okE=tie(fc.eop,order.map(e=>fc.entities[e].eop));if(okC&&r!==ge)throw new Error("layout");co.gE=row("EoP Cash",fc.eop,{bold:true,bg:XC.grand,grand:true,tot:fc.eop[n-1],tf:r0=>cn+r0,f:okC?L=>L+gb+"+"+L+tcR:okE?L=>sumL(L,order.map(e=>co.eop[e])):null});
      if(okC&&okE)row("Check: entities less group (should be 0)",Z(n),{kid:true,tot:0,tf:r0=>cn+r0,f:L=>sumL(L,order.map(e=>co.eop[e]))+"-"+L+co.gE});
      if(fc.entities.TUT||fc.entities.ILT){const ex=fc.eop.map((v,i)=>v-(fc.entities.TUT?fc.entities.TUT.eop[i]:0)-(fc.entities.ILT?fc.entities.ILT.eop[i]:0));row("Excl. TUT & ILT (Nexxus Sale)",ex,{bold:true,bg:XC.grey,tot:ex[n-1],tf:r0=>cn+r0,f:L=>L+co.gE+["TUT","ILT"].filter(e=>co.eop[e]).map(e=>"-"+L+co.eop[e]).join("")})}
      if(pf)row("EoP Cash · previous forecast",pf.fc.eop,{kid:true,tot:pf.fc.eop[n-1],tf:r0=>cn+r0})}
    else{const gb=r,ge=r+1;
      co.gB=row("BoP Cash",fc.bop,{bold:true,bg:XC.grand,tot:fc.bop[0],tf:r0=>c1+r0,f:(L,i)=>i?CL(2+i)+ge:null});
      co.gE=row("EoP Cash",fc.eop,{bold:true,bg:XC.grand,grand:true,tot:fc.eop[n-1],tf:r0=>cn+r0,f:okT?L=>L+gb+"+"+L+tcR:null})}
    /* links to the sheets written further down */
    later.push(()=>{const ce=RG.ce,oo=RG.oo,fu=RG.fu,CE=q("Cash by entity"),OO=q("One-offs & taxes"),FU=q("Funding");
      for(const e in co.efcf)if(ce&&ce.net[e])for(let i=0;i<n;i++)setF(ws,co.efcf[e],3+i,`${CE}${CL(3+i)}${ce.net[e]}-${CE}${CL(3+i)}${ce.ic[e]}`);
      for(const e in co.bop)if(ce&&ce.open[e])for(let i=0;i<n;i++){setF(ws,co.bop[e],3+i,`${CE}${CL(3+i)}${ce.open[e]}`);setF(ws,co.eop[e],3+i,`${CE}${CL(3+i)}${ce.close[e]}`)}
      if(oo&&oo.tax&&co.taxLine)for(let i=0;i<n;i++)setF(ws,co.taxLine,3+i,`${OO}${CL(4+i)}${oo.tax.tot}`);
      if(oo&&oo.exc&&co.one&&co.oneLinked)for(let i=0;i<n;i++)setF(ws,co.one,3+i,`${OO}${CL(4+i)}${oo.exc.tot}`);
      if(fu){for(let i=0;i<n;i++)setF(ws,co.fundT,3+i,`${FU}${CL(4+i)}${fu.tot}`);
        for(const e in co.fund)for(let i=0;i<n;i++)setF(ws,co.fund[e],3+i,`SUMIF(${FU}$C$${fu.a}:$C$${fu.b},"${e}",${FU}${CL(4+i)}$${fu.a}:${CL(4+i)}$${fu.b})`)}
      const tm=RG.tm,TM=q("Timing");if(tm&&co.tim){const SLx=Object.fromEntries(TIM_SEC.map(x=>[x[0],x[1].replace(/,/g,"")]));for(const t of co.tim)for(let i=0;i<n;i++){const TL=CL(9+i);setF(ws,t.r,3+i,`SUMIFS(${TM}${TL}$${tm.a}:${TL}$${tm.b},${TM}$D$${tm.a}:$D$${tm.b},"${SLx[t.sec]}"${t.e?`,${TM}$C$${tm.a}:$C$${tm.b},"${t.e}"`:""})`)}}})}

  /* 3 · Cash by entity: opening + flows = closing, week by week; one-offs and funding are read from their own sheets */
  if(fc.entities){const ws=sheet("Cash by entity",2);widths(ws,30,10,n+1);weekHead(ws,2,"Entity",["Min"]);let r=7;
    const ce=RG.ce={open:{},close:{},one:{},fund:{},net:{},ic:{},tim:{}};
    const byE=(kind,e)=>W.map(w=>(kind==="fund"?fundIts(doc):itemsOf(doc,kind)).filter(it=>it.e===e).reduce((a,it)=>a+(+((it.pay||{})[w])||0),0));
    for(const e of ENT_ORDER.filter(e=>fc.entities[e])){const en=fc.entities[e];
      const h=ws.getCell(r,2);h.value=ENT[e]+(e==="ILT"?" (HAP)":e==="SMO"?" (HUS)":"");h.font={bold:true,color:{argb:"FFFFFFFF"}};for(let i=0;i<=n+1;i++)ws.getCell(r,2+i).fill=fill(XC.ent[e]);r++;
      const o=r,net=en.eop.slice(0,n).map((v,i)=>v-en.bop[i]),ex1=byE("exc",e),tx1=byE("tax",e),oneV=ex1.map((v,i)=>v+tx1[i]),fuV=byE("fund",e),tmV=byE("tim",e);
      const icB=Z(n);for(const it of itemsOf(doc,"ic"))for(const [iso,amt] of Object.entries(it.pay||{})){const i=W.indexOf(iso);if(i<0||i>=n)continue;if(it.from===e)icB[i]-=+amt||0;if(it.to===e)icB[i]+=+amt||0}
      /* transfers booked on the page (incl. removed sweeps) belong in Intercompany, not in Operating */
      const fl=Z(n).map((_,i)=>(en.flow?+en.flow[i]||0:0)-icB[i]);
      ce.open[e]=o;put(ws,r,2,"Opening cash",en.bop.slice(0,n).map((v,i)=>i?FX(CL(2+i)+(o+7),v):v),{});r++;
      put(ws,r,2,"Operating & other flows",fl.map((v,i)=>v-oneV[i]-fuV[i]-tmV[i]),{});r++;
      ce.ic[e]=r;put(ws,r,2,"Intercompany & sweeps",net.map((v,i)=>v-fl[i]),{});r++;
      ce.one[e]=r;put(ws,r,2,"One-offs & tax items",oneV,{});r++;
      ce.fund[e]=r;put(ws,r,2,"Funding",fuV,{});r++;
      ce.tim[e]=r;put(ws,r,2,"Timing moves (Timing sheet)",tmV,{});r++;
      ce.net[e]=r;put(ws,r,2,"Net flow",net.map((v,i)=>FX(`SUM(${CL(3+i)}${o+1}:${CL(3+i)}${o+5})`,v)),{});r++;
      ce.close[e]=r;put(ws,r,2,"Closing cash",en.eop.slice(0,n).map((v,i)=>FX(`${CL(3+i)}${o}+${CL(3+i)}${o+6}`,v)),{bold:true,bg:XC.grey,min:em,minN:n});ws.getCell(r,3+n).value=em;ws.getCell(r,3+n).numFmt=NF;r+=2}
    const CR=Object.values(ce.close);
    put(ws,r,2,"Group closing cash",fc.eop.slice(0,n).map((v,i)=>FX(sumL(CL(3+i),CR),v)),{bold:true,grand:true,bg:XC.grand,min:mc,minN:n});ws.getCell(r,3+n).value=mc;ws.getCell(r,3+n).numFmt=NF;r+=3;
    const P=planTransfers(doc,X,n);ws.getCell(r,2).value="Closing cash by entity after all transfers";ws.getCell(r,2).font={bold:true,size:12,color:{argb:"FF"+XC.tab.Transfers}};r++;
    const hr=r;head(ws,r,2,["Entity",...W.map(dateOf)],{bg:XC.tab.Transfers});r++;const af={};
    for(const e of P.ents){af[e]=r;put(ws,r,2,TR_NM[e],P.after[e].slice(0,n),{min:em});ws.getCell(r,2).border={left:{style:"thick",color:{argb:"FF"+XC.ent[e]}}};r++}
    put(ws,r,2,"Group · with the plan",P.ga.slice(0,n).map((v,i)=>FX(sumL(CL(3+i),Object.values(af)),v)),{bold:true,grand:true,bg:XC.grand,min:mc});r++;
    ws.getCell(r+1,2).value=`Includes the forecast sweeps and the new transfers in the Transfers tab (no funding is proposed; add it in the Funding sheet). Red: negative. Amber: below the minimum.`;ws.getCell(r+1,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};
    /* links: one-offs and funding by entity; after transfers = closing cash + the new transfers and funding in the Transfers sheet up to that week */
    later.push(()=>{const oo=RG.oo,fu=RG.fu,t=RG.tr,OO=q("One-offs & taxes"),FU=q("Funding"),TT=q("Transfers");
      for(const e in ce.one)for(let i=0;i<n;i++){const L=CL(4+i);
        if(oo&&oo.exc&&oo.tax)setF(ws,ce.one[e],3+i,`SUMIF(${OO}$C$${oo.exc.a}:$C$${oo.tax.b},"${ENT[e]}",${OO}${L}$${oo.exc.a}:${L}$${oo.tax.b})`);
        if(fu)setF(ws,ce.fund[e],3+i,`SUMIF(${FU}$C$${fu.a}:$C$${fu.b},"${e}",${FU}${L}$${fu.a}:${L}$${fu.b})`);
        const tm=RG.tm,TM=q("Timing"),TL=CL(9+i);if(tm)setF(ws,ce.tim[e],3+i,`SUMIF(${TM}$C$${tm.a}:$C$${tm.b},"${e}",${TM}${TL}$${tm.a}:${TL}$${tm.b})`)}
      if(t){const rg=c=>`${TT}$${c}$${t.a}:$${c}$${t.b}`;
        for(const e in af)for(let i=0;i<n;i++){const L=CL(3+i),upto=`${rg("B")},"<="&${L}$${hr}`;
          setF(ws,af[e],3+i,`${L}${ce.close[e]}+SUMIFS(${rg("H")},${rg("E")},"${TR_NM[e]}",${rg("C")},"New",${upto})-SUMIFS(${rg("H")},${rg("D")},"${TR_NM[e]}",${rg("C")},"New",${upto})`)}}})}

  /* 4 · Transfers */
  if(fc.entities){const ws=sheet("Transfers",2);const P=planTransfers(doc,X,n);
    const BK=itemsOf(doc,"ic").filter(it=>!it.ovr).flatMap(it=>{const tot=Object.values(it.pay||{}).reduce((a,x)=>a+(+x||0),0);return Object.entries(it.pay||{}).map(([iso,v])=>({w:doc.weeks.indexOf(iso),from:it.from,to:it.to,usd:+v,ccy:it.ccy||"USD",lc:it.lc&&tot?(+it.lc)*(+v)/tot:+v,booked:true}))}).filter(t=>t.w>=0&&t.w<n);
    const all=BK.concat(P.sw,P.out).map((t,i)=>({t,i})).sort((a,b)=>{const rk=t=>t.booked?0:t.sweep?1:2;return a.t.w-b.t.w||rk(a.t)-rk(b.t)||a.i-b.i}).map(x=>x.t);
    const cols=["Week","Status","From","To","Currency","Amount (local)","USD'000","From account","To account","Why"];
    [14,13,20,20,9,15,10,22,22,60].forEach((w,i)=>ws.getColumn(2+i).width=w);
    head(ws,4,2,cols,{left:false});head(ws,5,2,cols.map(()=>""));let r=6;
    const stc={Booked:XC.pos,Done:XC.pos,"In forecast":XC.muted,Removed:XC.neg,New:XC.tab.Transfers,Funding:XC.neg};
    for(const t of all){const st=t.booked?(t.w>0?"Booked":"Done"):t.short?"Funding":t.sweep?(t.ov?"Removed":"In forecast"):"New";
      const vals=[dateOf(W[t.w]),st,t.short?"FXPC / HSBC / delay payments":TR_NM[t.from],TR_NM[t.to],t.short?"USD":t.ccy,t.short?Math.round(t.usd*1000):Math.round((t.ccy==="USD"?t.usd:t.lc)*1000),r3(t.usd),t.short?"":TR_ACC[t.from],TR_ACC[t.to],t.why?strip(t.why):t.sweep?(t.ov?"Excluded from the forecast in the dashboard: the sender keeps the cash and HTL does not receive it":"Month-end sweep already in the forecast"):t.booked?"Already sent":""];
      vals.forEach((v,i)=>{const c=ws.getCell(r,2+i);c.value=v;c.border={bottom:thin};c.alignment={vertical:"top",wrapText:i===9};if(i===0)c.numFmt="d mmm yyyy";if(i===5||i===6)c.numFmt=NF;});
      const s=ws.getCell(r,3);s.font={bold:true,color:{argb:"FFFFFFFF"}};s.fill=fill(stc[st]);s.alignment={horizontal:"center"};r++}
    RG.tr={a:6,b:Math.max(6,r-1)};
    ws.getCell(r+1,2).value="Closing cash by entity after all of these transfers: see the Cash by entity tab.";ws.getCell(r+1,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}}}

  /* Funding: the capital injections of the Funding tab; amounts typed here flow into Cash by entity, Consol. FCF and the Summary */
  {const ws=sheet("Funding",3);ws.getColumn(2).width=40;ws.getColumn(3).width=10;for(let i=0;i<=n;i++)ws.getColumn(4+i).width=9;
    head(ws,4,2,["Item","Entity",...W.map(dateOf),"Total"]);head(ws,5,2,["USD'000","",...W.map((w,i)=>doc.weekNums?+doc.weekNums[i]:i+1),""]);let r=6;const a=r;
    const FE=ENT_ORDER.filter(e=>!fc.entities||fc.entities[e]);
    const its=fundIts(doc).map(it=>({it,v:W.map(w=>+((it.pay||{})[w])||0)})).filter(x=>x.v.some(y=>Math.abs(y)>=0.0005));
    const line=(label,e,v,blank)=>{ws.getCell(r,2).value=label;ws.getCell(r,3).value=e;v.forEach((x,i)=>{const c=ws.getCell(r,4+i);c.value=blank?null:r3(x);c.numFmt=NF;if(blank)c.fill=fill(XC.lowF)});if(blank){ws.getCell(r,2).fill=fill(XC.lowF);ws.getCell(r,3).fill=fill(XC.lowF)}
      const t=ws.getCell(r,4+n);t.value=xval(FX(`SUM(${CL(4)}${r}:${CL(3+n)}${r})`,v.reduce((p,q2)=>p+q2,0)));t.numFmt=NF;t.font={bold:true};r++};
    for(const x of its){(RG.fuRow=RG.fuRow||{})[x.it.id]=r;line((x.it.label||x.it.cat||"Funding")+(x.it.kind==="upl"?" (potential uplift, included)":""),x.it.e,x.v)}
    for(let k=0;k<4;k++)line(null,null,Z(n),true);
    const b=r-1,tot=W.map((_,i)=>its.reduce((p,x)=>p+x.v[i],0));
    /* one range per column: ExcelJS merges per-cell validations into OVERLAPPING ranges past row 9 (string sort), which makes Excel "repair" the file */
    ws.dataValidations.add(`C${a}:C${b}`,{type:"list",allowBlank:true,formulae:['"'+FE.join(",")+'"']});
    ws.getCell(r,2).value="Total funding";for(let i=0;i<n+3;i++){const c=ws.getCell(r,2+i);c.fill=fill(XC.grey);c.font={bold:true};c.border={top:thin,bottom:thin}}
    for(let i=0;i<=n;i++){const L=CL(4+i);const c=ws.getCell(r,4+i);c.value=xval(FX(`SUM(${L}${a}:${L}${b})`,i<n?tot[i]:tot.reduce((p,q2)=>p+q2,0)));c.numFmt=NF}
    RG.fu={a,b,tot:r};r+=2;
    ws.getCell(r,2).value=`Type an amount in a yellow row (USD'000, positive = cash in) and pick the entity (${FE.join(", ")}). It flows into Cash by entity, Consol. FCF and the Summary.`;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}}}

  /* Timing: the timing differences of the Timing tab; the week typed in "Your week" moves the amount there (and out of the forecast week) */
  {const ws=sheet("Timing",2);ws.getColumn(2).width=44;[8,22,14,10,13,13].forEach((w,i)=>ws.getColumn(3+i).width=w);for(let i=0;i<=n;i++)ws.getColumn(9+i).width=9;
    const SL=Object.fromEntries(TIM_SEC.map(x=>[x[0],x[1].replace(/,/g,"")]));head(ws,4,2,["Item","Entity","Block","Type","USD'000","In forecast","Your week",...W.map(dateOf),"Total"]);
    for(let i=0;i<n;i++){const c=ws.getCell(5,9+i);c.value=dateOf(W[i]);c.numFmt="d mmm";c.font={size:8,color:{argb:"FF"+XC.muted}}}
    ws.getCell(5,2).value="Your week: for Not paid yet, a Monday date moves the amount to that week. For Paid early, a Monday date takes it out of that week. Remove takes it out of the forecast week. Blank = as forecast.";ws.getCell(5,2).font={italic:true,size:8,color:{argb:"FF"+XC.muted}};
    let r=6;const a=r;const its=itemsOf(doc,"tim");
    const line=(it,blank)=>{if(it)(RG.tmRow=RG.tmRow||{})[it.id]=r;const v=[it?it.label:null,it?it.e:null,it?SL[it.sec]||it.sec:null,it?(it.type==="early"?"Paid early":"Not paid yet"):null,it?+it.amt||0:null,it&&it.fcw?dateOf(it.fcw):null,it&&it.w?(it.w==="x"?"Remove":dateOf(it.w)):null];
      v.forEach((x,i)=>{const c=ws.getCell(r,2+i);c.value=x;if(x instanceof Date)c.numFmt="d mmm yy";if(i===4)c.numFmt=NF;if(i===6||blank){c.fill=fill(XC.lowF)}});
      const p=it?it.pay||{}:{};let t=0;for(let i=0;i<n;i++){const L=CL(9+i),x=+p[W[i]]||0;t+=x;const c=ws.getCell(r,9+i);c.value=xval(FX(`IF($E${r}="Paid early",IF(ISNUMBER($H${r}),-IF($H${r}=${L}$5,$F${r},0),IF($H${r}="Remove",-IF($G${r}=${L}$5,$F${r},0),0)),IF(ISNUMBER($H${r}),IF($H${r}=${L}$5,$F${r},0)-IF($G${r}=${L}$5,$F${r},0),IF($H${r}="Remove",-IF($G${r}=${L}$5,$F${r},0),0)))`,r3(x)));c.numFmt=NF}
      const tc=ws.getCell(r,9+n);tc.value=xval(FX(`SUM(${CL(9)}${r}:${CL(8+n)}${r})`,r3(t)));tc.numFmt=NF;tc.font={bold:true};r++};
    for(const it of its)line(it);for(let k=0;k<4;k++)line(null,true);const b=r-1;
    ws.dataValidations.add(`C${a}:C${b}`,{type:"list",allowBlank:true,formulae:['"'+ENT_ORDER.join(",")+'"']});ws.dataValidations.add(`E${a}:E${b}`,{type:"list",allowBlank:true,formulae:['"Not paid yet,Paid early"']});ws.dataValidations.add(`D${a}:D${b}`,{type:"list",allowBlank:true,formulae:['"'+TIM_SEC.map(x=>x[1].replace(/,/g,"")).join(",")+'"']});
    ws.getCell(r,2).value="Total timing moves";for(let i=0;i<n+8;i++){const c=ws.getCell(r,2+i);c.fill=fill(XC.grey);c.font={bold:true};c.border={top:thin,bottom:thin}}
    const wt=i=>its.reduce((q2,it)=>q2+(+((it.pay||{})[W[i]])||0),0);
    for(let i=0;i<=n;i++){const L=CL(9+i);const c=ws.getCell(r,9+i);c.value=xval(FX(`SUM(${L}${a}:${L}${b})`,r3(i<n?wt(i):W.slice(0,n).reduce((q3,_,k)=>q3+wt(k),0))));c.numFmt=NF}
    RG.tm={a,b,tot:r}}

  /* 5 · Reconciliation: same data as the Reconciliation tab */
  {const R=St.recon[doc.id];const orc=openingRecon(doc);if(false&&(R||orc||pf)){/* Joanna 8 Dec: Reconciliation out of the Excel export */const ws=sheet("Reconciliation");[34,13,13,12,80].forEach((w,i)=>ws.getColumn(2+i).width=w);let r=5;
    const title=t=>{ws.getCell(r,2).value=t;ws.getCell(r,2).font={bold:true,size:12,color:{argb:"FF"+XC.tab.Reconciliation}};r++};
    const tbl=(cols,rows)=>{head(ws,r,2,cols,{bg:XC.tab.Reconciliation});r++;const r0=r;
      const sf=(x,i)=>{if(!x.sum)return null;const parts=x.sum.map(j=>rows[j].c[i]);const tv=x.c[i];if(typeof tv!=="number")return null;
        if(Math.abs(parts.reduce((p,v)=>p+(typeof v==="number"?v:0),0)-tv)>0.01)return null;return `SUM(${x.sum.map(j=>CL(2+i)+(r0+j)).join(",")})`};
      for(const x of rows){x.c.forEach((v,i)=>{const c=ws.getCell(r,2+i);
        const f=i===3&&typeof v==="number"&&(typeof x.c[2]==="number")?`${CL(4)}${r}-${CL(3)}${r}`:(i===1||i===2)?sf(x,i):null;
        c.value=f?{formula:f,result:r3(v)}:(typeof v==="number")?r3(v):v;c.border={bottom:thin};if(typeof v==="number"){c.numFmt=i===3?'+#,##0;-#,##0;"-"':NF;if(i===3&&Math.abs(v)>=RB_MAT&&!x.neu)c.font={bold:true,color:{argb:"FF"+(v<0?XC.neg:XC.pos)}}}if(i===4)c.alignment={wrapText:true,vertical:"top"};if(x.cls==="tot"||x.cls==="grand"){c.fill=fill(x.cls==="grand"?XC.grand:XC.grey);c.font=Object.assign({},c.font||{},{bold:true})}if(x.cls==="kid"&&i===0)c.font={italic:true,color:{argb:"FF"+XC.muted}}});r++}r++};
    const bullets=list=>{for(const t of list){ws.mergeCells(r,2,r,6);const c=ws.getCell(r,2);c.value="● "+t;c.alignment={wrapText:true,vertical:"top"};ws.getRow(r).height=Math.max(16,Math.ceil(t.length/120)*14);r++}r++};
    if(R){const ALL=ENT_ORDER.filter(e=>R.entities[e]);
      const FF=rcFF(doc),cmX=!FF||!FF.id||FF.id===R.fcPrev;
      for(const mode of ["act","fc"]){if(mode==="fc"&&!FF)continue;const get=mode==="act"?(e,k)=>rcA(R,e,k,"all"):(e,k)=>rcF(FF,e,k);const cmF=mode==="act"||cmX;const rcC=(R0,k)=>cmF?rcCm(R0,k):"";const tot=k=>rcSum(e=>get(e,k),ALL);
        const A=mode==="act"?"Forecast":"Previous",B=mode==="act"?"Actual":"New";
        title(mode==="act"?"Actual vs forecast · 2 weeks to Fri 27 Nov":`New (${doc.label}) vs previous (${FF.label||"WK47"}) forecast · ${FF.n} weeks to ${dty(FF.to)}`);
        if(mode==="fc"&&FF.id){const s0=R.fcfc&&FF.n===(R.fcfc.n||13)?rcSum(e=>{const x=R.fcfc.entities[e];return {a:0,b:x?x.close.new:0}},ALL).b:null,s1=tot("close").b,mv=s0!==null&&Math.abs(s0-s1)>=0.5;
          bullets([`Both forecasts include every change made in the dashboard. ${!cmF?"Comments are left out: they were written against another version.":mv?`Comments were written on the forecasts as received (New closing then ${fk(s0)}, now ${fk(s1)} after the changes made since); the numbers are the current ones.`:"Comments were written on these numbers."}`])}
        else if(mode==="fc")bullets(["Comparison as stored with the reconciliation: the previous version is not loaded, so New does not include changes made in the dashboard since."]);
        const kp=cmF?(R.kp&&R.kp[mode])||[]:[];if(kp.length)bullets(kp);
        const blocks=RB.filter(([k])=>!(mode==="fc"&&(k==="gap"||k==="fx")));
        const vis=blocks.filter(([k])=>k==="open"||ALL.some(e=>{const t=get(e,k);return Math.abs(t.a)>=0.5||Math.abs(t.b)>=0.5}));
        const rows=[];const TR={a:0,b:0};let done=0;const trI=[],allI=[];const TRL=mode==="act"?"Trading cash flow":"Cash flow before intercompany";
        for(const [k,l] of vis){const t=tot(k);
          if(k==="open"){allI.push(rows.length);rows.push({c:["Opening cash",t.a,t.b,t.b-t.a,rcC(R,mode+":GRP:open")],cls:"tot",neu:1});continue}
          if(!done&&(k==="ic"||k==="gap"||k==="fx")){done=1;rows.push({c:[TRL,TR.a,TR.b,TR.b-TR.a,""],cls:"tot",sum:trI.slice()})}
          if(RB_TR.includes(k)){TR.a+=t.a;TR.b+=t.b;trI.push(rows.length)}
          allI.push(rows.length);rows.push({c:[l,(k==="gap"||k==="fx")?null:t.a,t.b,t.b-t.a,rcC(R,mode+":GRP:"+k)],neu:RB_NEU[k]})}
        if(!done)rows.push({c:[TRL,TR.a,TR.b,TR.b-TR.a,""],cls:"tot",sum:trI.slice()});
        const C2=tot("close");rows.push({c:["Closing cash",C2.a,C2.b,C2.b-C2.a,""],cls:"grand",sum:allI.slice()});
        tbl(["Block · all entities",A,B,"Var","Comment"],rows);
        tbl(["Entity",A+" closing",B+" closing","Var","Main driver"],ALL.map(e=>{const c=get(e,"close");return {c:[ENT[e]+(e==="ILT"?" (HAP)":e==="SMO"?" (HUS)":""),c.a,c.b,c.b-c.a,rcC(R,mode+":"+e)]}}).concat([{c:["Group",C2.a,C2.b,C2.b-C2.a,""],cls:"grand",sum:ALL.map((_,j)=>j)}]))}}
    else{if(orc){const RR=orc.rows;title("Actual vs forecast · opening cash");tbl(["Entity","Forecast","Actual bank","Difference","Explanation"],RR.map(x=>({c:[ENT[x.e]||x.e,x.prev,x.real,x.real-x.prev,note(doc,"open:"+x.e)]})).concat([{c:["Group",RR.reduce((a,b)=>a+b.prev,0),RR.reduce((a,b)=>a+b.real,0),RR.reduce((a,b)=>a+b.real-b.prev,0),note(doc,"open:total")],cls:"grand",sum:RR.map((_,j)=>j)}]))}
      if(pf){title("New vs previous forecast · cash at 13 weeks");const st=bridge(fc,pf,n);tbl(["Step","","","USD'000",""],st.map(x=>({c:[x.t,null,null,x.v,x.tot?"":(fc.sections.find(s=>s.label===x.t)?note(doc,"fc:"+fc.sections.find(s=>s.label===x.t).id):"")],cls:x.tot?"grand":""})))}}}}

  /* 6 · One-offs & taxes, week by week */
  {const ws=sheet("One-offs & taxes",3);ws.getColumn(2).width=40;ws.getColumn(3).width=16;for(let i=0;i<=n;i++)ws.getColumn(4+i).width=9;
    head(ws,4,2,["Item","Entity",...W.map(dateOf),"Total"]);head(ws,5,2,["USD'000","",...W.map((w,i)=>doc.weekNums?+doc.weekNums[i]:i+1),""]);let r=6;
    RG.oo={};
    for(const [kind,title] of [["exc","One-offs"],["tax","Taxes"]]){const its=[...itemsOf(doc,kind),...timAs(doc,kind)].map(it=>({it,v:W.map(w=>+((it.pay||{})[w])||0)})).filter(x=>x.v.some(y=>Math.abs(y)>=0.0005)).sort((a,b)=>a.v.findIndex(y=>Math.abs(y)>=0.5)-b.v.findIndex(y=>Math.abs(y)>=0.5));
      const h=ws.getCell(r,2);h.value=title;h.font={bold:true,color:{argb:"FF"+XC.tab["One-offs & taxes"]}};r++;const a=r;
      const rowT=(rr,v)=>{const t=ws.getCell(rr,4+n);t.value=xval(FX(`SUM(${CL(4)}${rr}:${CL(3+n)}${rr})`,v.reduce((p,q2)=>p+q2,0)));t.numFmt=NF;t.font={bold:true}};
      const tot=Z(n);for(const x of its){(RG.ooRow=RG.ooRow||{})[x.it.id]=r;ws.getCell(r,2).value=x.it.label+(kind==="tax"&&!x.it.paid?" (not confirmed)":"");ws.getCell(r,3).value=(ENT[x.it.e]||x.it.e)+(x.it.kind==="tim"?" (timing)":"");x.v.forEach((v,i)=>{tot[i]+=v;const c=ws.getCell(r,4+i);c.value=r3(v);c.numFmt=NF});rowT(r,x.v);
        if(x.it.kind==="tim"){const rr=r,id=x.it.id,WS=ws;later.push(()=>{const tr=RG.tmRow&&RG.tmRow[id];if(tr)for(let i=0;i<n;i++)setF(WS,rr,4+i,`${q("Timing")}${CL(9+i)}${tr}`)})}r++}
      const sec=fc.sections.find(x=>x.id===(kind==="tax"?"tax":"one"));if(sec){const res=W.map((_,i)=>(+sec.total[i]||0)-tot[i]);if(res.some(x=>Math.abs(x)>=0.0005)){(RG.ooRes=RG.ooRes||{})[kind]=r;ws.getCell(r,2).value=kind==="tax"?"VAT and other taxes in the entity sheets":"Other";ws.getCell(r,2).font={italic:true,color:{argb:"FF"+XC.muted}};res.forEach((v,i)=>{tot[i]+=v;const c=ws.getCell(r,4+i);c.value=r3(v);c.numFmt=NF;c.font={italic:true,color:{argb:"FF"+XC.muted}}});rowT(r,res);r++}}
      const b=r-1;
      ws.getCell(r,2).value="Total "+title.toLowerCase();for(let i=0;i<n+3;i++){const c=ws.getCell(r,2+i);c.fill=fill(XC.grey);c.font={bold:true};c.border={top:thin,bottom:thin}}
      for(let i=0;i<=n;i++){const L=CL(4+i);const c=ws.getCell(r,4+i);c.value=xval(FX(b>=a?`SUM(${L}${a}:${L}${b})`:"0",i<n?tot[i]:tot.reduce((p,q2)=>p+q2,0)));c.numFmt=NF}
      RG.oo[kind]={a,b:Math.max(a,b),tot:r};r+=2}}

  /* 7 · Nexxus deal */
  if(doc.nexxus){const NW=doc.weeks.length,D=nxData(doc,NW),m=n+1;const ws=sheet("Nexxus deal",2);widths(ws,40,10,n+2);weekHead(ws,2,"Item",[NW>n?"After "+dt(doc.weeks[n-1]):"After","Total"]);let r=6;const heads=[];
    const cut=v=>v.slice(0,n).concat([v.slice(n).reduce((a,x)=>a+x,0)]);const T=(rr,v)=>FX(`SUM(${CL(3)}${rr}:${CL(2+m)}${rr})`,v.reduce((a,x)=>a+x,0));
    for(const x of D.rows){if(x.kids&&x.kids.length){const k0=r;for(const k of x.kids){put(ws,r,2,"   "+k.it.label+" · "+(ENT[k.it.e]||k.it.e),cut(k.v).concat([T(r,k.v)]),{});r++}
        put(ws,r,2,x.lab,cut(x.v).map((v,j)=>FX(`SUM(${CL(3+j)}${k0}:${CL(3+j)}${r-1})`,v)).concat([T(r,x.v)]),{bold:true});heads.push(r);r++}
      else{put(ws,r,2,x.lab,cut(x.v).concat([T(r,x.v)]),{bold:true});heads.push(r);r++}}
    put(ws,r,2,"Net deal cash in the week",cut(D.net).map((v,j)=>FX(heads.map(h=>CL(3+j)+h).join("+")||"0",v)).concat([T(r,D.net)]),{bold:true,grand:true,bg:XC.grand});r++;
    ws.getCell(r+1,2).value=(St.scen==="nosale"?"No Nexxus sale in this case.":nxOffNow()?"Nexxus button off: no Nexxus sale in this case; Onco, KG Physio and Boba as in the Downside.":"Total consideration 9,250: 8,750 in three payments + 500 holdback in 2028.")+" Proceeds and fees are the One-off items; the Amazon payroll saving is the HTL payroll line. Whole deal horizon: the After column holds the weeks beyond the export.";ws.getCell(r+1,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}}}

  /* 7b · Where the cash goes: same bridge as the "Where the cash goes" tab, today to the end of the horizon, by period */
  {const D=wcData(doc,X,wcOpt()),np=D.P.length;const ws=sheet("Where the cash goes",2);widths(ws,62,13,np+1);
    head(ws,4,2,["USD'000",...D.P.map(p=>p.lab),"Total"]);let r=6;const TC=3+np;
    const tot=(rr,v)=>FX(`SUM(${CL(3)}${rr}:${CL(2+np)}${rr})`,v.reduce((a,x)=>a+x,0));
    const oR=r;put(ws,r,2,"Cash at the start",D.start.map((v,j)=>j?FX(`${CL(2+j)}${"__CLOSE__"}`,v):v).concat([FX(`${CL(3)}${r}`,D.start[0])]),{bold:true,bg:XC.grey});r++;
    const heads=[];const G={in:"Money in",out:"Money out",ops:"Brands"};
    for(const x of D.rows){if(x.kids&&x.kids.some(k=>k.p)){const k0=r;let kv=D.P.map(()=>0);for(const k of x.kids){const kp=k.p||D.P.map((_,j)=>j===np-1?k.v:0);if(!k.p)continue;kv=kv.map((a,j)=>a+kp[j]);put(ws,r,2,"   "+k.t,kp.concat([tot(r,kp)]),{kid:true});ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
        const rest=x.v.map((v,j)=>v-kv[j]);if(rest.some(v=>Math.abs(v)>=0.0005)){put(ws,r,2,"   Other",rest.concat([tot(r,rest)]),{kid:true});ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
        put(ws,r,2,x.t,x.v.map((v,j)=>FX(`SUM(${CL(3+j)}${k0}:${CL(3+j)}${r-1})`,v)).concat([tot(r,x.v)]),{bold:true});heads.push(r);r++}
      else{/* v93 (Joanna 8 Dec "agrupa"): the detail sits in grouped rows above the block (+ to open); total only */
        if(x.kids&&x.kids.length)for(const k of x.kids.slice().sort((p1,p2)=>Math.abs(p2.v)-Math.abs(p1.v))){if(Math.abs(k.v)<0.5)continue;ws.getCell(r,2).value="   "+k.t;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};const c=ws.getCell(r,TC);c.value=r3(k.v);c.numFmt=NF;c.font={size:9,color:{argb:"FF"+XC.muted}};ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
        put(ws,r,2,x.t,x.v.concat([tot(r,x.v)]),{bold:true});heads.push(r);r++}}
    const cR=r;put(ws,r,2,"Cash at the end",D.end.map((v,j)=>FX(`${CL(3+j)}${oR}+`+heads.map(h=>CL(3+j)+h).join("+"),v)).concat([FX(`${CL(2+np)}${r}`,D.close)]),{bold:true,grand:true,bg:XC.grand});r++;
    for(let j=1;j<np;j++){const c=ws.getCell(oR,3+j);c.value={formula:`${CL(2+j)}${cR}`,result:r3(D.start[j])}}
    put(ws,r,2,"Check: cash at the end in the model",D.end.concat([D.close]),{kid:true});r++;
    put(ws,r,2,"Difference (should be 0)",D.end.map((v,j)=>FX(`${CL(3+j)}${cR}-${CL(3+j)}${r-1}`,0)).concat([FX(`${CL(TC)}${cR}-${CL(TC)}${r-1}`,0)]),{kid:true});r+=2;
    ws.getCell(r,2).value=`Low point ${fk(D.low.v)} (week of ${dty(D.low.w)}). Exceptionals are every entity's one-off payments less the Nexxus proceeds; each brand is its operating cash after its own taxes, before intercompany transfers. Funding is the Funding tab.`;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}}}


  /* 7b2 · EBITDA to cash: month-end close bridge format, 2026 (close bridge) and 2027 by month (same as the tab) */
  {const R=ebTable(doc,X),n6=R.c26.length,n7=R.lab27.length+1;const ws=sheet("EBITDA to cash",2);widths(ws,58,10,n6+n7+1);
    head(ws,4,2,["USD'000",...R.c26,...R.lab27.map(l=>l),"FY2027","Gap FY27 vs FY26"]);let r=6;const c7=3+n6,cF=c7+n7-1;/* cF = FY2027 column */
    const rowOf={};const flows=[];let kidStart=null,parent=null;
    const vals26=v=>v.map(x=>x===null||x===undefined?"":x);
    for(let i=0;i<R.L.length;i++){const x=R.L[i];const v27=x.v27.slice();
      let f27;
      if(/^Starting Cash/.test(x.t)){f27=v27.map((v,j)=>j===0||j===n7-1?(j===n7-1?FX(`${CL(c7)}${r}`,v):v):FX(`${CL(c7+j-1)}${"__END__"}`,v))}
      else if(/^Ending Balance \(Calc/.test(x.t)){f27=v27.map((v,j)=>j===n7-1?FX(`${CL(cF-1)}${r}`,v):FX(`${CL(c7+j)}${rowOf.start}+`+flows.map(h=>CL(c7+j)+h).join("+"),v))}
      else if(/^Ending Balance \((dash|Rep)/.test(x.t)){f27=v27.map((v,j)=>j===n7-1?FX(`${CL(cF-1)}${r}`,v):v)}
      else if(/^Unreconciled/.test(x.t)){f27=v27.map((v,j)=>j===n7-1?FX(`SUM(${CL(c7)}${r}:${CL(cF-1)}${r})`,v):FX(`${CL(c7+j)}${r-1}-${CL(c7+j)}${r-2}`,v))}
      else f27=v27.map((v,j)=>j===n7-1?FX(`SUM(${CL(c7)}${r}:${CL(cF-1)}${r})`,v):v);
      if(x.kid){put(ws,r,2,x.t,vals26(x.v26).concat(f27),{kid:true});ws.getRow(r).outlineLevel=1;if(kidStart===null)kidStart=r;r++;continue}
      if(kidStart!==null&&parent){/* parent row already written above its kids: turn its 2027 months into sums of the kids */
        for(let j=0;j<n7-1;j++){const cc=ws.getCell(parent.r,c7+j);cc.value={formula:`SUM(${CL(c7+j)}${kidStart}:${CL(c7+j)}${r-1})`,result:Math.round(parent.v[j]*1000)/1000}}}
      kidStart=null;
      put(ws,r,2,x.t,vals26(x.v26).concat(f27),{bold:!!(x.b||x.k),grand:!!x.g,bg:x.g?XC.grand:x.b?XC.grey:undefined});
      if(x.gap!==null&&x.gap!==undefined){const gc=ws.getCell(r,cF+1);gc.value={formula:`${CL(cF)}${r}-${CL(2+n6)}${r}`,result:Math.round(x.gap*1000)/1000};gc.numFmt=ws.getCell(r,cF).numFmt||NF;gc.font={bold:true}}
      if(/^Starting Cash/.test(x.t))rowOf.start=r;else if(/^Ending Balance \(Calc/.test(x.t))rowOf.calc=r;else if(/^Ending Balance \((dash|Rep)/.test(x.t))rowOf.end=r;else if(!/^Unreconciled/.test(x.t))flows.push(r);
      parent={r,v:x.v27};r++}
    if(kidStart!==null&&parent)for(let j=0;j<n7-1;j++){const cc=ws.getCell(parent.r,c7+j);cc.value={formula:`SUM(${CL(c7+j)}${kidStart}:${CL(c7+j)}${r-1})`,result:Math.round(parent.v[j]*1000)/1000}}
    for(let j=1;j<n7-1;j++){const cc=ws.getCell(rowOf.start,c7+j);cc.value={formula:`${CL(c7+j-1)}${rowOf.end}`,result:Math.round(R.L[0].v27[j]*1000)/1000}}
    /* 2027 by entity, below */
    {const E=ebEnt(doc,X),nc=E.cols.length;r+=2;const ws2=ws;ws2.getCell(r,2).value="EBITDA to cash 2027 by entity";ws2.getCell(r,2).font={bold:true,size:12};r++;
      head(ws2,r,2,["FY2027 · USD'000",...E.cols]);r++;const rr={};const fl=[];let kid0=null;
      for(const x of E.rows){const vals=x.v.map((v,j)=>j===nc-1?FX(`SUM(${CL(3)}${r}:${CL(1+nc)}${r})`,v):v);
        if(x.k==="calc"){for(let j=0;j<nc;j++)vals[j]=FX(`${CL(3+j)}${rr.start}+`+fl.map(h=>CL(3+j)+h).join("+"),x.v[j])}
        if(x.k==="un"){for(let j=0;j<nc;j++)vals[j]=FX(`${CL(3+j)}${rr.end}-${CL(3+j)}${rr.calc}`,x.v[j])}
        if(x.k==="ebc"){for(let j=0;j<nc;j++)vals[j]=FX(`${CL(3+j)}${rr.eb0}+${CL(3+j)}${rr.sv}+${CL(3+j)}${rr.cv}`,x.v[j])}
        if(x.kid){put(ws2,r,2,x.t,vals,{kid:true});ws2.getRow(r).outlineLevel=1;if(kid0===null)kid0=r;r++;continue}
        if(kid0!==null){for(let j=0;j<nc-1;j++){const cc=ws2.getCell(rr.nwc,3+j);cc.value={formula:`SUM(${CL(3+j)}${kid0}:${CL(3+j)}${r-1})`,result:Math.round((E.rows.find(z=>z.k==="nwc").v[j])*1000)/1000}}kid0=null}
        put(ws2,r,2,x.t,vals,{bold:!!(x.b||x.k==="nwc"||x.k==="ebc"),bg:x.g?XC.grand:x.b?XC.grey:undefined});
        rr[x.k]=r;if(!["start","calc","end","un","ebc"].includes(x.k))fl.push(r);r++}}
    /* Joanna 11 Dec: stock and purchases by month (2026 NetSuite, 2027 this case); stock 2027 = previous + purchases - cost of sales (formulas) */
    {const D=stkData(doc,X),nL=D.labels.length,n=D.n26;r+=2;ws.getCell(r,2).value="Stock and purchases · 2026 actual, 2027 "+scName()+" · USD'000";ws.getCell(r,2).font={bold:true,size:12};r++;
      head(ws,r,2,["USD'000",...D.labels]);r++;
      const sets=[["Group (6 trading entities)",null]].concat(STK_E.filter(e=>D.ent[e]).map(e=>[ENT[e]||e,e]));const gr={s:[],p:[],c:[]};let gRow=null;
      for(const [t,e] of sets){if(!e){gRow=r;r+=4;continue}const z=D.ent[e];const r0=r;
        put(ws,r,2,t+" · purchases",z.purch.map(v=>r3(v)),{});gr.p.push(r);r++;
        put(ws,r,2,t+" · cost of sales",z.cogs.map(v=>r3(v)),{});gr.c.push(r);r++;
        put(ws,r,2,t+" · stock at month end",z.stock.map((v,j)=>j<n?r3(v):FX(j===n?`MAX(0,${CL(2+j)}${r}+${CL(3+j)}${r0}-${CL(3+j)}${r0+1})`:`MAX(0,${CL(2+j)}${r}+${CL(3+j)}${r0}-${CL(3+j)}${r0+1})`,v)),{bold:true});gr.s.push(r);
        const sold=["ONC","KGP","BOB"].includes(e)&&St.scen!=="nosale"&&!nxOffNow();if(sold){for(let j=n;j<nL;j++){const c=ws.getCell(r,3+j);const v=z.stock[j];if(Math.abs(v)<1e-9)c.value=0;else if(c.value&&c.value.formula){}}}
        r++;r++}
      put(ws,gRow,2,"Group · purchases",D.grp.purch.map((v,j)=>FX(sumL(CL(3+j),gr.p),v)),{});put(ws,gRow+1,2,"Group · cost of sales",D.grp.cogs.map((v,j)=>FX(sumL(CL(3+j),gr.c),v)),{});put(ws,gRow+2,2,"Group · stock at month end",D.grp.stock.map((v,j)=>FX(sumL(CL(3+j),gr.s),v)),{bold:true});
    }}

  /* 7c · 2027 assumptions: every adjustment item in this view (they are booked inside her original lines, listed here so each change is visible) */
  {const A=itemsOf(doc,"adj").filter(it=>!it.eline).map(it=>{const p=it.pay||{};const per=[0,0,0,0,0];let t=0;for(const [w,v0] of Object.entries(p)){const v=+v0||0;if(!v)continue;if(doc.weeks.indexOf(w)<0||doc.weeks.indexOf(w)>=n)continue;const k=w<"2027-01-01"?0:1+Math.floor((+w.slice(5,7)-1)/3);per[k]+=v;t+=v}const R1=v=>Math.round(v*10)/10;const pr=per.map(R1);return {it,per:pr,t:t,rt:R1(pr.reduce((q,v)=>q+v,0))}}).filter(x=>Math.abs(x.t)>=0.5);
    if(false&&A.length){/* Joanna 8 Dec: 2027 assumptions out of the Excel export */const ws=sheet("2027 assumptions",2);ws.getColumn(2).width=58;ws.getColumn(3).width=14;ws.getColumn(4).width=30;ws.getColumn(5).width=14;for(let j=0;j<6;j++)ws.getColumn(6+j).width=11;ws.getColumn(12).width=90;
      ws.getCell(2,2).value="2027 assumptions";ws.getCell(2,2).font={bold:true,size:14};
      ws.getCell(3,2).value=`Every adjustment in this view (${scName()} · ${St.grow==="flat"?"no growth 2027":"FY27 budget 2027"}), USD'000. They are already inside the lines of Consol. FCF and Cash by entity; this list only shows what each one adds.`;ws.getCell(3,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};
      head(ws,5,2,["Item","Entity","Booked in line","Views","Dec 2026","Q1 2027","Q2 2027","Q3 2027","Q4 2027","Total","Why"]);
      const EN=e=>(typeof ENT!=="undefined"&&ENT[e])||e;let r=6;const r0=r;
      A.sort((a,b)=>(a.it.e||"").localeCompare(b.it.e||"")||Math.abs(b.t)-Math.abs(a.t));
      for(const x of A){const it=x.it;const ln=(it.split&&it.split.length?it.split.map(z=>z.el).join(" / "):(it.eline&&it.eline.label)||it.nline||it.line||"");
        const vw=[it.hscen==="up"?"Upside only":it.hscen==="down"?"Downside only":it.hscen==="bleed"?"Amazon bleed-down only":it.hscen==="base"?"Base only":it.scen&&it.scen!=="both"?(it.scen==="nosale"?(it.hscen==="harvest"?"Amazon bleed-down only":it.hscen==="hold"?"Downside only":"No-sale views only"):"Sale only"):"",it.gscen?(it.gscen==="flat"?"No growth only":"Budget only"):""].filter(Boolean).join(", ")||"All";
        const vals=[it.label||it.id,EN(it.e),ln,vw,...x.per.map(v=>Math.round(v*10)/10)];vals.forEach((v,j)=>{const c=ws.getCell(r,2+j);c.value=v;if(j>=4)c.numFmt=NF});
        const c=ws.getCell(r,11);c.value={formula:`SUM(F${r}:J${r})`,result:x.rt};c.numFmt=NF;c.font={bold:true};
        const w=ws.getCell(r,12);w.value=String(it.note||"").slice(0,600);w.font={size:9,color:{argb:"FF"+XC.muted}};w.alignment={wrapText:false};r++}
      ws.getCell(r,2).value="Total";ws.getCell(r,2).font={bold:true};for(let j=0;j<6;j++){const c=ws.getCell(r,6+j);const col=String.fromCharCode(70+j);c.value={formula:`SUM(${col}${r0}:${col}${r-1})`,result:Math.round(A.reduce((a,x)=>a+(j<5?x.per[j]:x.rt),0)*10)/10};c.numFmt=NF;c.font={bold:true}}
      ws.views=[{state:"frozen",ySplit:5,xSplit:2}]}}

  /* 8 · Month-end close: the model's Bridge Detail, Exceptionals and CF Mapping in full, Nov–Dec rebuilt from this page */
  {const m=St.months.find(x=>x.xl);const L=m&&xlLive(m,doc);if(L){{const mos=(L.XL.live&&L.XL.live.months)||[];const cols=W.map((w,i)=>mos.includes(w.slice(0,7))?CL(4+i):null).filter(Boolean);const fx=RG.fu&&cols.length?"("+cols.map(c=>"'Funding'!"+c+RG.fu.tot).join("+")+")":"0";for(const S of Object.values(L.sh))for(const [k,f] of S.F)if(f.includes("__FUND__"))S.F.set(k,f.replace("__FUND__",fx))}const DARK=new Set(["1F3864","0E5E6F","203864","002060"]);
    for(const s of L.XL.sheets){const S=L.sh[s.name];const ws=wb.addWorksheet(s.name,{properties:{tabColor:{argb:"FF"+(XC.tab[s.name]||"7A4E9E")}},views:[{showGridLines:false}],pageSetup:{orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
      let maxC=2,maxR=1;for(const k of S.M.keys()){const [r,c]=k.split(":").map(Number);if(c>maxC)maxC=c;if(r>maxR)maxR=r}
      for(let c=1;c<=maxC;c++)ws.getColumn(c).width=c===1?3:12;
      for(const [Lc,w] of Object.entries(s.w||{}))ws.getColumn(xcn(Lc)).width=xcn(Lc)===2?Math.max(w,34):Math.max(w,4);
      for(const Lc of s.hc||[])ws.getColumn(xcn(Lc)).hidden=true;
      for(const [k,x] of S.M){const [r,c]=k.split(":").map(Number);const cell=ws.getCell(r,c);const st=x.s||{};
        const fm=S.F.get(k);cell.value=fm?(x.v===null||x.v===undefined||x.v===""?{formula:fm}:{formula:fm,result:x.v}):x.v;if(st.n)cell.numFmt=st.n;const dk=st.bg&&DARK.has(st.bg);
        cell.font={bold:!!st.b,italic:!!st.i,size:10,color:{argb:"FF"+(dk?"FFFFFF":st.fc||XC.ink)}};if(st.bg)cell.fill=fill(st.bg)}
      const lb=L.XL.live&&L.XL.live.bridge;if(lb&&s.name===lb.sheet&&RG.co&&RG.co.gE){const wi=W.indexOf(lb.eopWeek);if(wi>=0)setF(ws,lb.rep,xcn(lb.col),`${q("Consol. FCF")}${CL(3+wi)}${RG.co.gE}`)}
      let r=maxR+2;
      if(lb&&s.name===lb.sheet){const D=closeDefer(doc,L.XL.live.months||[]),Kc=xcn(lb.col);ws.getCell(r,2).value=`Exceptionals moved in Timing or deferred in the dashboard (Nov–Dec, USD'000) · total feeds row ${lb.defer||""} of the bridge`;ws.getCell(r,2).font={bold:true,size:11,color:{argb:"FF"+XC.navy}};r++;
        const d0=r;for(const x of D){ws.getCell(r,2).value=`${x.label}${x.e?" · "+x.e:""}`;const c=ws.getCell(r,Kc);c.value=x.v;c.numFmt=NF;r++}
        const dtR=r;ws.getCell(r,2).value="Total moved or deferred";ws.getCell(r,2).font={bold:true};{const c=ws.getCell(r,Kc);c.value=D.length?{formula:`SUM(${lb.col}${d0}:${lb.col}${r-1})`,result:D.reduce((a,x)=>a+x.v,0)}:0;c.numFmt=NF;c.font={bold:true}}
        if(lb.defer){const c=ws.getCell(lb.defer,Kc);c.value={formula:`${lb.col}${dtR}`,result:L.g(S,lb.defer,lb.col)}}r++;
        ws.getCell(r,2).value=`Unreconciled now (row ${lb.unrec}, with them)`;ws.getCell(r,2).font={bold:true};{const c=ws.getCell(r,Kc);c.value={formula:`${lb.col}${lb.unrec}`};c.numFmt=NF;c.font={bold:true};c.fill=fill(XC.grand)}const ub=r;r++;
        ws.getCell(r,2).value="Unreconciled without them";{const c=ws.getCell(r,Kc);c.value={formula:`${lb.col}${ub}-${lb.col}${dtR}`};c.numFmt=NF}r++;
        ws.getCell(r,2).value=`Hedge, AlixPartners and Exceptionals paid (rows ${lb.hedge}–${lb.exc}) are the exceptional payments in full; this total is row ${lb.defer||""}.`;ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r+=2}
      ws.getCell(r,2).value="Notes";ws.getCell(r,2).font={bold:true,size:11,color:{argb:"FF"+XC.navy}};r++;
      for(const t of [L.XL.asOf,`Nov and Dec recalculated from the dashboard (${doc.label}, week of ${dty(doc.weekStart)}) on ${dty(new Date().toISOString().slice(0,10))}.`,...(s.notes||[])].filter(Boolean)){ws.getCell(r,2).value="• "+t;ws.getCell(r,2).font={size:9,color:{argb:"FF"+XC.muted}};r++}}}}

  for(const f of later)f();
  const foot=wb.getWorksheet("Summary")||wb.worksheets[0];const lr=foot.rowCount+2;foot.getCell(lr,2).value=`Prepared on ${dty(new Date().toISOString().slice(0,10))} from the Heroes weekly cash flow. USD'000. Source: ${doc.source||""}${X.changed?" · includes adjustments made in the dashboard":""}.`;foot.getCell(lr,2).font={italic:true,size:8,color:{argb:"FF"+XC.muted}};
  if(chartQ.length){const cs=wb.addWorksheet("Charts",{properties:{tabColor:{argb:"FF"+XC.teal}},views:[{showGridLines:false}]});cs.getColumn(1).width=2;cs.getCell("B2").value="Charts";cs.getCell("B2").font={bold:true,size:14,color:{argb:"FF"+XC.teal}};let cr=4;
    for(const c of chartQ){cs.getCell(cr,2).value=c.title;cs.getCell(cr,2).font={bold:true,size:11};cr++;const id=wb.addImage({base64:c.png,extension:"png"});const hr=Math.ceil(c.H*0.94/20);cs.addImage(id,{tl:{col:1,row:cr-1},br:{col:13,row:cr-1+hr},editAs:"oneCell"});cr+=hr+2}}
  return {buf:await fixXLSX((stripNotes(wb),await wb.xlsx.writeBuffer())),name:`Heroes_Cashflow_${doc.label}${St.scen==="nosale"?(St.harv?"_AmazonBleed":"_Downside"):(St.up?"_Upside":"_Base")}${St.scen==="sale"&&!(St.lev&&St.lev.nexxus===true)?"_NoNexxus":""}${St.lev&&St.lev.refi===true?"_Refi":""}${St.lev&&St.lev.shopify===true?"_Shopify":""}${St.lev&&St.lev.goglobal===true?"_GoGlobal":""}${St.lev&&St.lev.flexport===true?"_LoseFlexport":""}${St.lev&&St.lev.hsbc===true?"_HSBC1M":""}_board.xlsx`};
  }finally{St.yy=yy}
}
/* ---------- full model workbook: the whole dashboard rebuilt in formulas (Joanna 4 Dec: "cada semana créame un spreadsheet modelado completamente que replique esto") ----------
   Inputs (blue): Model lines, Assumptions, Typed weeks, Weekly values, Items, Opening cash. Everything else is a formula.
   Lines = Typed week > Assumption (in its range) > Weekly values > Model. Entity = its lines + its items. Group = sum of entities. Checks compare with the dashboard. */
async function modelXLSX(){
  const ExcelJS=await loadXL();
  const doc=St.weeks.find(w=>w.id===St.cur);const X=C(doc),fc=X.fc,W=doc.weeks,N=W.length;
  const raw=(St.entdetail[doc.id]||{}).entities||{};
  if(!St.entdetail[doc.id]||!fc.entities||!Object.keys(raw).length)throw new Error("The entity detail for this week is not loaded yet: wait a few seconds and try again.");
  const wb=new ExcelJS.Workbook();wb.creator="Heroes treasury";wb.created=new Date();wb.calcProperties={fullCalcOnLoad:true};
  const fill=a=>({type:"pattern",pattern:"solid",fgColor:{argb:"FF"+a}});
  const BLUE={color:{argb:"FF1F4FD1"}},BOLD={bold:true};
  const CL=c=>{let s="";while(c>0){const m=(c-1)%26;s=String.fromCharCode(65+m)+s;c=(c-m-1)/26}return s};
  const q=n=>"'"+n.replace(/'/g,"''")+"'!";
  const r3=v=>Math.round((+v||0)*1000)/1000;
  const dateOf=iso=>new Date(iso+"T00:00:00Z");
  const WC=7,WL=WC+N-1;                       /* weeks in columns G.. on every grid sheet */
  const wc=i=>CL(WC+i);
  const catL=c=>(CATS.find(x=>x[0]===c)||[,c])[1];
  const CAT_ORDER=["cobros","mkt","pos","log","opex","int","tax","oth","one","fund","ic"];
  const strip=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
  const sheet=(name,color,title,sub)=>{const ws=wb.addWorksheet(name,{properties:{tabColor:{argb:"FF"+(color||XC.navy)}},views:[{state:"frozen",xSplit:WC-1,ySplit:5,showGridLines:false}]});
    ws.getCell("B1").value=title||name;ws.getCell("B1").font={bold:true,size:14,color:{argb:"FF"+(color||XC.navy)}};
    ws.getCell("B2").value=`Heroes · ${doc.label} · week of ${dty(doc.weekStart)} · USD'000 · + cash in, (−) cash out`+(sub?" · "+sub:"");ws.getCell("B2").font={size:9,color:{argb:"FF"+XC.muted}};
    ws.getColumn(1).width=2;return ws};
  const weekHead=(ws,labels,extra)=>{labels.forEach((l,i)=>{const c=ws.getCell(4,2+i);c.value=l;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.navy)});
    W.forEach((w,i)=>{const c=ws.getCell(4,WC+i);c.value=i===0?(ws.name==="Summary"?dateOf(w):{formula:"'Summary'!$G$4",result:dateOf(w)}):{formula:`${wc(i-1)}4+7`,result:dateOf(w)};c.numFmt="d mmm yy";c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.navy);c.alignment={horizontal:"center"};
      const d=ws.getCell(5,WC+i);d.value=doc.weekNums?+doc.weekNums[i]:i+1;d.font={size:9,color:{argb:"FF"+XC.muted}};d.alignment={horizontal:"center"};ws.getColumn(WC+i).width=10});
    (extra||[]).forEach((l,j)=>{const c=ws.getCell(4,WL+1+j);c.value=l;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.teal)})};
  const num=(cell,v,input)=>{cell.value=v;cell.numFmt=NF;if(input)cell.font=BLUE};
  const fx=(cell,f,res)=>{cell.value=res===undefined?{formula:f}:{formula:f,result:r3(res)};cell.numFmt=NF};
  const WKD=i=>`${wc(i)}$4`;                  /* week start date of column i */

  /* ---- 1. the line list: every entity line of the model, plus the part of a category the model does not split by line ---- */
  const rows=[];                              /* {e,cat,label,ix,v} */
  for(const e of ENT_ORDER){const R=raw[e];if(!R)continue;
    for(const cat of CAT_ORDER){const ls=(R.lines&&R.lines[cat])||[],cv=(R.cats&&R.cats[cat])||null;
      ls.forEach((l,ix)=>rows.push({e,cat,label:l.label,ix,v:l.v.slice(0,N)}));
      if(cv){const rest=cv.slice(0,N).map((x,i)=>r3(x-ls.reduce((a,l)=>a+(+l.v[i]||0),0)));if(rest.some(x=>Math.abs(x)>=0.0005))rows.push({e,cat,label:"(rest of the category in the model, not split by line)",ix:-1,v:rest})}}
    /* the model's entity cash moves at 3 decimals, its categories at 2: the difference is kept so the cash ties exactly */
    const me=doc.forecast.entities&&doc.forecast.entities[e];if(me){const rd=W.map((w,i)=>r3((me.eop[i]-me.bop[i])-CAT_ORDER.reduce((a,c)=>a+((R.cats&&R.cats[c]&&+R.cats[c][i])||0),0)));if(rd.some(x=>Math.abs(x)>=0.0005))rows.push({e,cat:"oth",label:"(rounding in the model: entity cash vs its categories)",ix:-1,v:rd})}}
  const R0=6,rowOf=new Map();rows.forEach((r,k)=>{if(r.ix>=0)rowOf.set(ELK(r.e,r.cat,r.ix),R0+k)});
  const gridSheet=(name,color,title,sub,cellFn,extraHead)=>{const ws=sheet(name,color,title,sub);weekHead(ws,["Entity","Category","Line","Entity ccy","Note (values are USD'000)"],extraHead);
    ws.getColumn(2).width=7;ws.getColumn(3).width=16;ws.getColumn(4).width=46;ws.getColumn(5).width=6;ws.getColumn(6).width=30;
    rows.forEach((r,k)=>{const rr=R0+k;ws.getCell(rr,2).value=r.e;ws.getCell(rr,3).value=r.cat;ws.getCell(rr,4).value=r.label;ws.getCell(rr,5).value=(raw[r.e]&&raw[r.e].ccy)||"USD";
      for(let i=0;i<N;i++)cellFn(ws,rr,i,r,k)});
    return ws};
  /* model lines (inputs) */
  gridSheet("Model lines","4B5563","Model lines (inputs)","each entity line as it comes from the weekly model, in USD'000",(ws,rr,i,r)=>num(ws.getCell(rr,WC+i),r3(r.v[i]),true));
  /* changes made in the dashboard on entity lines */
  const EI=St.items.filter(i=>i.week===doc.id&&i.kind==="adj"&&i.eline);
  const keyOf=it=>{const ix=elIdx(doc,it.e,it.eline.cat,it.eline);return ix<0?null:ELK(it.e,it.eline.cat,ix)};
  const man=new Map(),rule=new Map(),setv=new Map(),lost=[];
  for(const it of EI){const k=keyOf(it);if(!k||!rowOf.has(k)){lost.push(it);continue}
    if(it.mode==="man"){const i=W.indexOf(it.w);if(i>=0)man.set(k+"@"+i,it)}else if(it.mode==="rule"){if(!rule.has(k))rule.set(k,it)}else if(it.mode==="set"){if(!setv.has(k))setv.set(k,it)}}
  const KK=r=>r.ix>=0?ELK(r.e,r.cat,r.ix):null;
  gridSheet("Typed weeks","A86200","Typed weeks (inputs)","a value typed for one week wins over everything else; blank = not typed",(ws,rr,i,r)=>{const it=KK(r)&&man.get(KK(r)+"@"+i);if(it){num(ws.getCell(rr,WC+i),r3(it.val),true);ws.getCell(rr,WC+i).fill=fill("FFE98A");if(it.note&&!ws.getCell(rr,6).value)ws.getCell(rr,6).value=it.note}});
  gridSheet("Weekly values","3C79B5","Weekly values (inputs)","weekly values loaded for a line, e.g. collections phased by payment terms; blank = model",(ws,rr,i,r)=>{const it=KK(r)&&setv.get(KK(r));if(it&&it.set&&it.set[W[i]]!==undefined){num(ws.getCell(rr,WC+i),r3(it.set[W[i]]),true);ws.getCell(rr,WC+i).fill=fill("E3EEFB")}if(it&&i===0)ws.getCell(rr,6).value=(it.chip||"Weekly values")+(it.note?": "+it.note:"")});
  /* assumptions: parameters after the weeks, schedule as formulas */
  const PA=WL+2;const P=j=>CL(PA+j);           /* Amount, Ccy, FX, Sign, Freq, Day, From, Until, k0, step */
  const aws=gridSheet("Assumptions","1F4F9A","Line assumptions","amount and frequency for a line (W, 2W, M, Q, Y or 1 = one-off); inside From..Until it replaces the model, 0 stops the line",(ws,rr,i,r)=>{
    const it=KK(r)&&rule.get(KK(r));if(!it)return;const p=`$${P(0)}${rr}`,fxc=`$${P(2)}${rr}`,sg=`$${P(3)}${rr}`,fq=`$${P(4)}${rr}`,dy=`$${P(5)}${rr}`,fr=`$${P(6)}${rr}`,un=`$${P(7)}${rr}`,k0=`$${P(8)}${rr}`,st=`$${P(9)}${rr}`,wk=WKD(i);
    const v=`${sg}*ABS(${p})*${fxc}`;
    const chk=d=>`IF(AND((YEAR(${d})-YEAR(${fr}))*12+MONTH(${d})-MONTH(${fr})>=${k0},MOD((YEAR(${d})-YEAR(${fr}))*12+MONTH(${d})-MONTH(${fr})-${k0},${st})=0,DATE(YEAR(${d}),MONTH(${d}),MIN(${dy},DAY(EOMONTH(${d},0))))>=${wk},DATE(YEAR(${d}),MONTH(${d}),MIN(${dy},DAY(EOMONTH(${d},0))))<=${wk}+6),1,0)`;
    const f=`IF(OR(${wk}<${fr},${wk}>${un}),"",IF(${fq}="W",${v},IF(${fq}="2W",IF(MOD((${wk}-${fr})/7,2)=0,${v},0),IF(${fq}="1",IF(${wk}=${fr},${v},0),${v}*(${chk(wk)}+IF(MONTH(${wk}+6)<>MONTH(${wk}),${chk(wk+"+6")},0))))))`;
    const sch=ruleSched(doc,it.rule),inR=i>=W.indexOf(it.rule.start)&&i<=W.indexOf(it.rule.end);fx(ws.getCell(rr,WC+i),f,inR?(sch[W[i]]||0):undefined);ws.getCell(rr,WC+i).fill=fill("E3EEFB")},
    ["","Amount (local, k)","Ccy","FX to USD","Sign (+1 in / −1 out)","Freq","Day","From week","Until week","first month counts? (0/1)","months step"]);
  rows.forEach((r,k)=>{const rr=R0+k,it=KK(r)&&rule.get(KK(r));if(!it)return;const ru=it.rule;
    const put=(j,v,inp,fmt)=>{const c=aws.getCell(rr,PA+j);c.value=v;if(inp)c.font=BLUE;if(fmt)c.numFmt=fmt};
    put(0,Math.abs(+ru.amt||0),1,"#,##0.0");put(1,ru.ccy,1);put(2,ru.ccy==="USD"?1:(+ru.fx||fxOf(ru.ccy)),1,"0.0000");put(3,ru.sign<0?-1:1,1);put(4,ru.freq,1);put(5,+ru.day||dateOf(ru.start).getUTCDate(),1);
    put(6,dateOf(ru.start),1,"d mmm yy");put(7,dateOf(ru.freq==="1"?ru.start:ru.end),1,"d mmm yy");
    aws.getCell(rr,PA+8).value={formula:`IF(DATE(YEAR(${P(6)}${rr}),MONTH(${P(6)}${rr}),MIN(${P(5)}${rr},DAY(EOMONTH(${P(6)}${rr},0))))<${P(6)}${rr},1,0)`};
    aws.getCell(rr,PA+9).value={formula:`IF(${P(4)}${rr}="Q",3,IF(${P(4)}${rr}="Y",12,1))`};
    aws.getCell(rr,6).value=it.note||ruleTxt(ru)});
  for(let j=0;j<10;j++)aws.getColumn(PA+j).width=11;
  /* final lines */
  const live=new Map();{const ed=X.ed||{};for(const r of rows){if(r.ix<0)continue;const l=ed[r.e]&&ed[r.e].lines&&ed[r.e].lines[r.cat]&&ed[r.e].lines[r.cat][r.ix];if(l)live.set(KK(r),l.v)}}
  gridSheet("Lines","0E5E6F","Lines used in the cashflow","= typed week, else the assumption inside its range, else weekly values, else the model",(ws,rr,i,r)=>{const g=c=>`${q(c)}${wc(i)}${rr}`;
    const lv=r.ix>=0&&live.get(KK(r));fx(ws.getCell(rr,WC+i),`IF(${g("Typed weeks")}<>"",${g("Typed weeks")},IF(${g("Assumptions")}<>"",${g("Assumptions")},IF(${g("Weekly values")}<>"",${g("Weekly values")},${g("Model lines")})))`,lv?lv[i]:r.v[i])});

  /* ---- 2. HSBC ID facility repayments (and any other item computed from lines) ---- */
  const idf=itemsOf(doc,"adj").filter(i=>i.mode==="idf");const idfRow=new Map();
  if(idf.length){const ws=sheet("HSBC ID","2F7D4F","HSBC ID facility","what is still owed is repaid from each week's financed collections until it is 0");weekHead(ws,["","","Row","",""]);ws.getColumn(4).width=52;
    let r=R0;for(const it of idf){const f=it.idf||{};const refs=(f.lines||[]).map(el=>{const ix=elIdx(doc,it.e,f.cat,el);return ix<0?null:rowOf.get(ELK(it.e,f.cat,ix))}).filter(Boolean);
      ws.getCell(r,2).value=it.e;ws.getCell(r,4).value=it.label;ws.getCell(r,4).font=BOLD;r++;
      ws.getCell(r,4).value="Balance to repay (local, k)";num(ws.getCell(r,WC),+f.bal||0,true);ws.getCell(r,5).value=f.ccy;const rb=r;r++;
      ws.getCell(r,4).value="FX to USD";num(ws.getCell(r,WC),+f.fx||1,true);ws.getCell(r,WC).numFmt="0.0000";const rf=r;r++;
      ws.getCell(r,4).value="Financed collections (Lines rows "+refs.join(", ")+")";const rc=r;
      for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),refs.length?refs.map(x=>`${q("Lines")}${wc(i)}${x}`).join("+"):"0");r++;
      ws.getCell(r,4).value="Redraw (local, k) · input";const rd=r;for(let i=0;i<N;i++)num(ws.getCell(r,WC+i),+((f.draws||{})[W[i]])||0,true);r++;
      ws.getCell(r,4).value="Facility limit (local, k) · input";num(ws.getCell(r,WC),+f.lim||0,true);const rl=r;r++;
      ws.getCell(r,4).value="Owed at the start of the week (USD)";const ro=r;
      for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),i?`${wc(i-1)}${ro}+${wc(i-1)}${rd}*${wc(0)}${rf}+${wc(i-1)}${ro+1}`:`${wc(0)}${rb}*${wc(0)}${rf}`);r++;
      ws.getCell(r,4).value="Repayment (USD)";const pay=X&&itemsOf(doc,"adj").find(x=>x.id===it.id);const S=idfSched(doc,it.id)||[];
      for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`-MIN(MAX(0,${wc(i)}${ro}+${wc(i)}${rd}*${wc(0)}${rf}),MAX(0,${wc(i)}${rc}))`,S[i]?-S[i].repay*(+f.fx||1):undefined);const rr=r;r++;
      ws.getCell(r,4).value="Owed at the end of the week (local, k)";for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`(${wc(i)}${ro}+${wc(i)}${rd}*${wc(0)}${rf}+${wc(i)}${rr})/${wc(0)}${rf}`,S[i]?S[i].close:undefined);const rce=r;r++;
      ws.getCell(r,4).value="Available to draw (local, k) = limit − owed";for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`IF(${wc(0)}${rl}>0,${wc(0)}${rl}-${wc(i)}${rce},0)`);r++;
      ws.getCell(r,4).value="Cash effect (USD) = redraw + repayment → Items";ws.getCell(r,4).font=BOLD;
      for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`${wc(i)}${rd}*${wc(0)}${rf}+${wc(i)}${rr}`,pay&&pay.pay?-(-(pay.pay[W[i]]||0)):undefined);idfRow.set(it.id,r);r+=2}}

  /* ---- 3. items: every change made in the dashboard that is not an entity line, plus the model's own one-offs and taxes they replace ---- */
  const IC=11;const iwc=i=>CL(IC+i);
  const iws=wb.addWorksheet("Items",{properties:{tabColor:{argb:"FF9A6B00"}},views:[{state:"frozen",xSplit:IC-1,ySplit:5,showGridLines:false}]});
  iws.getCell("B1").value="Items (inputs)";iws.getCell("B1").font={bold:true,size:14,color:{argb:"FF9A6B00"}};
  iws.getCell("B2").value=`One-offs, taxes, adjustments, funding, intercompany transfers. Rows marked "in model" are the model's own one-offs/taxes, taken out because the items replace them. USD'000.`;iws.getCell("B2").font={size:9,color:{argb:"FF"+XC.muted}};
  ["Id","Kind","Entity","From","To","Section","Line","Label","Note"].forEach((h,j)=>{const c=iws.getCell(4,2+j);c.value=h;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.navy)});
  W.forEach((w,i)=>{const c=iws.getCell(4,IC+i);c.value=i===0?{formula:"'Summary'!$G$4",result:dateOf(w)}:{formula:`${iwc(i-1)}4+7`,result:dateOf(w)};c.numFmt="d mmm yy";c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.navy);iws.getColumn(IC+i).width=10});
  [12,6,7,6,6,8,18,44,30].forEach((w,j)=>iws.getColumn(2+j).width=w);
  const lineOf=(sid,lid)=>{const s=fc.sections.find(x=>x.id===sid);if(!s)return "";const l=s.lines.find(x=>x.id===lid);return l?l.id:(s.lines[0]||{}).id||""};
  const IR=[];const base=doc.base||{};
  for(const k of ["exc","tax"])for(const b of base[k]||[])IR.push({it:b,sg:-1,kind:k+" (in model)",sid:SEC_FOR[k]});
  for(const it of itemsOf(doc)){if(it.eline)continue;if(it.kind==="upl"&&(!it.inc||it.removed))continue;
    IR.push({it,sg:1,kind:it.kind+(it.mode==="idf"?" (computed)":""),sid:it.kind==="adj"||it.kind==="tim"?it.sec:it.kind==="ic"?"ic":SEC_FOR[it.kind]})}
  IR.forEach((x,k)=>{const r=6+k,it=x.it;const v=[it.id||"",x.kind,it.kind==="ic"?"":it.e||"",it.from||"",it.to||"",x.sid||"",it.kind==="ic"?"":it.kind==="upl"?"upl":it.kind==="adj"?lineOf(x.sid,it.line):lineOf(x.sid,""),it.label||"",it.note||""];
    v.forEach((y,j)=>iws.getCell(r,2+j).value=y);if(x.sg<0)iws.getRow(r).font={italic:true,color:{argb:"FF"+XC.muted}};
    for(let i=0;i<N;i++){const c=iws.getCell(r,IC+i);if(idfRow.has(it.id))fx(c,`${q("HSBC ID")}${wc(i)}${idfRow.get(it.id)}`,(it.pay||{})[W[i]]||0);else{const a=x.sg*(+(it.pay||{})[W[i]]||0);num(c,a?r3(a):null,true)}}});
  const IXTRA=50;for(let k=0;k<IXTRA;k++){const rr=6+IR.length+k;for(let j=2;j<IC+N;j++)iws.getCell(rr,j).fill=fill(XC.lowF)}
  const IL=6+IR.length+IXTRA-1;const IRng=col=>`${q("Items")}$${col}$6:$${col}$${Math.max(6,IL)}`;const IWk=i=>`${q("Items")}${iwc(i)}$6:${iwc(i)}$${Math.max(6,IL)}`;

  /* ---- 4. one sheet per entity ---- */
  const ENTR={};const LRng=(col)=>`${q("Lines")}$${col}$${R0}:$${col}$${R0+rows.length-1}`;
  for(const e of ENT_ORDER){if(!raw[e]||!fc.entities||!fc.entities[e])continue;
    const ws=sheet(e,XC.ent[e],`${ENT[e]} · weekly cashflow`,"lines link to the Lines sheet; items to the Items sheet");weekHead(ws,["","","","",""],["Total"]);ws.getColumn(4).width=50;
    let r=6;const op=r;ws.getCell(r,4).value="Opening cash";ws.getCell(r,4).font=BOLD;
    for(let i=0;i<N;i++){if(i===0)num(ws.getCell(r,WC),r3(fc.entities[e].bop[0]),true);else fx(ws.getCell(r,WC+i),`${wc(i-1)}{CLOSE}`)}
    r+=2;const catRows=[];
    for(const cat of CAT_ORDER){const lr=rows.map((x,k)=>({x,k})).filter(o=>o.x.e===e&&o.x.cat===cat);
      const hasIt=IR.some(o=>(o.it.kind==="ic"?(o.it.from===e||o.it.to===e):o.it.e===e&&o.sid===cat));if(!lr.length&&!hasIt&&!(cat==="ic"&&IR.some(o=>o.it.kind==="ic")))continue;
      const hr=r;ws.getCell(r,4).value=catL(cat);ws.getCell(r,4).font=BOLD;ws.getRow(r).fill=fill(XC.grey);r++;const d0=r;
      for(const o of lr){ws.getCell(r,4).value="   "+o.x.label;for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`${q("Lines")}${wc(i)}${R0+o.k}`);ws.getRow(r).outlineLevel=1;r++}
      ws.getCell(r,4).value=cat==="ic"?"   Transfers booked in the dashboard (Items: to − from)":"   Changes entered in the dashboard (Items)";ws.getRow(r).outlineLevel=1;
      for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),cat==="ic"?`SUMIFS(${IWk(i)},${IRng("F")},"${e}",${IRng("C")},"ic")-SUMIFS(${IWk(i)},${IRng("E")},"${e}",${IRng("C")},"ic")`:`SUMIFS(${IWk(i)},${IRng("D")},"${e}",${IRng("G")},"${cat}")`);r++;
      for(let i=0;i<N;i++){fx(ws.getCell(hr,WC+i),`SUM(${wc(i)}${d0}:${wc(i)}${r-1})`);ws.getCell(hr,WC+i).font=BOLD}
      fx(ws.getCell(hr,WL+1),`SUM(${wc(0)}${hr}:${wc(N-1)}${hr})`);catRows.push([cat,hr])}
    r++;const nr=r;ws.getCell(r,4).value="Net flow";ws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),catRows.map(([,h])=>`${wc(i)}${h}`).join("+")||"0");fx(ws.getCell(r,WL+1),`SUM(${wc(0)}${r}:${wc(N-1)}${r})`);r++;
    const cr=r;ws.getCell(r,4).value="Closing cash";ws.getCell(r,4).font={bold:true,size:11};
    for(let i=0;i<N;i++){fx(ws.getCell(r,WC+i),`${wc(i)}${op}+${wc(i)}${nr}`,fc.entities[e].eop[i]);ws.getCell(r,WC+i).font=BOLD;ws.getCell(r,WC+i).fill=fill(XC.grand)}
    for(let i=1;i<N;i++){const c=ws.getCell(op,WC+i);c.value={formula:`${wc(i-1)}${cr}`,result:r3(fc.entities[e].bop[i])}}
    const mn=entMin(e);r+=1;ws.getCell(r,4).value="Minimum for this entity";num(ws.getCell(r,WC),mn,true);const mr=r;r++;
    ws.getCell(r,4).value="Headroom over the minimum";for(let i=0;i<N;i++)fx(ws.getCell(r,WC+i),`${wc(i)}${cr}-$${wc(0)}$${mr}`);
    ws.addConditionalFormatting({ref:`${wc(0)}${cr}:${wc(N-1)}${cr}`,rules:[{type:"cellIs",operator:"lessThan",priority:1,formulae:["0"],style:{font:{bold:true,color:{argb:"FF"+XC.neg}},fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}}}},{type:"cellIs",operator:"lessThan",priority:2,formulae:[`$${wc(0)}$${mr}`],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.lowF}}}}]});
    ENTR[e]={op,cr,cats:Object.fromEntries(catRows),nr}}

  /* ---- 5. group ---- */
  const gws=sheet("Group",XC.navy,"Group cashflow","sum of the entity sheets");weekHead(gws,["","","","",""],["Total"]);gws.getColumn(4).width=50;
  const ES=ENT_ORDER.filter(e=>ENTR[e]);let r=6;const gop=r;gws.getCell(r,4).value="Opening cash";gws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),ES.map(e=>`${q(e)}${wc(i)}${ENTR[e].op}`).join("+"),fc.bop[i]);r+=2;
  const gcat=[];for(const cat of CAT_ORDER){if(!ES.some(e=>ENTR[e].cats[cat]))continue;gws.getCell(r,4).value=catL(cat);for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),ES.filter(e=>ENTR[e].cats[cat]).map(e=>`${q(e)}${wc(i)}${ENTR[e].cats[cat]}`).join("+"));fx(gws.getCell(r,WL+1),`SUM(${wc(0)}${r}:${wc(N-1)}${r})`);gcat.push(r);r++}
  r++;const gnr=r;gws.getCell(r,4).value="Net flow";gws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),gcat.map(x=>`${wc(i)}${x}`).join("+"));fx(gws.getCell(r,WL+1),`SUM(${wc(0)}${r}:${wc(N-1)}${r})`);r++;
  const gcr=r;gws.getCell(r,4).value="Closing cash";gws.getCell(r,4).font={bold:true,size:11};for(let i=0;i<N;i++){fx(gws.getCell(r,WC+i),`${wc(i)}${gop}+${wc(i)}${gnr}`,fc.eop[i]);gws.getCell(r,WC+i).font=BOLD;gws.getCell(r,WC+i).fill=fill(XC.grand)}r++;
  gws.getCell(r,4).value="Group minimum cash";num(gws.getCell(r,WC),St.settings.minCash||3000,true);const gmr=r;r++;
  gws.getCell(r,4).value="Headroom over the minimum";for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),`${wc(i)}${gcr}-$${wc(0)}$${gmr}`);r++;
  gws.getCell(r,4).value="Closing cash excl. Tutti Bambini";if(ENTR.TUT)for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),`${wc(i)}${gcr}-${q("TUT")}${wc(i)}${ENTR.TUT.cr}`);r+=2;
  gws.getCell(r,4).value="Closing cash by entity";gws.getCell(r,4).font=BOLD;r++;const ger={};
  for(const e of ES){gws.getCell(r,4).value=ENT[e];for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),`${q(e)}${wc(i)}${ENTR[e].cr}`,fc.entities[e].eop[i]);ger[e]=r;r++}
  /* transfers plan: the dashboard's proposed transfers (inputs, editable); forecast sweeps are already in the entity lines */
  const PT=planTransfers(doc,X,N),TN=PT.out.filter(t=>!t.short);
  const tws=wb.addWorksheet("Transfers",{properties:{tabColor:{argb:"FF"+XC.tab.Transfers}},views:[{state:"frozen",ySplit:5,showGridLines:false}]});
  tws.getCell("B1").value="Transfers plan (inputs)";tws.getCell("B1").font={bold:true,size:14,color:{argb:"FF"+XC.tab.Transfers}};
  tws.getCell("B2").value="New transfers proposed by the dashboard so every entity keeps its minimum. Edit, delete or add rows (entity codes). Month-end sweeps already in the forecast are in the entity lines, not here. No funding is ever proposed: what no entity can cover is listed below as a gap. USD'000.";tws.getCell("B2").font={size:9,color:{argb:"FF"+XC.muted}};
  ["Week","Status","From","To","Ccy","Amount (local)","USD'000","Why"].forEach((x,j)=>{const c=tws.getCell(4,2+j);c.value=x;c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill=fill(XC.navy)});[12,8,7,7,6,14,10,90].forEach((w,j)=>tws.getColumn(2+j).width=w);
  const TA=6,TB=TA+Math.max(TN.length,1)+24;let tr=TA;
  for(const t of TN){const wk=tws.getCell(tr,2);wk.value={formula:`${q("Summary")}$G$4+7*${t.w}`,result:dateOf(W[t.w])};wk.numFmt="d mmm yy";
    tws.getCell(tr,3).value="New";tws.getCell(tr,4).value=t.from;tws.getCell(tr,5).value=t.to;tws.getCell(tr,6).value=t.ccy;num(tws.getCell(tr,7),Math.round((t.ccy==="USD"?t.usd:t.lc)*1000),true);num(tws.getCell(tr,8),r3(t.usd),true);tws.getCell(tr,9).value=strip(t.why||"");tr++}
  for(let k=tr;k<=TB;k++)[2,3,4,5,6,7,8].forEach(j=>tws.getCell(k,j).fill=fill(XC.lowF));
  tws.getCell(TB+2,2).value="Entities still below the minimum after the plan (gap for you to fund or fix; nothing is booked)";tws.getCell(TB+2,2).font={bold:true,color:{argb:"FF"+XC.neg}};
  let gr2=TB+3;if(!PT.gaps.length){tws.getCell(gr2,2).value="None";gr2++}
  for(const g of PT.gaps){tws.getCell(gr2,2).value=`${g.e}: below the minimum from the week of ${dty(W[g.w])}; worst week ${dty(W[g.wm])}`;gr2++}
  const TR=c=>`${q("Transfers")}$${c}$${TA}:$${c}$${TB}`;
  r++;gws.getCell(r,4).value="Closing cash by entity after the transfers plan (Transfers sheet)";gws.getCell(r,4).font=BOLD;r++;const gar={};
  for(const e of ES){gws.getCell(r,4).value=ENT[e];
    for(let i=0;i<N;i++){const up=`${TR("B")},"<="&${wc(i)}$4`;fx(gws.getCell(r,WC+i),`${wc(i)}${ger[e]}+SUMIFS(${TR("H")},${TR("E")},"${e}",${up})-SUMIFS(${TR("H")},${TR("D")},"${e}",${up})`,PT.after[e]?PT.after[e][i]:fc.entities[e].eop[i])}
    const mc6=gws.getCell(r,6);mc6.value={formula:`${q(e)}$${wc(0)}$${ENTR[e].cr+1}`,result:entMin(e)};mc6.numFmt=NF;mc6.font={size:9,color:{argb:"FF"+XC.muted}};
    gws.addConditionalFormatting({ref:`${wc(0)}${r}:${wc(N-1)}${r}`,rules:[{type:"cellIs",operator:"lessThan",priority:1,formulae:["0"],style:{font:{bold:true,color:{argb:"FF"+XC.neg}},fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}}}},{type:"cellIs",operator:"lessThan",priority:2,formulae:[`$F$${r}`],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.lowF}}}}]});
    gar[e]=r;r++}
  const gaft=r;gws.getCell(r,4).value="Group after the plan (equals Group closing cash: transfers net to 0)";gws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(gws.getCell(r,WC+i),ES.map(e=>`${wc(i)}${gar[e]}`).join("+"));r++;
  gws.addConditionalFormatting({ref:`${wc(0)}${gcr}:${wc(N-1)}${gcr}`,rules:[{type:"cellIs",operator:"lessThan",priority:1,formulae:[`$${wc(0)}$${gmr}`],style:{font:{bold:true,color:{argb:"FF"+XC.neg}},fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}}}}]});

  /* ---- 6. consolidated lines, as in the dashboard's group Cashflow view ---- */
  const cws=sheet("Consol lines","1F3864","Consolidated lines","model line + items on that line + changes to entity lines; must equal the Group sheet");weekHead(cws,["","Section","Line","",""],["Total"]);cws.getColumn(3).width=16;cws.getColumn(4).width=50;
  const MRng=col=>`${q("Model lines")}$${col}$${R0}:$${col}$${R0+rows.length-1}`;
  r=6;const cop=r;cws.getCell(r,4).value="Opening cash (= Group sheet)";fx(cws.getCell(r,WC),`${q("Group")}${wc(0)}${gop}`,fc.bop[0]);for(let i=1;i<N;i++)fx(cws.getCell(r,WC+i),`${wc(i-1)}{CCR}`);r+=2;
  const secTot=[],CSEC={};
  for(const s of fc.sections){const ms=(doc.forecast.sections.find(x=>x.id===s.id)||{lines:[]});const hr=r;cws.getCell(r,3).value=s.id;cws.getCell(r,4).value=s.label;cws.getCell(r,4).font=BOLD;cws.getRow(r).fill=fill(XC.grey);r++;const d0=r;
    for(const l of s.lines){cws.getCell(r,3).value=s.id;cws.getCell(r,4).value="   "+l.label;cws.getRow(r).outlineLevel=1;const ml=ms.lines.find(x=>x.id===l.id);
      for(let i=0;i<N;i++){let f=ml?String(r3(ml.v[i])):"0";
        if(l.id==="eadj")f=`SUMIFS(${q("Lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${LRng("C")},"${s.id}")-SUMIFS(${q("Model lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${MRng("C")},"${s.id}")+SUMIFS(${IWk(i)},${IRng("G")},"${s.id}",${IRng("H")},"eadj")`;
        else f+=`+SUMIFS(${IWk(i)},${IRng("G")},"${s.id}",${IRng("H")},"${l.id}")`;
        fx(cws.getCell(r,WC+i),f,l.v[i])}r++}
    if(!s.lines.some(l=>l.id==="eadj")){const cid=s.id;cws.getCell(r,3).value=s.id;cws.getCell(r,4).value="   Changes to entity lines made in this workbook";cws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}};cws.getRow(r).outlineLevel=1;for(let i=0;i<N;i++)fx(cws.getCell(r,WC+i),`SUMIFS(${q("Lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${LRng("C")},"${cid}")-SUMIFS(${q("Model lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${MRng("C")},"${cid}")`,0);r++}
    for(let i=0;i<N;i++){fx(cws.getCell(hr,WC+i),`SUM(${wc(i)}${d0}:${wc(i)}${r-1})`,s.total[i]);cws.getCell(hr,WC+i).font=BOLD}secTot.push(hr);CSEC[s.id]=hr;r++}
  {const oc=[...new Set(rows.map(x=>x.cat))].filter(c=>!fc.sections.some(s=>s.id===c));
    if(oc.length){cws.getCell(r,4).value="Changes to entity lines made in this workbook, categories with no section ("+oc.join(", ")+")";cws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}};
      for(let i=0;i<N;i++)fx(cws.getCell(r,WC+i),oc.map(cid=>`SUMIFS(${q("Lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${LRng("C")},"${cid}")-SUMIFS(${q("Model lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1},${MRng("C")},"${cid}")`).join("+"),0);secTot.push(r);r+=2}}
  /* the model's own group cash (EoP) does not always equal its consolidated lines; the gap is shown, not hidden */
  const MF=doc.forecast,gap=W.map((w,i)=>r3((MF.eop[i]-MF.bop[i])-MF.net[i]));let gr=0;
  let gin=0;{gin=r;cws.getCell(r,4).value="Input: the model's consolidated net flow (her sheet, group lines)";cws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}};for(let i=0;i<N;i++)num(cws.getCell(r,WC+i),r3(MF.net[i]),true);r++;
    gr=r;cws.getCell(r,4).value="Known gap in the weekly model: entity cash less its consolidated lines (not an input; see Checks)";cws.getCell(r,4).font={italic:true,bold:true,color:{argb:"FF"+XC.neg}};
    for(let i=0;i<N;i++){fx(cws.getCell(r,WC+i),`ROUND(SUM(${q("Model lines")}${wc(i)}$${R0}:${wc(i)}$${R0+rows.length-1})-${wc(i)}${gin},3)`,gap[i]);cws.getCell(r,WC+i).font={italic:true,color:{argb:"FF"+XC.neg}}}
    fx(cws.getCell(r,WL+1),`SUM(${wc(0)}${r}:${wc(N-1)}${r})`);cws.getCell(r,WL+1).font={bold:true,color:{argb:"FF"+XC.neg}};r++}
  const cnr=r;cws.getCell(r,4).value="Net flow";cws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(cws.getCell(r,WC+i),secTot.map(x=>`${wc(i)}${x}`).join("+")+(gr?`+${wc(i)}${gr}`:""),fc.net[i]+(gap[i]||0));r++;
  const ccr=r;cws.getCell(r,4).value="Closing cash";cws.getCell(r,4).font={bold:true,size:11};for(let i=0;i<N;i++){fx(cws.getCell(r,WC+i),`${wc(i)}${cop}+${wc(i)}${cnr}`,fc.eop[i]);cws.getCell(r,WC+i).fill=fill(XC.grand)}r++;
  for(let i=1;i<N;i++)cws.getCell(cop,WC+i).value={formula:`${wc(i-1)}${ccr}`,result:r3(fc.bop[i])};
  cws.getCell(r,4).value="Check: this sheet less the Group sheet (should be 0)";const cck=r;for(let i=0;i<N;i++)fx(cws.getCell(r,WC+i),`ROUND(${wc(i)}${ccr}-${q("Group")}${wc(i)}${gcr},2)`,0);
  /* entity sheets: opening links filled now that rows are known */
  for(const e of ES){const ws=wb.getWorksheet(e);for(let i=1;i<N;i++){}}
  wb.worksheets.forEach(ws=>ws.eachRow(row=>row.eachCell(c=>{const v=c.value;if(v&&typeof v==="object"&&typeof v.formula==="string"&&v.formula.includes("{CLOSE}"))c.value={formula:v.formula.replace("{CLOSE}",String(ENTR[ws.name]?ENTR[ws.name].cr:0))};if(v&&typeof v==="object"&&typeof v.formula==="string"&&v.formula.includes("{CCR}"))c.value={formula:v.formula.replace("{CCR}",String(ccr)),result:v.result}})));

  /* ---- 7. summary + checks ---- */
  const sws=sheet("Summary","0E5E6F","Summary","everything here is a formula on the other sheets");weekHead(sws,["","","","",""]);sws.getColumn(4).width=44;
  r=6;const link=(lab,f,b)=>{sws.getCell(r,4).value=lab;if(b)sws.getCell(r,4).font=BOLD;for(let i=0;i<N;i++)fx(sws.getCell(r,WC+i),f(i));r++;return r-1};
  sws.getCell(4,WC).font={bold:true,color:{argb:"FFFFFF00"}};
  sws.getCell(3,4).value={formula:`"Horizon: week of "&TEXT(${wc(0)}4,"d mmm yy")&" to week of "&TEXT(${wc(N-1)}4,"d mmm yy")&" (${N} weeks). The date in ${wc(0)}4 (yellow) is the only date input: every sheet follows it."`};sws.getCell(3,4).font={size:9,italic:true,color:{argb:"FF"+XC.muted}};
  const sg=link("Group closing cash",i=>`${q("Group")}${wc(i)}${gcr}`,1);
  const sh=r;sws.getCell(r,4).value={formula:`"Headroom over the group minimum ("&TEXT(${q("Group")}$${wc(0)}$${gmr},"#,##0")&")"`};for(let i=0;i<N;i++)fx(sws.getCell(r,WC+i),`${q("Group")}${wc(i)}${gcr+2}`);r++;
  link("Group closing cash excl. Tutti Bambini",i=>`${q("Group")}${wc(i)}${gcr+3}`);r++;
  sws.getCell(r,4).value="Closing cash by entity after the transfers plan";sws.getCell(r,4).font=BOLD;r++;const sar={};
  sws.getCell(r-1,6).value="Minimum";sws.getCell(r-1,6).font={bold:true,size:9};
  for(const e of ES){sar[e]=link("   "+ENT[e],i=>`${q("Group")}${wc(i)}${gar[e]}`);const m6=sws.getCell(sar[e],6);m6.value={formula:`${q("Group")}$F$${gar[e]}`};m6.numFmt=NF;m6.font={size:9,color:{argb:"FF"+XC.muted}};
    sws.addConditionalFormatting({ref:`${wc(0)}${sar[e]}:${wc(N-1)}${sar[e]}`,rules:[{type:"cellIs",operator:"lessThan",priority:1,formulae:["0"],style:{font:{bold:true,color:{argb:"FF"+XC.neg}},fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}}}},{type:"cellIs",operator:"lessThan",priority:2,formulae:[`$F$${sar[e]}`],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.lowF}}}}]})}
  r++;sws.getCell(r,4).value="Before the plan (closing cash as forecast)";sws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}};r++;
  for(const e of ES){const rr=link("   "+ENT[e],i=>`${q(e)}${wc(i)}${ENTR[e].cr}`);sws.getRow(rr).font={color:{argb:"FF"+XC.muted}};sws.getRow(rr).outlineLevel=1}r++;
  sws.addConditionalFormatting({ref:`${wc(0)}${sg}:${wc(N-1)}${sh}`,rules:[{type:"cellIs",operator:"lessThan",priority:1,formulae:["0"],style:{font:{bold:true,color:{argb:"FF"+XC.neg}},fill:{type:"pattern",pattern:"solid",bgColor:{argb:"FF"+XC.negF}}}}]});
  /* change vs last week's forecast */
  const PF=prevForecast(doc);let lwr=0;
  if(PF&&PF.fc&&PF.fc.eop){const lws=sheet("Last week","6B7280","Last week's forecast (inputs)",PF.label);weekHead(lws,["","","","",""]);lws.getColumn(4).width=50;let k=6;const pv=a=>W.map((w,i)=>a&&a[i]!=null&&isFinite(a[i])?r3(a[i]):null);
    const lw={};const put=(lab,a,key)=>{lws.getCell(k,4).value=lab;pv(a).forEach((v,i)=>num(lws.getCell(k,WC+i),v,true));lw[key]=k;k++};
    put("Opening cash",PF.fc.bop,"bop");put("Group closing cash",PF.fc.eop,"eop");k++;
    if(PF.fc.entities)for(const e of ES)if(PF.fc.entities[e])put(ENT[e]+" closing cash",PF.fc.entities[e].eop,"e"+e);k++;
    for(const s of PF.fc.sections||[]){lws.getCell(k,3).value=s.id;put(s.label,s.total,"s"+s.id)}
    lwr=1;r++;sws.getCell(r,4).value="Change vs last week's forecast (Last week sheet)";sws.getCell(r,4).font=BOLD;r++;
    link("Group closing cash: last week's forecast",i=>`IF(${q("Last week")}${wc(i)}${lw.eop}="","",${q("Last week")}${wc(i)}${lw.eop})`);
    const dv=link("Change in group closing cash",i=>`IF(${q("Last week")}${wc(i)}${lw.eop}="","",${wc(i)}${sg}-${q("Last week")}${wc(i)}${lw.eop})`,1);
    sws.getCell(r,4).value="   of which (cumulative):";sws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}};r++;
    link("   Opening cash",i=>`IF(${q("Last week")}${wc(0)}${lw.bop}="","",${q("Group")}${wc(0)}${gop}-${q("Last week")}${wc(0)}${lw.bop})`);
    const bl=[];for(const s of fc.sections){const cr=CSEC[s.id];if(!cr)continue;const pr=lw["s"+s.id];
      bl.push(link("   "+s.label,i=>`IF(${q("Last week")}${wc(i)}${lw.eop}="","",SUM(${q("Consol lines")}$${wc(0)}${cr}:${wc(i)}${cr})`+(pr?`-SUM(${q("Last week")}$${wc(0)}${pr}:${wc(i)}${pr})`:"")+")"))}
    link("   Model gap (this week's less last week's) and other",i=>`IF(${q("Last week")}${wc(i)}${lw.eop}="","",${wc(i)}${dv}-${wc(i)}${dv+2}-`+(bl.length?bl.map(b=>`N(${wc(i)}${b})`).join("-"):"0")+")");
    for(const e of ES)if(lw["e"+e])link("Change in "+ENT[e]+" closing cash",i=>`IF(${q("Last week")}${wc(i)}${lw["e"+e]}="","",${q(e)}${wc(i)}${ENTR[e].cr}-${q("Last week")}${wc(i)}${lw["e"+e]})`)}
  r++;
  const kv=(lab,f)=>{sws.getCell(r,4).value=lab;sws.getCell(r,4).font=BOLD;sws.getCell(r,WC).value={formula:f};sws.getCell(r,WC).numFmt=NF;r++};
  const n13=Math.min(13,N);
  kv("Low point, next 13 weeks",`MIN(${wc(0)}${sg}:${wc(n13-1)}${sg})`);
  sws.getCell(r,4).value="Week of the low point";sws.getCell(r,4).font=BOLD;sws.getCell(r,WC).value={formula:`INDEX(${wc(0)}$4:${wc(n13-1)}$4,MATCH(MIN(${wc(0)}${sg}:${wc(n13-1)}${sg}),${wc(0)}${sg}:${wc(n13-1)}${sg},0))`};sws.getCell(r,WC).numFmt="d mmm yy";r++;
  kv("Weeks below the group minimum (13 weeks)",`COUNTIF(${wc(0)}${sg+1}:${wc(n13-1)}${sg+1},"<0")`);
  kv("Cash at week 13",`${wc(n13-1)}${sg}`);r++;
  sws.getCell(r,4).value="By entity after the transfers plan, next 13 weeks";sws.getCell(r,4).font=BOLD;["Lowest","Week of lowest","Weeks below min"].forEach((x,j)=>{const c=sws.getCell(r,WC+j);c.value=x;c.font={bold:true,size:9}});r++;
  for(const e of ES){const rg=`${wc(0)}${sar[e]}:${wc(n13-1)}${sar[e]}`;sws.getCell(r,4).value="   "+ENT[e];
    sws.getCell(r,WC).value={formula:`MIN(${rg})`};sws.getCell(r,WC).numFmt=NF;
    sws.getCell(r,WC+1).value={formula:`INDEX(${wc(0)}$4:${wc(n13-1)}$4,MATCH(MIN(${rg}),${rg},0))`};sws.getCell(r,WC+1).numFmt="d mmm yy";
    sws.getCell(r,WC+2).value={formula:`COUNTIF(${rg},"<"&($F$${sar[e]}-0.5))`};r++}
  if(gr&&gap.some(x=>Math.abs(x)>=0.5)){r++;sws.getCell(r,4).value={formula:`"Note: the weekly model's consolidated lines differ from its entity cash by "&TEXT(${q("Consol lines")}${CL(WL+1)}${gr},"#,##0")&"k in total (Consol lines, red row). The figures here are the entity-based ones."`};sws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.neg}};r++}
  /* checks: the dashboard's own numbers, as values, against the formulas */
  const kws=sheet("Checks","B4312A","Checks against the dashboard as issued","dashboard values when this file was built (inputs) vs this workbook. Once you edit an input, CHECK is expected: it shows what moved");weekHead(kws,["","","","",""]);kws.getColumn(4).width=50;
  r=6;const ck=[];const chk=(lab,vals,ref)=>{kws.getCell(r,4).value=lab+" · dashboard";for(let i=0;i<N;i++)num(kws.getCell(r,WC+i),r3(vals[i]),true);r++;
    kws.getCell(r,4).value="   difference (workbook − dashboard)";for(let i=0;i<N;i++)fx(kws.getCell(r,WC+i),`ROUND(${ref(i)}-${wc(i)}${r-1},2)`,0);ck.push(r);r++};
  chk("Group closing cash",fc.eop,i=>`${q("Group")}${wc(i)}${gcr}`);
  for(const e of ES)chk(ENT[e]+" closing cash",fc.entities[e].eop,i=>`${q(e)}${wc(i)}${ENTR[e].cr}`);
  for(const e of ES)if(PT.after[e])chk(ENT[e]+" after the transfers plan",PT.after[e],i=>`${q("Group")}${wc(i)}${gar[e]}`);
  kws.getCell(r,4).value="Consol lines less Group";for(let i=0;i<N;i++)fx(kws.getCell(r,WC+i),`${q("Consol lines")}${wc(i)}${cck}`,0);ck.push(r);r++;
  kws.getCell(r,4).value="Group after the plan less Group closing cash";for(let i=0;i<N;i++)fx(kws.getCell(r,WC+i),`ROUND(${q("Group")}${wc(i)}${gaft}-${q("Group")}${wc(i)}${gcr},2)`,0);ck.push(r);r+=2;
  kws.getCell(r,4).value="Result";kws.getCell(r,4).font=BOLD;const okr=r;
  kws.getCell(r,WC).value={formula:`IF(${ck.map(x=>`COUNTIF(${wc(0)}${x}:${wc(N-1)}${x},">=0.05")+COUNTIF(${wc(0)}${x}:${wc(N-1)}${x},"<=-0.05")`).join("+")}+SUMPRODUCT(--ISERROR(${wc(0)}6:${wc(N-1)}${r-1}))=0,"OK","CHECK")`,result:"OK"};kws.getCell(r,WC).font={bold:true,size:12};
  kws.addConditionalFormatting({ref:`${wc(0)}6:${wc(N-1)}${r}`,rules:[{type:"cellIs",operator:"notBetween",priority:1,formulae:["-0.049","0.049"],style:{font:{color:{argb:"FF"+XC.neg}}}}]});
  if(gr&&gap.some(x=>Math.abs(x)>=0.5)){r+=2;kws.getCell(r,4).value="Known exception, not counted in Result: the weekly model's consolidated lines vs entity cash";kws.getCell(r,4).font={bold:true,color:{argb:"FF"+XC.neg}};for(let i=0;i<N;i++)fx(kws.getCell(r,WC+i),`${q("Consol lines")}${wc(i)}${gr}`,gap[i]);r++;
    kws.getCell(r,4).value={formula:`"Cumulative "&TEXT(${q("Consol lines")}${CL(WL+1)}${gr},"#,##0")&"k. It sits in the model's consolidated lines, not in entity cash; to be fixed in her sheet."`};kws.getCell(r,4).font={italic:true,color:{argb:"FF"+XC.muted}}}
  if(lost.length){r+=2;kws.getCell(r,4).value="Line changes not placed (their line is no longer in the model):";kws.getCell(r,4).font={bold:true,color:{argb:"FF"+XC.neg}};r++;for(const it of lost){kws.getCell(r,4).value=`${it.e} · ${it.eline.label} (${it.mode})`;r++}}

  /* ---- 8. read me ---- */
  const rm=wb.addWorksheet("Read me",{properties:{tabColor:{argb:"FF"+XC.teal}},views:[{showGridLines:false}]});rm.getColumn(1).width=2;rm.getColumn(2).width=120;
  const tx=[["Heroes weekly cashflow · full model",{bold:true,size:16,color:{argb:"FF"+XC.navy}}],[`${doc.label} · week of ${dty(doc.weekStart)} · built ${dty(new Date().toISOString().slice(0,10))} from the dashboard · USD'000`,{size:9,color:{argb:"FF"+XC.muted}}],[""],
    ["This workbook rebuilds the dashboard in formulas. Change any blue number and everything recalculates.",BOLD],[""],
    ["Inputs (blue numbers)",BOLD],["• Model lines: each entity line from the weekly model (her Google Sheet), in USD'000."],["• Assumptions: amount + frequency for a line (W, 2W, M, Q, Y, 1). Inside From..Until it replaces the model; 0 stops the line."],
    ["• Typed weeks (yellow): one value for one week; wins over everything."],["• Weekly values (blue fill): weekly values loaded for a line, e.g. collections phased by payment terms."],
    ["• Items: one-offs, taxes, adjustments, funding and intercompany transfers. Rows 'in model' take out the model's own one-offs/taxes that the items replace."],["• HSBC ID: balance to repay and FX. The repayment is a formula on the financed collections."],["• Opening cash: first week of each entity sheet. Minimums: entity and Group sheets."],[""],
    ["• Transfers: the new transfers proposed so each entity keeps its minimum (editable). Entities still short after them are listed as a gap; no funding is ever added for you."],["• Last week: last week's forecast, for the change vs last week on Summary."],[""],
    ["Sign convention: + cash in, (−) cash out, in every sheet. Items rows marked 'in model' carry the opposite sign of the model's own one-off/tax, because they take it out.",BOLD],[""],
    ["How it adds up",BOLD],["Lines = typed week, else assumption (in its range), else weekly values, else model."],["Entity sheet = its lines by category + its items; closing = opening + net flow. Group = sum of entities. Consol lines = the same by model line, and must equal Group."],
    ["Group after the transfers plan = each entity's closing cash + transfers in − transfers out (Transfers sheet), up to that week."],[""],
    ["Rolling to next week",BOLD],["A new file is built every Monday from the dashboard after the weekly roll-forward, so changes made in the dashboard carry over. To roll this file by hand instead: (1) change Summary!G4 to the new week; (2) paste the new Model lines (and last week's forecast on Last week); (3) update the opening cash in each entity sheet (first week); (4) move or drop Typed weeks, Weekly values, Items and Transfers that are past. Edits you make only in this file are not read back by the dashboard."],[""],
    ["Checks: every closing cash compared with the dashboard as issued. Result cell:",BOLD],[""]];
  tx.forEach(([t,f],k)=>{const c=rm.getCell(2+k,2);c.value=t;if(f)c.font=f;c.alignment={wrapText:true}});
  const rr=2+tx.length-1;rm.getCell(rr,2).value={formula:`"Checks: "&${q("Checks")}${wc(0)}${okr}`,result:"Checks: OK"};rm.getCell(rr,2).font={bold:true,size:12,color:{argb:"FF"+XC.pos}};
  /* order: read me, summary, group, entities, consol, lines and inputs */
  const order=["Read me","Summary","Group",...ES,"Transfers","Consol lines","Lines","Model lines","Assumptions","Typed weeks","Weekly values","Items","HSBC ID","Last week","Checks"];
  wb.worksheets.forEach(ws=>{ws.orderNo=order.indexOf(ws.name)<0?99:order.indexOf(ws.name)});
  return {buf:await wb.xlsx.writeBuffer(),name:`Heroes_Cashflow_${doc.label}_model.xlsx`};
}
window.__cfModelX=modelXLSX;

window.__cfBoardX=boardXLSX;
$("modelx").addEventListener("click",async()=>{
  if(!St.weeks.length)return;const b=$("modelx");b.disabled=true;const old=b.innerHTML;b.innerHTML="Preparing…";
  try{let dl=St.downloads;if(!dl){try{dl=await window.claude.use("downloads")}catch(_){dl=null}St.downloads=dl}
    if(!dl){toast("Download is not available in this view. Open it on claude.ai.");return}
    let f;try{f=await modelXLSX()}catch(e){toast(e&&e.message==="load"?"Could not load the Excel builder. Check your connection and try again.":e&&/entity detail/.test(e.message||"")?e.message:"Could not build the model. Tell Claude.");return}
    try{await dl.save({filename:f.name,data:f.buf});toast("Model downloaded.")}catch(e){if(e&&e.code==="declined")return;toast(e&&e.code==="rate_limited"?"Wait a moment and try again":"Could not download")}}
  finally{b.disabled=false;b.innerHTML=old}});
$("boardx").addEventListener("click",async()=>{
  if(!St.weeks.length)return;const b=$("boardx");b.disabled=true;const old=b.innerHTML;b.innerHTML="Preparing…";
  try{let dl=St.downloads;if(!dl){try{dl=await window.claude.use("downloads")}catch(_){dl=null}St.downloads=dl}
    if(!dl){toast("Download is not available in this view. Open it on claude.ai.");return}
    let f;try{f=await boardXLSX()}catch(e){toast(e&&e.message==="load"?"Could not load the Excel builder. Check your connection and try again.":"Could not build the Excel. Tell Claude.");return}
    try{await dl.save({filename:f.name,data:f.buf});toast("Excel downloaded.")}catch(e){if(e&&e.code==="declined")return;toast(e&&e.code==="rate_limited"?"Wait a moment and try again":"Could not download")}}
  finally{b.disabled=false;b.innerHTML=old}
});

/* ---------- events ---------- */
document.addEventListener("click",e=>{const b=e.target.closest("[data-stkcase]");if(!b)return;const t=document.querySelector('#scn [data-s="'+b.dataset.stkcase+'"]');if(t)keepScroll(()=>t.click())});
function keepScroll(fn){const y=window.scrollY;fn();window.scrollTo({top:y,behavior:"instant"})}
document.addEventListener("change",e=>{const t=e.target;if(!t||t.id!=="shpw")return;const it=shpItem();const v=t.value;if(!it){status("err","Shopify loan item not found");return}if(ro()){status("err","Read-only: the Shopify loan date cannot be saved");return}if(!v)return;try{localStorage.setItem("cf-shprcv",v)}catch(_){}if(St.__s)St.__s.key=null;const nu=shpApply(JSON.parse(JSON.stringify(it)),v);nu.note=(nu.note||"").replace(/ \| \d{4}-\d\d-\d\d: received week changed on the page to [\d-]+\./g,"")+" | "+new Date().toISOString().slice(0,10)+": received week changed on the page to "+v+".";if(St.__s&&St.__s.rI)St.__s.rI=St.__s.rI.map(x=>x.id===nu.id?nu:x);St.items=St.items.map(x=>x.id===nu.id?nu:x);render();Promise.resolve().then(()=>saveItem(nu)).then(()=>status("ok","Shopify loan: received w/c "+dty(v)+" · saved"),err=>{console.error(err);status("err","Could not save the Shopify loan date: "+String(err&&err.message||err))})});
$("lev").addEventListener("click",e=>{const b=e.target.closest("[data-lv]");if(!b)return;const k=b.dataset.lv;St.lev=Object.assign({},St.lev,{[k]:St.lev[k]!==true});St.levBy[caseKey()]=Object.assign({},St.lev);try{localStorage.setItem("cf-lev3",JSON.stringify(St.levBy))}catch(_){}b.classList.toggle("on",St.lev[k]===true);keepScroll(render)});
function caseKey(){return St.scen==="nosale"?(St.harv?"bleed":"down"):(St.up?"up":"base")}
function levLoad(){St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},(St.levBy||{})[caseKey()]||{});document.querySelectorAll("#lev button").forEach(x=>{x.classList.toggle("on",St.lev[x.dataset.lv]===true);if(x.dataset.lv==="nexxus")x.hidden=St.scen==="nosale"})}
levLoad();
$("scn").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;St.scen=(b.dataset.s==="sale"||b.dataset.s==="upside")?"sale":"nosale";St.harv=b.dataset.s==="bleed";St.bleed=b.dataset.s==="bleed";St.up=b.dataset.s==="upside";try{localStorage.setItem("cf-scen",b.dataset.s)}catch(_){}document.querySelectorAll("#scn button").forEach(x=>x.classList.toggle("on",x===b));levLoad();keepScroll(render)});

document.querySelectorAll("#scn button").forEach(x=>x.classList.toggle("on",x.dataset.s===(St.scen==="nosale"?(St.harv?"bleed":"harvest"):(St.scen==="sale"&&St.up?"upside":St.scen))));
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.id)return;if(t.id==="wc-f"||t.id==="wc-t"){const W=(St.weeks.find(w=>w.id===St.cur)||{}).weeks||[];const v=t.value;if(t.id==="wc-f")St.wcF=v===W[0]?"":v;else St.wcT=v===W[W.length-1]?"":v;if(St.wcF&&St.wcT&&St.wcF>St.wcT){if(t.id==="wc-f")St.wcT="";else St.wcF=""}keepScroll(render)}});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-wcg],[data-wcq]");if(!b)return;if(b.dataset.wcg)St.wcG=b.dataset.wcg;else{const [f,t]=b.dataset.wcq.split("|");St.wcF=f;St.wcT=t}keepScroll(render)});
$("hz").addEventListener("click",e=>{const b=e.target.closest("[data-h]");if(!b)return;St.horizon=b.dataset.h==="Y27"?"Y27":13;document.querySelectorAll("#hz button").forEach(x=>x.classList.toggle("on",x===b));keepScroll(render)});
$("scope").addEventListener("click",e=>{const b=e.target.closest("[data-scope]");if(!b)return;St.scope=b.dataset.scope;St.wfe=null;keepScroll(render)});
$("stabs").addEventListener("click",e=>{const b=e.target.closest("[data-sec]");if(!b)return;St.sec=b.dataset.sec;render();window.scrollTo({top:0,behavior:"instant"})});
$("wtabs").addEventListener("click",e=>{const b=e.target.closest("[data-w]");if(!b)return;St.cur=b.dataset.w;try{history.replaceState(null,"","#"+b.dataset.w)}catch(_){}render();window.scrollTo({top:0,behavior:"instant"})});
$("app").addEventListener("click",e=>{
  const doc=St.weeks.find(w=>w.id===St.cur);
  const t=e.target.closest("[data-open]");if(t){const k=t.dataset.open;St.open[k]=!St.open[k];keepScroll(render);const nt=[...document.querySelectorAll("[data-open]")].find(x=>x.dataset.open===k);if(nt&&nt.focus)nt.focus({preventScroll:true});return}
  const sp=e.target.closest("[data-scope]");if(sp){St.scope=sp.dataset.scope;St.wfe=null;render();window.scrollTo({top:0,behavior:"instant"});return}
  const xc=e.target.closest("[data-xfc]");if(xc){const F=St.xf[xc.dataset.xfc],c=xc.dataset.c;F.c=F.c.includes(c)?F.c.filter(x=>x!==c):F.c.concat([c]);keepScroll(render);return}
  const xt=e.target.closest("[data-xft]");if(xt){const [k,v]=xt.dataset.xft.split(":");St.xf[k].t=v;keepScroll(render);return}
  const xs=e.target.closest("[data-xfs]");if(xs){const [k,v]=xs.dataset.xfs.split(":");St.xf[k].sort=v;keepScroll(render);return}
  const gc=e.target.closest("[data-gocat]");if(gc){const [k,c]=gc.dataset.gocat.split("|");const F=St.xf[k];F.sort="amt";if(c[0]==="@"){St.scope=c.slice(1);St.wfe=null}else F.c=[c];render();const el=document.getElementById((k==="tax"?"taxes":"oneoffs")+"-items");if(el){const nav=document.querySelector("nav.sub");window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-(nav?nav.getBoundingClientRect().bottom:0)-8),behavior:"smooth"})}return}
  const xx=e.target.closest("[data-xfx]");if(xx){St.xf[xx.dataset.xfx]={c:[],q:"",t:"all"};keepScroll(render);return}
  const trGo=()=>{render();const fm=document.querySelector(".trform");if(fm)fm.scrollIntoView({block:"center"})};
  const tre=e.target.closest("[data-tred]");if(tre&&editable(doc)){const [id,iso]=tre.dataset.tred.split("|");St.trEdit=id;St.trEditW=iso||null;St.trPre=null;trGo();return}
  if(e.target.closest("[data-trcancel]")){St.trEdit=null;St.trEditW=null;St.trPre=null;render();return}
  const trSwSave=t=>St.items.some(it=>it.kind==="ic"&&it.week===doc.id&&it.ovr===t.key)?Promise.resolve(null):saveItem(trSw(t)).then(()=>St.items.find(it=>it.ovr===t.key&&it.week===doc.id));
  const trSw=t=>({id:newId("ic"),week:doc.id,kind:"ic",from:t.to,to:t.from,e:t.to,ccy:t.ccy||"USD",lc:f3(t.lc),fx:+t.fx||fxOf(t.ccy||"USD"),pay:{[t.w]:f3(t.usd)},ovr:t.key,label:"Forecast sweep removed: "+TR_NM[t.from]+" → "+TR_NM[t.to]+", week of "+dty(t.w),note:"Reverses the month-end sweep in the forecast"});
  if(e.target.closest("[data-trundo]")&&editable(doc)&&St.trLast){const it=St.trLast.it;St.trLast=null;saveItem(it).then(()=>toast("Transfer restored"),()=>{});return}
  const tdl=e.target.closest("[data-trdel]");if(tdl&&editable(doc)){const [id,iso]=tdl.dataset.trdel.split("|");const o=St.items.find(i=>i.id===id);if(!o)return;const ks=Object.keys(o.pay||{});St.trLast={doc:doc.id,it:JSON.parse(JSON.stringify(o)),iso:ks.length>1?iso:null};
    if(ks.length>1&&iso){const tot=ks.reduce((a,k)=>a+(+o.pay[k]||0),0),pay=Object.assign({},o.pay),v=+pay[iso]||0;delete pay[iso];const it={...o,pay,lc:o.lc&&tot?f3(o.lc*(tot-v)/tot):o.lc};saveItem(it).then(()=>toast("Removed for the week of "+dty(iso)+". Cash recalculated."),()=>{})}else delItem(id);return}
  const tsx=e.target.closest("[data-trswx]");if(tsx&&editable(doc)){const t=trDec(tsx.dataset.trswx);trSwSave(t).then(()=>toast("Forecast sweep removed. Restore puts it back."),()=>{});return}
  const tsw=e.target.closest("[data-trsw]");if(tsw&&editable(doc)){const t=trDec(tsw.dataset.trsw);St.trEdit=null;St.trPre={doc:doc.id,from:t.from,to:t.to,w:t.w,ccy:t.ccy,lc:t.lc,usd:t.usd,note:"",sw:t};trGo();return}
  const tbk=e.target.closest("[data-trbook]");if(tbk&&editable(doc)){const t=trDec(tbk.dataset.trbook);const fx=+t.fx||(t.ccy&&t.ccy!=="USD"&&+t.lc?t.usd/t.lc:fxOf(t.ccy||"USD"));if(St.items.some(i=>i.kind==="ic"&&i.week===doc.id&&i.src==="rec:"+t.w+":"+t.from+":"+t.to))return;
    saveItem({id:newId("ic"),week:doc.id,kind:"ic",from:t.from,to:t.to,e:t.from,ccy:t.ccy||"USD",lc:f3(t.ccy&&t.ccy!=="USD"?t.lc:t.usd),fx,pay:{[t.w]:f3(t.usd)},label:TR_NM[t.from]+" → "+TR_NM[t.to]+" transfer, "+(t.ccy||"USD")+" "+fk(t.ccy&&t.ccy!=="USD"?t.lc:t.usd)+"k",note:"Recommended transfer, booked",src:"rec:"+t.w+":"+t.from+":"+t.to}).then(()=>toast("Booked. You can edit or remove it on its line."),()=>{});return}
  const tpr=e.target.closest("[data-trpre]");if(tpr&&editable(doc)){const t=trDec(tpr.dataset.trpre);St.trEdit=null;St.trPre={doc:doc.id,from:t.from,to:t.to,w:t.w,ccy:t.ccy,lc:t.lc,usd:t.usd,note:""};trGo();return}
  const tds=e.target.closest("[data-trdis]");if(tds&&editable(doc)){saveNote(doc,tds.dataset.trdis,"1");keepScroll(render);toast("Recommendation dismissed. The planner looks for the cash elsewhere; Restore it under the action plan.");return}
  const tud=e.target.closest("[data-trundis]");if(tud&&editable(doc)){saveNote(doc,tud.dataset.trundis,"");keepScroll(render);toast("Recommendation restored");return}
  const tra=e.target.closest("[data-tradd]");if(tra&&editable(doc)){const g=id=>document.getElementById(id).value;const from=g("tr-from"),to=g("tr-to"),w=g("tr-w"),ccy=g("tr-ccy"),amt=+g("tr-amt"),note=g("tr-note").trim();
    if(from===to||!(amt>0)){status("err",from===to?"From and To must be different entities":"Enter an amount above zero");return}
    const o=St.trEdit?St.items.find(i=>i.id===St.trEdit&&i.week===doc.id):null,fx=o&&o.ccy===ccy&&+o.fx>0?+o.fx:fxOf(ccy),pre=!o&&St.trPre&&St.trPre.doc===doc.id?St.trPre:null,fxP=pre&&pre.ccy===ccy&&ccy!=="USD"&&+pre.lc?pre.usd/pre.lc:0;
    const fx2=fxP||fx,mk=base=>({...(base||{}),id:base?base.id:newId("ic"),week:doc.id,kind:"ic",from,to,e:from,ccy,lc:f3(amt),fx:fx2,pay:{[w]:f3(amt*fx2)},label:TR_NM[from]+" → "+TR_NM[to]+" transfer, "+ccy+" "+fk(amt)+"k",note});
    const ks=o?Object.keys(o.pay||{}):[],ew=o&&St.trEditW&&(o.pay||{})[St.trEditW]!==undefined?St.trEditW:ks[0];
    const keep={e:St.trEdit,w:St.trEditW,p:St.trPre};St.trEdit=null;St.trEditW=null;St.trPre=null;
    const fail=undo=>()=>{Promise.resolve(undo&&undo()).catch(()=>{}).then(()=>{St.trEdit=keep.e;St.trEditW=keep.w;St.trPre=keep.p;render();status("err","Could not save the transfer: nothing was changed, try again")})};
    if(o&&ks.length>1){const tot=ks.reduce((a,k)=>a+(+o.pay[k]||0),0),pay=Object.assign({},o.pay),v=+pay[ew]||0;delete pay[ew];const orig=JSON.parse(JSON.stringify(o));
      saveItem({...o,pay,lc:o.lc&&tot?f3(o.lc*(tot-v)/tot):o.lc}).then(()=>saveItem({...mk(null),note:note||o.note||""}).catch(e=>{fail(()=>saveItem(orig))();throw null}),e=>{if(e!==null)fail()()}).catch(()=>{});return}
    if(pre&&pre.sw){trSwSave(pre.sw).then(rv=>saveItem({...mk(null),note:note||"Replaces the forecast sweep"}).catch(()=>{fail(()=>rv&&delItem(rv.id))();throw null}),()=>fail()()).catch(()=>{});return}
    saveItem(mk(o)).catch(()=>{});return}
  const npa=e.target.closest("[data-nxpadd]");if(npa&&editable(doc)){const t=nxRead(doc);const lw=t.pays.length?t.pays[t.pays.length-1].w:doc.weeks[0];t.pays.push({amt:0,w:doc.weeks.includes(wkAdd(lw,1))?wkAdd(lw,1):lw});St.nxDraft={doc:doc.id,t};render();return}
  const npd=e.target.closest("[data-nxpdel]");if(npd&&editable(doc)){const t=nxRead(doc);t.pays.splice(+npd.dataset.nxpdel,1);St.nxDraft={doc:doc.id,t};render();return}
  if(e.target.closest("[data-nxundo]")){St.nxDraft=null;render();return}
  const nxa=e.target.closest("[data-nxapply]");if(nxa&&editable(doc)){const t=nxRead(doc),S=nxSchedule(t);
    const shOk=Object.values(t.shares||{}).reduce((a,x)=>a+(+x||0),0)>0.99,bad=t.pays.some(x=>+x.amt<0)||t.inst.amt<0;
    if(!(t.total>0)||bad||S.hb<-0.5||!(t.inst.n>=1)||t.inst.n>52||!(t.inst.every>=1)||!shOk){status("err",!shOk?"No proceeds items to split by entity":S.hb<-0.5?"The payments add up to more than the total consideration":"Check the deal terms: amounts ≥ 0, 1–52 instalments, every ≥ 1 week");return}
    (async()=>{const L=nxItems(doc,t);for(const it of L){const o=St.items.find(x=>x.id===it.id);await saveItem({...(o||{}),...it})}for(const id of L.extra)await delItem(id);St.nxDraft=null;render();status("ok","Deal terms applied · cashflow recalculated")})().catch(()=>{St.nxDraft={doc:doc.id,t};render();status("err","Some deal items could not be saved: press Apply again")});return}
  const ni=e.target.closest("[data-newitem]");if(ni&&editable(doc)){openItem(doc,ni.dataset.newitem,null,ni.dataset.cat);return}
  const ur=e.target.closest("[data-uplrm],[data-uplrs]");if(ur&&editable(doc)){const rm=!!ur.dataset.uplrm,id=ur.dataset.uplrm||ur.dataset.uplrs,it=St.items.find(x=>x.id===id);if(it){const old={removed:it.removed,inc:it.inc};const nu=Object.assign({},it,rm?{removed:true,inc:false}:{removed:false});saveItem(nu).then(()=>toast(rm?"Removed. Restore it from the list under the table.":"Restored as potential uplift (not in the cashflow).")).catch(()=>{const j=St.items.findIndex(x=>x.id===id);if(j>=0){St.items[j]=Object.assign({},St.items[j],old);render()}toast("Could not save")})}return}
  const ui=e.target.closest("[data-uplinc]");if(ui&&editable(doc)){const it=St.items.find(x=>x.id===ui.dataset.uplinc);if(it){const nu=Object.assign({},it,{inc:!it.inc});const old=it.inc;saveItem(nu).then(()=>toast(nu.inc?"Included in the cashflow (Funding). Every tab and the board Excel recalculated.":"Taken out of the cashflow. It stays as potential uplift.")).catch(()=>{const j=St.items.findIndex(x=>x.id===it.id);if(j>=0){St.items[j]=Object.assign({},St.items[j],{inc:old});render()}toast("Could not save")})}return}
  const tmd=e.target.closest("[data-timdel]");if(tmd&&editable(doc)){delItem(tmd.dataset.timdel);return}
  if(e.target.closest("[data-timadd]")&&editable(doc)){const g=id=>document.getElementById(id);const a=parseNum(g("tim-a").value),l=g("tim-l").value.trim();if(!l){toast("Add a description");return}if(isNaN(a)||!a){toast("Type the amount (− for a payment)");return}
    const it={id:newId("tim"),week:doc.id,kind:"tim",label:l,e:g("tim-e").value,sec:g("tim-s").value,type:g("tim-t").value,amt:Math.round(a*1000)/1000,fcw:g("tim-f").value,w:"",note:"Added by you"};it.pay=timPay(it);saveItem(it).catch(()=>{});return}
  const ti=e.target.closest("[data-item]");if(ti&&editable(doc)){const it=St.items.find(x=>x.id===ti.dataset.item);if(it)openItem(doc,it.kind,it);return}
  const gq=e.target.closest("[data-go]");if(gq){const [sec,ii,ent]=gq.dataset.go.split("|");goTo(sec,+ii,ent);return}
  const eln=e.target.closest("[data-eln]");if(eln&&editable(doc)){openElRule(doc,eln.dataset.eln);return}
  const elm=e.target.closest("[data-elm]");if(elm&&editable(doc)){const p=elm.dataset.elm.split("|");openElMan(doc,p.slice(0,3).join("|"),+p[3],elm.dataset.cur);return}
  const aj=e.target.closest("[data-adj]");if(aj&&editable(doc)){openAdj(doc,aj.dataset.adj,+aj.dataset.i,aj.dataset.e,aj.dataset.cur,aj.dataset.lab);return}
  const dl=e.target.closest("[data-del]");if(dl&&editable(doc)){delItem(dl.dataset.del);return}
  const ud=e.target.closest("[data-undel]");if(ud&&editable(doc)&&St.adjLast){const it=St.adjLast;St.adjLast=null;saveItem(it).then(()=>toast("Restored: "+(it.label||"change"))).catch(()=>{St.adjLast=it;toast("Could not restore")});return}
  const mi=e.target.closest("[data-mid]");if(mi){St.mid=mi.dataset.mid;keepScroll(render);return}
  const rm=e.target.closest("[data-rcm]");if(rm){St.rcm=rm.dataset.rcm;keepScroll(render);return}
  if(e.target.closest("[data-wfall]")){St.wfr=undefined;keepScroll(render);const el=document.querySelector("[data-wft]");if(el)el.focus();return}
  const ra=e.target.closest("[data-rcall]");if(ra){(St.rcr=St.rcr||{})[ra.dataset.rcall]=undefined;keepScroll(render);return}
  const aa=e.target.closest("[data-adadd]");if(aa&&editable(doc)){adAdd(doc,aa.dataset.adadd);return}
  const ax=e.target.closest("[data-adx]");if(ax&&editable(doc)){saveNote(doc,"adjx:"+ax.dataset.adx,"1");keepScroll(render);toast("Recommendation dismissed");return}
  const au=e.target.closest("[data-adundo]");if(au&&editable(doc)){const id=au.dataset.adundo,it=St.items.find(x=>x.src==="bank:"+id&&x.week===doc.id);if(it){delItem(it.id);toast("Adjustment removed. Cashflow recalculated.")}else{saveNote(doc,"adjx:"+id,"");keepScroll(render);toast("Recommendation reopened")}return}
  const ms=e.target.closest("[data-msub]");if(ms){St.msub=ms.dataset.msub;keepScroll(render);return}
  const mc=e.target.closest("[data-mcol]");if(mc){St.mcol=+mc.dataset.mcol;keepScroll(render);return}
});
$("app").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("input.cm")){e.preventDefault();e.target.blur();return}if((e.key==="Enter"||e.key===" ")&&e.target.matches("tr[data-item],.exi[data-item],.exi[data-go],tr[data-go],.wf [data-item],.wf .r[data-open],[data-gocat],.mvr.go,td.go,td.ed[tabindex]")){e.preventDefault();e.target.click()}});
let xfT=null;$("app").addEventListener("input",e=>{const qi=e.target.closest("[data-xfq]");if(!qi)return;const k=qi.dataset.xfq;St.xf[k].q=qi.value;clearTimeout(xfT);
  xfT=setTimeout(()=>{const had=document.activeElement===qi,pos=qi.selectionStart;keepScroll(render);if(!had)return;const ni=$("xf-q-"+k);if(ni){ni.focus();try{ni.setSelectionRange(pos,pos)}catch(_){}}},250)});
$("app").addEventListener("change",e=>{
  const wfe=e.target.closest("[data-wfe]");if(wfe){St.wfe=wfe.value;keepScroll(render);const el=document.querySelector("[data-wfe]");if(el)el.focus();return}
  const wf=e.target.closest("[data-wff],[data-wft]");if(wf){const cur=St.wfr||[0,999];const v=+wf.value;let a=wf.matches("[data-wff]")?v:+cur[0],b=wf.matches("[data-wft]")?v:+cur[1];if(a>b){if(wf.matches("[data-wff]"))b=a;else a=b}St.wfr=a===0&&b>=wf.options.length-1+(wf.matches("[data-wff]")?0:0)?undefined:[a,b];const sel=wf.matches("[data-wff]")?"[data-wff]":"[data-wft]";keepScroll(render);const el=document.querySelector(sel);if(el)el.focus();return}
  const xw=e.target.closest("[data-xfwf],[data-xfwt]");if(xw){const isF=!!xw.dataset.xfwf,k=xw.dataset.xfwf||xw.dataset.xfwt,F=St.xf[k],o1=document.querySelector(`[data-xfwf="${k}"]`),o2=document.querySelector(`[data-xfwt="${k}"]`),cur=[o1?+o1.value:0,o2?+o2.value:xw.options.length-1],v=+xw.value;let a=isF?v:+cur[0],b=isF?+cur[1]:v;if(a>b){if(isF)b=a;else a=b}F.w=a===0&&b>=xw.options.length-1?undefined:[a,b];keepScroll(render);const el=document.querySelector(isF?`[data-xfwf="${k}"]`:`[data-xfwt="${k}"]`);if(el)el.focus();return}
  const rv=e.target.closest("[data-rcv]");if(rv){(St.rcv=St.rcv||{})[rv.dataset.rcv]=rv.value;St.rcr&&(St.rcr.fc=undefined);keepScroll(render);const el=document.querySelector("[data-rcv]");if(el)el.focus();return}
  const rf=e.target.closest("[data-rcf],[data-rct]");if(rf){const m=rf.dataset.rcf||rf.dataset.rct,r=(St.rcr=St.rcr||{});const cur=r[m]||[0,99];const v=+rf.value;
    let a=rf.dataset.rcf?v:+cur[0],b=rf.dataset.rct?v:+cur[1];if(a>b){if(rf.dataset.rcf)b=a;else a=b}r[m]=[a,b];const sel=rf.dataset.rcf?`[data-rcf="${m}"]`:`[data-rct="${m}"]`;keepScroll(render);const el=document.querySelector(sel);if(el)el.focus();return}
  const doc=St.weeks.find(w=>w.id===St.cur);
  if(e.target.matches("[data-idfk]")){const [id,k]=e.target.dataset.idfk.split("|");const o=St.items.find(x=>x.id===id);if(!o||!editable(doc))return;const t=String(e.target.value).trim();const v=t===""?NaN:parseNum(t);
    const it=JSON.parse(JSON.stringify(o));it.idf=it.idf||{};if(t===""){delete it.idf[k]}else{if(isNaN(v)||v<0){toast("Type a positive number");return}if(k==="adv"&&v>100){toast("Type the advance rate as a %, e.g. 80");return}it.idf[k]=k==="adv"?(v<=1?Math.round(v*1000)/1000:Math.round(v*10)/1000):Math.round(v*1000)/1000}saveItem(it).catch(()=>{});return}
  if(e.target.matches("[data-idfd],[data-idfl]")){const [id,w]=(e.target.dataset.idfd||e.target.dataset.idfl).split("|");const o=St.items.find(x=>x.id===id);if(!o||!editable(doc))return;
    const v=String(e.target.value).trim()===""?0:parseNum(e.target.value);if(isNaN(v)){toast("Type a number");return}if(v<0){toast("Type a positive amount");return}const it=JSON.parse(JSON.stringify(o));it.idf=it.idf||{};
    if(w){const d=it.idf.draws=it.idf.draws||{};if(v)d[w]=Math.round(v*1000)/1000;else delete d[w]}else{if(v)it.idf.lim=v;else delete it.idf.lim}
    saveItem(it).catch(()=>{});return}
  if(e.target.matches("[data-timw]")){const o=St.items.find(x=>x.id===e.target.dataset.timw);if(!o||!editable(doc))return;const it=JSON.parse(JSON.stringify(o));it.w=e.target.value;it.pay=timPay(it);saveItem(it).catch(()=>{});return}
  if(e.target.matches("[data-kids]")){St.kids=e.target.checked;keepScroll(render);return}
  if(e.target.matches("[data-src]")){saveNote(doc,"src:"+e.target.dataset.src,e.target.checked?"1":"");keepScroll(render);return}
  const st=e.target.closest("[data-set]");if(st){const v=parseNum(st.value);if(isNaN(v)||ro())return;St.settings[st.dataset.set]=v;q("set",async()=>{try{await St.db.doc("settings/main").set(Object.assign({},St.settings));status("ok","Saved")}catch(_){status("err","Could not save")}});keepScroll(render);return}
  const el=e.target.closest("[data-note]");if(!el||el.readOnly)return;saveNote(doc,el.dataset.note,el.value.trim())});
function editing(){const a=document.activeElement;return (a&&a.matches&&a.matches("[data-note],[data-set],[data-idfd],[data-idfl],[data-idfk],[data-timw],.timf"))}

/* ---------- connection ---------- */
function valid(d){return d&&typeof d.weekStart==="string"&&Array.isArray(d.weeks)&&d.forecast&&Array.isArray(d.forecast.sections)&&Array.isArray(d.forecast.eop)}
function validItem(d){return d&&typeof d.week==="string"&&["exc","tax","adj","ic","upl","fund","tim","memo"].includes(d.kind)&&d.pay&&typeof d.pay==="object"}
let rq=0;function rerender(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;if(St.weeks.length&&!editing())keepScroll(render)})}
/* ---------- one-off loader (WK51, 14 Dec 2026): writes the prepared week docs from load_w51.json once, weeks doc last ---------- */
async function loadPack(db,file){
  file=file||"load_w51.json";let ops=null;try{const r=await fetch(file,{cache:"no-store"});if(!r.ok)return;ops=await r.json()}catch(_){return}
  if(!Array.isArray(ops)||!ops.length)return;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));let n=0,bad=[];
  for(const o of ops){const [c,...rest]=o.path.split("/");const id=rest.join("/");let ok=false;
    for(let t=0;t<4&&!ok;t++){try{await db.collection(c).doc(id).set(o.data);ok=true}catch(e){await wait(800*(t+1))}}
    if(!ok)bad.push(o.path);n++;if(n%10===0||n===ops.length)status("busy","Loading WK51 "+n+"/"+ops.length+"…")}
  status(bad.length?"err":"ok",bad.length?("WK51 loaded with "+bad.length+" errors"):"WK51 loaded");
  if(bad.length)console.log("WK51 load errors",bad);
}
async function boot(){
  const cl=window.claude;
  const fail=t=>{status("err","No connection to the data");$("app").innerHTML=`<div class="empty"><b>The data cannot be read here</b><span>${esc(t)}</span></div>`};
  if(!cl||!cl.use)return fail("Open the cashflow from claude.ai to see the weeks.");
  let user=null;try{user=await cl.use("user")}catch(_){}
  if(user){try{if(await user.can("data.write")===false)St.canWrite=false}catch(_){}}
  let db=null;try{db=await cl.use("db")}catch(_){}
  if(!db)return fail("Sign in to claude.ai to see the cashflow.");
  St.db=db;
  const ld5=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr5&&St.items.find(y=>y.id==="adj-13w-ilt-nspo-w51")&&!St.items.find(y=>y.id==="adj-13w-missingpo-smo-w51")){St.__ldr5=1;loadPack(db,"load_w51e.json")}};
  const ld6=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr6&&St.items.find(y=>y.id==="adj-13w-missingpo-smo-w51")&&!St.items.find(y=>y.id==="adj-q2amz-onc-pos-w51")){St.__ldr6=1;loadPack(db,"load_w51f.json")}};
  const ld7=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr7&&St.items.find(y=>y.id==="adj-q2amz-onc-pos-w51")&&!St.items.find(y=>y.id==="adj-h2restock-bob-w51")){St.__ldr7=1;loadPack(db,"load_w51g.json")}};
  const ld8=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr8&&St.items.find(y=>y.id==="adj-h2restock-bob-w51")&&!St.items.find(y=>y.id==="adj-int-tut-hsbc-down-w51")){St.__ldr8=1;loadPack(db,"load_w51h.json")}};
  const ld9=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr9&&St.items.find(y=>y.id==="adj-int-tut-hsbc-down-w51")&&!St.items.find(y=>y.id==="adj-h2top20-bob-fxpc-w51")){St.__ldr9=1;loadPack(db,"load_w51i.json")}};
  const ld10=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr10&&St.items.find(y=>y.id==="adj-h2top20-bob-fxpc-w51")&&!St.items.find(y=>y.id==="adj-pc3cal-onc-cobros-w51")){St.__ldr10=1;loadPack(db,"load_w51j.json")}};
  const ld11=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr11&&St.items.find(y=>y.id==="adj-pc3cal-onc-cobros-w51")&&!St.items.find(y=>y.id==="adj-t20cov-onc-pos-w51")){St.__ldr11=1;loadPack(db,"load_w51k.json")}};
  const ld12=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr12&&St.items.find(y=>y.id==="adj-t20cov-onc-pos-w51")&&!(St.items.find(y=>y.id==="adj-t20cov-onc-fxpc-w51")||{}).note?.includes("each repaid 12 weeks later")){St.__ldr12=1;loadPack(db,"load_w51l.json")}};
  const ld24=()=>{const q=St.items.find(y=>y.id==="adj-herdn-onc-cobros-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr24&&q&&!/v3 file/.test(q.note||"")){St.__ldr24=1;loadPack(db,"load_w51x.json")}};
  const ld23=()=>{const q=St.items.find(y=>y.id==="adj-dn27-htl-amzteam5-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr23&&q&&(q.split||[]).some(x=>x.v&&Object.keys(x.v).length)){St.__ldr23=1;loadPack(db,"load_w51w.json")}};
  const ld22=()=>{const a=St.items.find(y=>y.id==="adj-13w-tut-ydup-w51");const q=St.items.find(y=>y.id==="adj-dn27-tut-poslag-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr22&&a&&!q){St.__ldr22=1;loadPack(db,"load_w51v.json")}};
  const ld21=()=>{const a=St.items.find(y=>y.id==="adj-tut-nspo-w51");const q=St.items.find(y=>y.id==="adj-13w-tut-ydup-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr21&&a&&!q){St.__ldr21=1;loadPack(db,"load_w51u.json")}};const ld20=()=>{const q=St.items.find(y=>y.id==="adj-dn27-htl-amzteam5-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr20&&q&&q.pay&&Object.keys(q.pay).length){St.__ldr20=1;loadPack(db,"load_w51t.json")}};
  const ld19=()=>{const q=St.items.find(y=>y.id==="fund-shopify-ilt-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr19&&q&&!q.shp){St.__ldr19=1;loadPack(db,"load_w51s.json")}};
  const ld18=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr18&&!St.items.find(y=>y.id==="adj-tut-fulbud-base-w51")&&St.items.find(y=>y.id==="adj-ilt-mondfrt-nodown-w51")){St.__ldr18=1;loadPack(db,"load_w51r.json")}};
  const ld17=()=>{const q=St.items.find(y=>y.id==="adj-herdn-onc-log-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr17&&q&&Array.isArray(q.split)&&q.split.some(z=>z.el==="AMZPR001 AMZ Prep")&&St.items.find(y=>y.id==="adj-ilt-mondfrt-nodown-w51")){St.__ldr17=1;loadPack(db,"load_w51q.json")}};const ld16=()=>{const q=St.items.find(y=>y.id==="adj-dn27-htl-amzteam5-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr16&&q&&q.pay&&(+q.pay["2027-01-18"]>-50)&&St.items.find(y=>y.id==="adj-ilt-mondfrt-nodown-w51")){St.__ldr16=1;loadPack(db,"load_w51p.json")}};const ld15=()=>{const q=St.items.find(y=>y.id==="adj-ilt-mondfrt-nodown-w51");if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr15&&q&&q.pay&&("2027-01-04" in q.pay)){St.__ldr15=1;loadPack(db,"load_w51o.json")}};const ld14=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr14&&St.items.find(y=>y.id==="adj-hsbc1m-tut-base-w51")&&!St.items.find(y=>y.id==="adj-ilt-mondfrt-nodown-w51")){St.__ldr14=1;loadPack(db,"load_w51n.json")}};const ld13=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr13&&St.items.find(y=>y.id==="adj-t20cov-onc-pos-w51")&&!St.items.find(y=>y.id==="adj-hsbc1m-tut-base-w51")){St.__ldr13=1;loadPack(db,"load_w51m.json")}};
  const ld4=()=>{if(St.__itOK&&St.__wkOK&&St.canWrite!==false&&!St.__ldr4&&St.weeks.find(w=>w.id==="2026-12-14")&&!St.items.find(y=>y.id==="adj-13w-ilt-nspo-w51")){St.__ldr4=1;loadPack(db,"load_w51d.json")}};
  const timer=setTimeout(()=>{if(!St.weeks.length)status("err","The data is taking a while")},10000);
  db.collection("weeks").onSnapshot(snap=>{
    const ws=[];for(const d of snap.docs){const x=d.data();if(valid(x))ws.push(Object.assign({id:d.id},x))}
    ws.sort((a,b)=>a.weekStart<b.weekStart?1:-1);St.weeks=ws;
    if(!snap.metadata.fromCache){clearTimeout(timer);status(St.canWrite===false?"":"ok",St.canWrite===false?"Read only":"Up to date")}
    if(!St.cur){const h=decodeURIComponent(location.hash.slice(1));if(ws.find(w=>w.id===h))St.cur=h}
    if(!editing())render();
    if(!snap.metadata.fromCache&&St.canWrite!==false&&!St.__ldr&&!ws.find(w=>w.id==="2026-12-14")){St.__ldr=1;loadPack(db)}
    if(!snap.metadata.fromCache){St.__wkOK=1;ld4();ld5();ld6();ld7();ld8();ld9();ld10();ld11();ld12();ld13();ld14();ld15();ld16();ld17();ld18();ld19();ld20();ld21();ld22();ld23();ld24()}
    {const w51=ws.find(w=>w.id==="2026-12-14");if(!snap.metadata.fromCache&&St.canWrite!==false&&!St.__ldr2&&w51&&w51.loadTag!=="w51c"){St.__ldr2=1;loadPack(db,"load_w51c.json")}}
  },()=>{clearTimeout(timer);status("err","Could not read the weeks")});
  db.collection("items").onSnapshot(snap=>{const a=[];for(const d of snap.docs){const x=d.data();if(validItem(x))a.push(Object.assign({},x,{id:d.id}))}St.items=a;rerender();if(!snap.metadata.fromCache){St.__itOK=1;ld4();ld5();ld6();ld7();ld8();ld9();ld10();ld11();ld12();ld13();ld14();ld15();ld16();ld17();ld18();ld19();ld20();ld21();ld22();ld23();ld24()}},()=>{});
  db.collection("entdetail").onSnapshot(snap=>{const m={};for(const d of snap.docs){const x=d.data();if(x&&x.entities)m[d.id]=x}St.entdetail=m;rerender()},()=>{});
  db.collection("src").onSnapshot(snap=>{const m={};for(const d of snap.docs){const x=d.data();if(x&&(x.sale||x.nosale))m[d.id]=x}St.srcDocs=m;rerender()},()=>{});
  db.collection("scen").onSnapshot(snap=>{const m={};for(const d of snap.docs){const x=d.data();if(x&&x.fc)m[d.id]=Object.assign({},x,{__v:Date.now()})}St.scenDocs=m;rerender()},()=>{});
  db.collection("recon").onSnapshot(snap=>{const m={};for(const d of snap.docs){const x=d.data();if(x&&x.entities)m[d.id]=x}St.recon=m;rerender()},()=>{});
  db.collection("months").onSnapshot(snap=>{const a=[];for(const d of snap.docs){const x=d.data();if(x&&x.label)a.push(Object.assign({},x,{id:d.id}))}a.sort((x,y)=>x.id<y.id?1:-1);St.months=a;rerender()},()=>{});
  db.collection("notes").onSnapshot(snap=>{const n={};for(const d of snap.docs)n[d.id]=d.data();St.notes=n;rerender()},()=>{});
  db.doc("settings/main").onSnapshot(s=>{if(s.exists){const x=s.data();if(typeof x.minCash==="number")St.settings.minCash=x.minCash;if(typeof x.entityMin==="number")St.settings.entityMin=x.entityMin;rerender()}},()=>{});
  cl.use("downloads").then(d=>{St.downloads=d}).catch(()=>{});
}
window.addEventListener("hashchange",()=>{const h=decodeURIComponent(location.hash.slice(1));if(St.weeks.find(w=>w.id===h)&&h!==St.cur){St.cur=h;render()}});
window.__cfTest=o=>{if(o.settings)Object.assign(St.settings,o.settings);St.scenDocs=o.scen||{};St.srcDocs=o.src||{};St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},o.lev||{});if(o.levBy)St.levBy=o.levBy;if(o.scenario){St.harv=o.scenario==="bleed";St.bleed=o.scenario==="bleed";St.up=o.scenario==="upside";St.scen=(o.scenario==="sale"||o.scenario==="upside")?"sale":"nosale"}if(o.grow)St.grow=o.grow==="flat"?"flat":"budget";St.__s=null;St.weeks=o.weeks.slice().sort((a,b)=>a.weekStart<b.weekStart?1:-1);St.items=o.items||[];St.entdetail=o.entdetail||{};St.recon=o.recon||{};St.months=o.months||[];St.notes=o.notes||{};St.canWrite=o.write?true:false;if(o.write)St.db={collection:()=>({doc:()=>({set:async()=>{},delete:async()=>{}})}),doc:()=>({set:async()=>{}})};render()};
window.__cfBoard=()=>boardHTML();
window.__cfSt=St;window.__cfBoardH=()=>summaryPDF();window.__cfBridge=m=>bridgeLive(m);window.__cfExt=id=>{const d=St.weeks.find(w=>w.id===id);return d?extendDoc(d,C(d)):null};window.__cfC=id=>{const d=St.weeks.find(w=>w.id===id);return d?C(d):null};window.__cfEb=id=>{const d=St.weeks.find(w=>w.id===id);return d?ebData(d,C(d)):null};window.__cfEbT=id=>{const d=St.weeks.find(w=>w.id===id);return d?ebTable(d,C(d)):null};window.__cfEbE=id=>{const d=St.weeks.find(w=>w.id===id);return d?ebEnt(d,C(d)):null};window.__cfNote=c=>{CASELIVE.clear();const r=caseNote(c,true);const h=caseNote();return {r,h}};window.__cfWhere=id=>{const d=St.weeks.find(w=>w.id===id);return d?wcData(d,C(d)):null};window.__cfCmp=(a,b)=>{const f=i=>St.weeks.find(w=>w.id===i);return fcCmp(f(a),f(b))};
boot();
})();
