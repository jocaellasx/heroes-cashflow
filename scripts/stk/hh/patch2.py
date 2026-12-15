import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def R(a,b,cnt=1):
  global s
  n=s.count(a); assert n==cnt,(a[:90],n); s=s.replace(a,b)
R('function altGroupEop(id,n){','function altGroupEop(id,n,h){')
R('const kh=St.harv;try{St.scen="nosale";St.harv=false;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};out=ex.X.fc.eop.slice(0,n)}}',
  'const kh=St.harv;try{St.scen="nosale";St.harv=!!h;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};out=ex.X.fc.eop.slice(0,n)}}')
# page summary
R('title="Group closing cash if there is no Nexxus sale (the No sale view), to compare"','title="Group closing cash if there is no Nexxus sale and we keep growing the Amazon brands (Hold &amp; grow view), to compare"')
R('<span class="utg">No sale</span>Group without sale</td>','<span class="utg">No sale</span>Group · Hold &amp; grow</td>')
R('''b+=`<tr class="kid"><td class="lab">${esc(ENT[e])} · without sale</td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}}}}''',
  '''b+=`<tr class="kid"><td class="lab">${esc(ENT[e])} · without sale</td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}}}}
  /* Joanna 9 Dec: a line per no-sale scenario under Group in the sale view */
  {const ah=altGroupEop(doc.id,n,true);if(ah)b+=`<tr class="uex ub"><td class="lab" title="Group closing cash if there is no Nexxus sale and the Amazon brands are not re-stocked after Q1 (Hold &amp; harvest view), to compare"><span class="utg">No sale</span>Group · Hold &amp; harvest</td>${ah.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}''')
# excel
R('put(ws,r,2,"Group without sale",ag.map(','put(ws,r,2,"Group · Hold & grow",ag.map(')
R('ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}\n      put(ws,r,2,"Minimum cash (group)"',
  'ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}\n      {const ah=altGroupEop(doc.id,n,true);if(ah){put(ws,r,2,"Group · Hold & harvest",ah.map(v=>Math.round(v*10)/10),{bold:true,min:mc,bg:"FDF0E6"});RG.sum.ah=r;RG.sum.ahv=ah;r++}}\n      put(ws,r,2,"Minimum cash (group)"')
R('if(RG.sum.ag)ser.push({name:"Group without sale",','if(RG.sum.ah)ser.push({name:"Group · Hold & harvest",ref:xRef(RG.sum.ah),cache:RG.sum.ahv,color:"B54708",type:"line",dash:"sysDash",w:19050});\n      if(RG.sum.ag)ser.push({name:"Group · Hold & grow",')
# pdf/board html
R('const altE=St.scen==="sale"?altGroupEop(doc0.id,n):null;','const altE=St.scen==="sale"?altGroupEop(doc0.id,n):null,altH=St.scen==="sale"?altGroupEop(doc0.id,n,true):null;')
R('(altE?"No sale: "+fk(altE[n-1]):"")','(altE?"Hold & grow: "+fk(altE[n-1])+(altH?" · Hold & harvest: "+fk(altH[n-1]):""):"")')
R('.concat(altE?[{c:["Group without sale (no sale view)",f0(fc.bop[0]),...pE(altE).map(f0)],cls:"b"}]:[])',
  '.concat(altE?[{c:["Group · Hold & grow",f0(fc.bop[0]),...pE(altE).map(f0)],cls:"b"}]:[]).concat(altH?[{c:["Group · Hold & harvest",f0(fc.bop[0]),...pE(altH).map(f0)],cls:"b"}]:[])')
R('const PAGE_VER="v99";','const PAGE_VER="v100";')
open(dst,'w',encoding='utf-8').write(s);print('ok')
