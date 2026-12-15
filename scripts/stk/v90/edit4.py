p='/mnt/project-files/toolkit/dashboard_v72.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
# 1 entity rows without sale on the tab
rep("""  {const ag=altGroupEop(doc.id,n);if(ag)b+=`<tr class="uex ub"><td class="lab" title="Group closing cash if there is no Nexxus sale (the No sale view), to compare"><span class="utg">No sale</span>Group without sale</td>${ag.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc">${Math.min(...ag)<gmin?esc(fk(gmin-Math.min(...ag))):"–"}</td></tr>`}""",
"""  {const ag=altGroupEop(doc.id,n);if(ag){const ko="sx:nos",op=St.open[ko];b+=`<tr class="uex ub"><td class="lab" title="Group closing cash if there is no Nexxus sale (the No sale view), to compare"><button type="button" class="tog" data-open="${ko}" aria-expanded="${!!op}" aria-label="Show each entity without sale">${op?"▾":"▸"}</button><span class="utg">No sale</span>Group without sale</td>${ag.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc">${Math.min(...ag)<gmin?esc(fk(gmin-Math.min(...ag))):"–"}</td></tr>`;
    /* v90 (Joanna 8 Dec): each legal entity with and without sale */
    if(op){const A=altView(doc.id,n);if(A)for(const e of ents.filter(e=>A.ent[e])){const a=A.ent[e];let m=-1;a.forEach((v,i)=>{if(entMin(e,W[i])>0&&(m<0||v<a[m]))m=i});const need=m<0?0:Math.max(0,entMin(e)-a[m]);
      b+=`<tr class="kid"><td class="lab">${esc(ENT[e])} · without sale</td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc ${need?"neg":""}">${need?esc(fk(need)):"–"}</td></tr>`}}}}""")
# 2 what moves: with / without sale table on the tab
rep("""        return wfHTML(wfSteps(doc,X,S,eop,n,i,j))})()}`})()}""",
"""        return wfHTML(wfSteps(doc,X,S,eop,n,i,j))})()}${(()=>{/* v90 (Joanna 8 Dec): cash by concept with and without sale */
        if(St.scen!=="sale"||wE!=="GRP"||!full)return "";const A=altView(doc.id,n);if(!A)return "";const st=wfSteps(doc,X,S,eop,n,i,j);
        return `<table class="wfc"><thead><tr><th class="lab">Group · ${n} weeks</th><th class="n">With sale</th><th class="n">Without sale</th><th class="n">Difference</th></tr></thead><tbody>${st.map(x=>{const a=A.steps.find(z=>z.t===x.t),av=a?a.v:0,d=x.v-av;return `<tr class="${x.tot||x.sub?"b":""}"><td class="lab">${esc(x.t)}</td><td class="n">${esc(f0(x.v))}</td><td class="n">${esc(f0(av))}</td><td class="n ${d<-0.5?"neg":d>0.5?"pos":""}">${Math.abs(d)<0.5?"–":esc(fs(d))}</td></tr>`}).join("")}</tbody></table>`})()}`})()}""")
# CSS
i=s.index('<style')
j=s.index('>',i)+1
s=s[:j]+'\n.wfc{width:100%;border-collapse:collapse;font-size:12px;margin-top:12px}.wfc td,.wfc th{padding:4px 6px;border-bottom:1px solid var(--line)}.wfc th{font-size:11px;color:var(--muted);text-align:left}.wfc .n{text-align:right;font-variant-numeric:tabular-nums}.wfc tr.b td{font-weight:700}.wfc .neg{color:var(--neg)}.wfc .pos{color:var(--pos)}\n'+s[j:]
# 3 PDF = snapshot of the Summary tab
rep("""$("board").addEventListener("click",async()=>{
  if(!St.weeks.length)return;const doc=St.weeks.find(w=>w.id===St.cur);const html=boardHTML();""",
"""/* v90 (Joanna 8 Dec: "el PDF tiene que ser idéntico a la tab de Summary"): the PDF is the Summary tab as it is drawn on the page (same scenario, horizon and scope),
   with the No sale rows by entity open, made static (no buttons, help or inputs) and scaled to fit the page */
function summaryPDF(){const sv=St.sec,so=St.open["sx:nos"];let out="";
  try{St.sec="summary";St.open["sx:nos"]=true;render();
    const live=document.getElementById("summary");if(!live)return boardHTML();
    const W0=Math.max(live.scrollWidth,live.clientWidth||0),cl=live.cloneNode(true);
    /* wide tables: scale each to its box instead of scrolling */
    const lw=[...live.querySelectorAll(".tw")],cw=[...cl.querySelectorAll(".tw")];lw.forEach((el,k)=>{const c=cw[k];if(!c)return;const sw=el.scrollWidth,w=el.clientWidth;c.style.overflow="visible";c.style.maxHeight="none";if(sw>w+2&&w>0)c.style.zoom=(w/sw).toFixed(4)});
    cl.querySelectorAll("details.how,.rcrg,.exmore,textarea[data-note]+.small").forEach(x=>x.remove());
    cl.querySelectorAll("button.tog").forEach(x=>x.remove());cl.querySelectorAll("button").forEach(x=>{const sp=document.createElement("span");sp.textContent=x.textContent;sp.className=x.className;x.replaceWith(sp)});
    cl.querySelectorAll("select").forEach(x=>{const sp=document.createElement("span");sp.textContent=x.options[x.selectedIndex]?x.options[x.selectedIndex].text:"";x.replaceWith(sp)});
    cl.querySelectorAll("input").forEach(x=>{const sp=document.createElement("b");sp.textContent=x.value;x.replaceWith(sp)});
    const lt=[...live.querySelectorAll("textarea")];cl.querySelectorAll("textarea").forEach((x,k)=>{const d=document.createElement("div");d.style.whiteSpace="pre-wrap";d.style.fontSize="13px";d.textContent=(lt[k]&&lt[k].value)||"–";x.replaceWith(d)});
    cl.querySelectorAll("[data-item],[data-go],[data-scope],[data-open]").forEach(x=>{x.removeAttribute("role");x.removeAttribute("tabindex")});
    const doc=St.weeks.find(w=>w.id===St.cur);const css=[...document.querySelectorAll("style")].map(x=>x.textContent).join("\\n");
    const at=el=>[...el.attributes].map(a=>`${a.name}="${esc(a.value)}"`).join(" ");
    const z=W0>1480?(1480/W0).toFixed(4):"1";
    const scenTxt=St.scen==="nosale"?"Scenario: no Nexxus sale":"Scenario: Nexxus sale";
    const pr=`@page{size:A3 landscape;margin:8mm}html,body{background:#fff}#pdfw{width:${W0}px;zoom:${z};margin:0 auto}.card{break-inside:avoid;page-break-inside:avoid}.tw{overflow:visible!important;max-height:none!important}thead th{position:static!important}
      .bar0{position:sticky;top:0;z-index:9;background:#14201C;color:#fff;padding:10px 16px;display:flex;justify-content:space-between;align-items:center;font:600 13px Inter,system-ui,sans-serif}.bar0 button{font:inherit;background:#fff;color:#14201C;border:0;border-radius:6px;padding:7px 12px;cursor:pointer}
      .pdfh{padding:6px 2px 12px;font:13px Inter,system-ui,sans-serif;color:#47544F}.pdfh b{font:800 20px Manrope,Inter,sans-serif;color:#14201C;display:block}
      @media print{.bar0{display:none}}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
    out=`<!doctype html><html ${at(document.documentElement)}><head><meta charset="utf-8"><title>Heroes Cash Flow ${esc(doc.label)} · Summary</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Inter:wght@400;600&display=swap"><style>${css}\\n${pr}</style></head><body ${at(document.body)}><div class="bar0"><span>Summary · ${esc(doc.label)} · ${esc(scenTxt)}</span><button onclick="window.print()">Print or save as PDF</button></div><div id="pdfw"><div class="pdfh"><b>Heroes · Cash flow ${esc(doc.label)} · Summary</b>Week of ${esc(dty(doc.weekStart))} · USD'000 · ${esc(scenTxt)} · ${St.horizon==="Y27"?"to "+esc(dty(HZ_END)):"13 weeks"} · ${St.scope==="GRP"?"Group":esc(ENT[St.scope]||St.scope)} · built ${esc(new Date().toISOString().slice(0,16).replace("T"," "))} UTC · page ${esc(PAGE_VER)}</div>${cl.outerHTML.replace(/<section([^>]*) hidden(="")?/,"<section$1")}</div></body></html>`}
  finally{St.sec=sv;if(so===undefined)delete St.open["sx:nos"];else St.open["sx:nos"]=so;render()}
  return out}
$("board").addEventListener("click",async()=>{
  if(!St.weeks.length)return;const doc=St.weeks.find(w=>w.id===St.cur);const html=summaryPDF();""")
rep("""toast("Downloaded. Open it and click “Print or save as PDF”.")}""","""toast("Downloaded. Open it and click “Print or save as PDF” (A3 landscape).")}""")
rep("window.__cfBoardH=()=>boardHTML();","window.__cfBoardH=()=>summaryPDF();")
open(p,'w',encoding='utf8').write(s)
print('ok')
