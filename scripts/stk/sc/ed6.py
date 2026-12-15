import re,sys
p='/tmp/stk/sc/p2.html';s=open(p).read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a)
    if n!=cnt: sys.exit(f"count {n} for {a[:80]}")
    s=s.replace(a,b)
# button
rep('<button type="button" data-s="nosale">Hold &amp; grow</button>','')
# init: nosale non-harvest -> Downside
rep('return v==="nosale"||v==="harvest"?"nosale":"sale"','return v==="nosale"||v==="harvest"?"nosale":"sale"')
rep('harv:(()=>{try{return localStorage.getItem("cf-scen")==="harvest"}catch(_){return false}})()','harv:(()=>{try{const v=localStorage.getItem("cf-scen");return v==="harvest"||v==="nosale"}catch(_){return false}})()')
# altGroupEop generalised
old=s[s.index('function altGroupEop(id,n,h){'):s.index('/* closing cash by entity, each entity opens')]
new='''/* 10 Dec (Joanna "quedémonos solo con los de Jeff"; "las líneas debajo de cada caso muestran los demás casos"): Base / Upside / Downside */
const CASES={base:{scen:"sale",harv:false,up:false,lab:"Base",col:"155EEF",bg:"E8EEF7"},up:{scen:"sale",harv:false,up:true,lab:"Upside",col:"067647",bg:"E7F4EC"},down:{scen:"nosale",harv:true,up:false,lab:"Downside",col:"B54708",bg:"FDF0E6"}};
function curCase(){return St.scen==="nosale"?"down":(St.up?"up":"base")}
function otherCases(){const c=curCase();return Object.keys(CASES).filter(k=>k!==c)}
function altGroupEop(id,n,c){if(!c||!CASES[c]||!Object.keys(St.scenDocs||{}).length)return null;const K=CASES[c];const keep=St.scen,kh=St.harv,ku=St.up;let out=null;
  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};out=ex.X.fc.eop.slice(0,n)}}
  catch(err){console.error(err);out=null}finally{St.scen=keep;St.harv=kh;St.up=ku;scenSync()}return out}
'''
s=s.replace(old,new)
# altView -> Downside
rep('const kh=St.harv;try{St.scen="nosale";St.harv=false;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};const fc=ex.X.fc,eop=fc.eop.slice(0,n);',
    'const kh=St.harv,ku=St.up;try{St.scen="nosale";St.harv=true;St.up=false;scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};const fc=ex.X.fc,eop=fc.eop.slice(0,n);')
rep('finally{St.scope=sv;St.scen=keep;St.harv=kh;scenSync()}return out}','finally{St.scope=sv;St.scen=keep;St.harv=kh;St.up=ku;scenSync()}return out}')
# summary tab rows
a=s.index('  {const ag=altGroupEop(doc.id,n);if(ag){const ko="sx:nos"')
b=s.index('  /* Joanna 8 Dec: "Group excl. TUT" row removed */',a)
s=s[:a]+'''  for(const c of otherCases()){const ag=altGroupEop(doc.id,n,c);if(!ag)continue;const K=CASES[c],kids=c==="down"&&St.scen==="sale",ko="sx:nos",op=kids&&St.open[ko];
    b+=`<tr class="uex ub"><td class="lab" title="Group closing cash in the ${K.lab} case, to compare">${kids?`<button type="button" class="tog" data-open="${ko}" aria-expanded="${!!op}" aria-label="Show each entity in the Downside case">${op?"▾":"▸"}</button>`:'<span class="sp"></span>'}Group · ${K.lab}</td>${ag.map(v=>`<td class="n ${cc(v,gmin)}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`;
    if(op){const A=altView(doc.id,n);if(A)for(const e of ents.filter(e=>A.ent[e])){const a=A.ent[e];
      b+=`<tr class="kid"><td class="lab">${esc(ENT[e])} · Downside</td>${a.map((v,i)=>`<td class="n ${cc(v,entMin(e,W[i]))}">${esc(f0(v))}</td>`).join("")}<td class="n tc"></td></tr>`}}}
'''+s[b:]
# what moves tab labels
rep('<th class="n">With sale</th><th class="n">Without sale</th>','<th class="n">${esc(CASES[curCase()].lab)}</th><th class="n">Downside</th>')
# KPI + PDF
rep('const altE=St.scen==="sale"?altGroupEop(doc0.id,n):null,altH=St.scen==="sale"?altGroupEop(doc0.id,n,true):null;',
    'const ALT=otherCases().map(c=>({c,lab:CASES[c].lab,v:altGroupEop(doc0.id,n,c)})).filter(x=>x.v);')
rep('(altE?"Hold & grow: "+fk(altE[n-1])+(altH?" · Downside: "+fk(altH[n-1]):""):"")','ALT.map(x=>x.lab+": "+fk(x.v[n-1])).join(" · ")')
rep('.concat(altE?[{c:["Group · Hold & grow",f0(fc.bop[0]),...pE(altE).map(f0)],cls:"b"}]:[]).concat(altH?[{c:["Group · Downside",f0(fc.bop[0]),...pE(altH).map(f0)],cls:"b"}]:[])',
    '.concat(ALT.map(x=>({c:["Group · "+x.lab,f0(fc.bop[0]),...pE(x.v).map(f0)],cls:"b"})))')
# Excel rows
a=s.index('      {const ag=altGroupEop(doc.id,n);if(ag){put(ws,r,2,"Group · Hold & grow"')
b=s.index('      put(ws,r,2,"Minimum cash (group)"',a)
s=s[:a]+'''      RG.sum.alt=[];for(const c of otherCases()){const ag=altGroupEop(doc.id,n,c);if(!ag)continue;const K=CASES[c];put(ws,r,2,"Group · "+K.lab,ag.map(v=>Math.round(v*10)/10),{bold:true,min:mc,bg:K.bg});RG.sum.alt.push({r,v:ag,lab:K.lab,col:K.col});r++;
        if(c==="down"&&St.scen==="sale"){const AV=altView(doc.id,n);if(AV)for(const e of ENT_ORDER.filter(e=>AV.ent[e])){const a2=AV.ent[e],mn=entMin(e);put(ws,r,2,ENT[e]+" · Downside",a2.map(v=>Math.round(v*10)/10),{indent:1,kid:true,min:mn});
          ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}
'''+s[b:]
rep('''      if(RG.sum.ah)ser.push({name:"Group · Downside",ref:xRef(RG.sum.ah),cache:RG.sum.ahv,color:"B54708",type:"line",dash:"sysDash",w:19050});
      if(RG.sum.ag)ser.push({name:"Group · Hold & grow",ref:xRef(RG.sum.ag),cache:RG.sum.agv,color:"6B5CA5",type:"line",dash:"sysDash",w:19050});''',
'''      for(const x of (RG.sum.alt||[]))ser.push({name:"Group · "+x.lab,ref:xRef(x.r),cache:x.v,color:x.col,type:"line",dash:"sysDash",w:19050});''')
rep('head(ws,r,2,altS?["Group · USD\'000","With sale","Without sale","Difference"]','head(ws,r,2,altS?["Group · USD\'000",CASES[curCase()].lab,"Downside","Difference"]')
rep('p.col===3?"with sale":"without sale"','p.col===3?CASES[curCase()].lab:"Downside"')
rep('Without sale = the No sale view for the same weeks.','Downside = the Downside case for the same weeks.')
s=re.sub(r'const PAGE_VER="v105"','const PAGE_VER="v106"',s)
open(p,'w').write(s);print("ok",s.count('PAGE_VER="v106"'))
