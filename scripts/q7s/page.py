s=open('/home/user/pub140/index.html').read();o=s
def R(a,b,cnt=1):
  global s
  n=s.count(a); assert n==cnt,(a[:60],n); s=s.replace(a,b)
R('flexport:false,nexxus:false}','flexport:false,nexxus:false,hsbc:false}',6)
R('<button type="button" data-lv="flexport" title="Downside: Flexport facility withdrawn, no drawdowns from 4 Jan 2027">Lose Flexport</button>',
  '<button type="button" data-lv="flexport" title="Flexport freight facility lost: no drawdowns from 4 Jan 2027">Lose Flexport</button><button type="button" data-lv="hsbc" title="Tutti: HSBC trade line +1M GBP (loan bonds up to 2.5M GBP from 4 Jan 2027)">HSBC +1M GBP</button>')
R('title="Switch the Nexxus sale, refinancing, Shopify loan, GoGlobal and Flexport in or out of the forecast"','title="Switch the Nexxus sale, refinancing, Shopify loan, GoGlobal, Flexport and the HSBC +1M GBP line in or out of the forecast"')
R('${St.lev&&St.lev.flexport===true?"_LoseFlexport":""}_board.xlsx','${St.lev&&St.lev.flexport===true?"_LoseFlexport":""}${St.lev&&St.lev.hsbc===true?"_HSBC1M":""}_board.xlsx')
a=s.index('down:["No Nexxus sale: Onco, KG Physio, Boba keep trading;');b=s.index('"Q1 purchases at budget; from April Tutti',a)
s=s[:a]+'down:["No Nexxus sale: Onco, KG Physio, Boba keep trading. From 28 Dec 2026 their own Amazon brands (TRU and BUG in Onco, Buzz in KG Physio, Boba in Boba) follow Joanna\'s file \\"Amazon brands Top 20 SKUs weekly cash\\" (all their brands except Tutti; Q1 placed POs, Q2 all SKUs from stock, from H2 only the top 20 SKUs bought and sold): Amazon receipts incl. the opening AR, DTC and B2B receipts, PPC, DTC marketing, fulfilment, Live POs and New POs incl. freight &amp; duty.", "Cashflow stays by legal entity: Tutti on Amazon EU (Onco) and US (Boba), inbound Amazon logistics (prep centres, 3PLs), opex, VAT and interest stay from the model.", '+s[b:]
R('invoice discounting at 6.5% (assumed).", ','invoice discounting at 6.5% (assumed).", "Flexport: no stock financing from 4 Jan 2027; 1.5M facility on freight &amp; duty only for Onco, KG Physio, Boba and Snuggle Me (draws 100% of freight paid, repaid at 12 weeks with a 3% fee; old drawdowns still open count in the limit); lost entirely at the Nexxus completion.", ')
R('Off = no sale: Onco, KG Physio and Boba follow the Downside (keep trading, Amazon sales 90% of 2026 in Q2 and −25% from July, KG Physio stays in the group), and the deal fees, the sale retention bonus and the Amazon-team items are as in the Downside; all four keep Flexport (Lose Flexport button applies);',
  'Off = no sale: Onco, KG Physio and Boba follow the Downside (keep trading on Joanna\'s top 20 SKUs file, KG Physio stays in the group), and the deal fees, the sale retention bonus and the Amazon-team items are as in the Downside; all four keep the Flexport freight facility (Lose Flexport button applies);')
a=s.index('if(!nos&&L.nexxus!==true)lv.push(["flexport"');b=s.index('const li=a=>',a)
s=s[:a]+'lv.push(["flexport","Lose Flexport: no Flexport freight-facility drawdowns from 4 Jan 2027; what is drawn is repaid at 12 weeks and freight is paid direct (with the Nexxus sale the facility already goes at completion)."]);\nlv.push(["hsbc","HSBC +1M GBP: Tutti\'s import loan-bond limit rises from 1.5M to 2.5M GBP from 4 Jan 2027; PO balances the model pays in cash are paid with 10-week loan bonds while the extra bonds stay within 1M GBP; interest 6.5% (assumed). Bonds still open at 27 Dec 2027 are repaid after it."]);\n'+s[b:]
R('${lv.map(([k,t])=>`<li>${L[k]===true?"<b>ON</b> · ":"off · "}${t}</li>`).join("")}</ul></div>${todoBox}`}',
  '${lv.map(([k,t])=>`<li>${L[k]===true?"<b>ON</b> · ":"off · "}${t}${L[k]===true?levImpTxt(c,L,k):""}</li>`).join("")}</ul></div>${todoBox}`}\n'
  +'/* 15 Dec (Joanna "cuando le de a on a algún botón salga el impacto de cada botón"): impact of each button that is ON = group cash with the case\'s buttons as they are minus the same with that one button off, to end of 2027 */\n'
  +'const LEVIMP=new Map();\n'
  +'function levEop(c,L){const doc0=St.weeks.find(w=>w.id===St.cur);if(!doc0||!CASES[c]||!Object.keys(St.scenDocs||{}).length)return null;const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed,kl=St.lev,svH=St.horizon,svY=St.yy;let out=null;\n'
  +'  try{St.horizon="Y27";St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;St.lev=Object.assign({refi:false,shopify:false,goglobal:false,flexport:false,nexxus:false,hsbc:false},L);scenSync();if(St.scenDocs[doc0.id]){const X0=C(doc0);const ex=extendDoc(doc0,X0);out={w:ex.doc.weeks.slice(),e:ex.X.fc.eop.slice(0,ex.doc.weeks.length)}}}\n'
  +'  catch(err){console.error(err);out=null}finally{St.horizon=svH;St.yy=svY;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;St.lev=kl;scenSync()}return out}\n'
  +'function levImpact(c,L,k){const key=[St.cur,c,JSON.stringify(L),k,JSON.stringify((St.items||[]).map(i=>i.id+(i.updatedAt||"")+(i.__v||""))).length,(St.items||[]).length].join("|");if(LEVIMP.has(key))return LEVIMP.get(key);\n'
  +'  const on=levEop(c,L),off=levEop(c,Object.assign({},L,{[k]:false}));let r=null;\n'
  +'  if(on&&off&&on.e.length&&off.e.length){const n=Math.min(on.e.length,off.e.length);let li=0,lo=0;for(let i=0;i<n;i++){if(on.e[i]<on.e[li])li=i;if(off.e[i]<off.e[lo])lo=i}\n'
  +'    r={end:on.e[n-1]-off.e[n-1],endW:on.w[n-1],low:on.e[li]-off.e[lo],lowOn:on.e[li],lowW:on.w[li]}}\n'
  +'  if(LEVIMP.size>200)LEVIMP.clear();LEVIMP.set(key,r);return r}\n'
  +'function levImpTxt(c,L,k){const r=levImpact(c,L,k);if(!r)return "";const m=v=>(v>=0?"+":"−")+(Math.abs(v)/1000).toFixed(2)+"M";\n'
  +'  return ` <span style="display:inline-block;margin-left:4px;padding:1px 8px;border-radius:999px;background:#F4EBFF;color:#5925DC;font-weight:600">Impact on group cash: ${m(r.end)} at ${esc(dty(r.endW))} · lowest point ${m(r.low)} (now ${esc(fk(r.lowOn))}, ${esc(dty(r.lowW))})</span>`}')
R('const lv=I.lv.map(([k,t])=>`<span class="ovlv${I.L[k]===true?" on":""}">${I.L[k]===true?"ON":"off"} · ${esc(t.split(":")[0])}</span>`).join("");',
  'const lv=I.lv.map(([k,t])=>{let im="";if(I.L[k]===true){const r=levImpact(c,I.L,k);if(r)im=` ${r.end>=0?"+":"−"}${(Math.abs(r.end)/1000).toFixed(2)}M`}return `<span class="ovlv${I.L[k]===true?" on":""}"${im?` title="Impact of this button on group cash at the end of 2027"`:""}>${I.L[k]===true?"ON":"off"} · ${esc(t.split(":")[0])}${im}</span>`}).join("");')
open('/home/user/pub140/index.html','w').write(s);print(len(o),len(s))
