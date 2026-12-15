p='/mnt/project-files/toolkit/dashboard_v77.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)

# weekly series behind "What moves cash" (group scope), for the Excel period filter
rep("function altView(id,n){","""/* v97 (Joanna 8 Dec "aquí no puedo filtrar por periodo"): weekly series of every What-moves block and line (group), so the Excel can add up any From/To */
function wfWeekly(doc,X,S,n){const W=doc.weeks.slice(0,n),Z=()=>W.map(()=>0),FINR=/fxpc|hsbc|shopify|lending/i,EM={one:"exc",tax:"tax"};
  const ps=X.fc.sections.find(x=>x.id==="pos"),finL=(ps?ps.lines:[]).filter(l=>FINR.test((l.id||"")+" "+l.label)),FNw=W.map((_,q)=>finL.reduce((a,l)=>a+(+((l.v||[])[q])||0),0));
  const step={};let all=Z();for(const c of S.cats){const v=W.map((_,q)=>+((c.v||[])[q])||0);all=all.map((a,q)=>a+v[q]);step[c.id]=c.id==="pos"?v.map((x,q)=>x-FNw[q]):v}step.fin=FNw;
  const res=W.map((_,q)=>(+X.fc.eop[q]||0)-(+S.bop[q]||0)-all[q]);
  const kids=(cid,onlyFin)=>{const out={};if(EM[cid]||cid==="fund"){for(const it of (cid==="fund"?fundIts(doc):itemsOf(doc,EM[cid])))out["id:"+it.id]=W.map(w=>+((it.pay||{})[w])||0);return out}
    const sec=(X.fc.sections.find(x=>x.id===cid)||{}).lines||[];for(const l of sec){const isF=FINR.test((l.id||"")+" "+l.label);if(cid==="pos"&&(onlyFin?!isF:isF))continue;const t=(!l.label||/^\\s*y\\s*$/i.test(l.label))?"PO lines (no name in the model)":l.label;const kk="t:"+t;const v=W.map((_,q)=>+((l.v||[])[q])||0);out[kk]=out[kk]?out[kk].map((a,q)=>a+v[q]):v}return out};
  const K={};for(const c of S.cats)K[c.id]=kids(c.id,false);K.fin=kids("pos",true);
  const upl={};for(const u of itemsOf(doc,"upl"))upl[u.id]=W.map(w=>+((u.pay||{})[w])||0);
  return {bop:W.map((_,q)=>+S.bop[q]||0),step,res,K,upl}}
function altView(id,n){""")
rep("out={eop,ent,bop:fc.bop[0],steps:wfSteps(ex.doc,ex.X,S,eop,n,0,n-1),","out={eop,ent,bop:fc.bop[0],steps:wfSteps(ex.doc,ex.X,S,eop,n,0,n-1),wk:wfWeekly(ex.doc,ex.X,S,n),")

a=s.index('{const st=wfSteps(doc,X,S,eop,n,0,n-1);const AVw')
b=s.index('/* v90: waterfall chart',a)
new=r'''{const st=wfSteps(doc,X,S,eop,n,0,n-1);const AVw=altView(doc.id,n),altS=AVw?AVw.steps:null;const WK=wfWeekly(doc,X,S,n),AW=AVw?AVw.wk:null;
      r++;sec(r,`What moves cash? · pick the period in the yellow cells`,XC.navy);r++;
      /* From / To: any week of the horizon (list from the dates row at the top of the sheet) */
      const hrD=RG.sum.hr,pr=r,H=`$${CL(3)}$${hrD}:$${CL(2+n)}$${hrD}`,FROM=`$C$${pr}`,TO=`$D$${pr}`;
      ws.getCell(pr,2).value="Period · From / To (week starting)";ws.getCell(pr,2).font={bold:true};
      for(const [cc,w] of [[3,W[0]],[4,W[n-1]]]){const c=ws.getCell(pr,cc);c.value=dateOf(w);c.numFmt="d mmm yy";c.fill=fill("FFF2CC");c.font={bold:true,color:{argb:"FF0000FF"}};c.border={top:thin,bottom:thin,left:thin,right:thin}}
      ws.dataValidations.add(`C${pr}:D${pr}`,{type:"list",allowBlank:false,showErrorMessage:true,formulae:[H]});
      ws.getCell(pr,5).value="Pick a week from the list; everything below, the waterfall and the chart follow.";ws.getCell(pr,5).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
      head(ws,r,2,altS?["Group · USD'000","With sale","Without sale","Difference"]:["Group","USD'000"]);r++;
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
      ws.getCell(r,2).value="The + on the left of a block opens the lines inside it. Operating blocks first, then financing, interest, tax, one-offs, funding and intercompany, as in the dashboard. Without sale = the No sale view for the same weeks.";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
      /* weekly data behind the period filter (grouped, closed) */
      {r++;ws.getCell(r,2).value="Weekly data behind the period filter (+ to open)";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
        const memo=new Map();
        for(const p of pend){const a=p.arr||W.map(()=>0);let dr=memo.get(a);if(!dr){dr=r;memo.set(a,r);ws.getCell(r,2).value=`${p.bop?"Opening cash":"row "+p.rr} · ${p.col===3?"with sale":"without sale"}`;ws.getCell(r,2).font={size:8,color:{argb:"FF"+XC.muted}};
            for(let i=0;i<n;i++){const c=ws.getCell(r,3+i);c.value=Math.round((+a[i]||0)*1000)/1000;c.numFmt=NF;c.font={size:8,color:{argb:"FF"+XC.muted}}}ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
          const rg=`$${CL(3)}$${dr}:$${CL(2+n)}$${dr}`;const c=ws.getCell(p.rr,p.col);
          c.value=p.bop?{formula:`INDEX(${rg},MATCH(${FROM},${H},0))`,result:r3(a[0]||0)}:{formula:`SUMIFS(${rg},${H},">="&${FROM},${H},"<="&${TO})`,result:r3(sumA(a.map(v=>Math.round((+v||0)*1000)/1000)))};c.numFmt=NF}
        /* fix cached values of the sums and differences now that every input has its exact cache */
        const val=(rr,col)=>{const v=ws.getCell(rr,col).value;return typeof v==="number"?v:v&&typeof v==="object"?(+v.result||0):0};
        for(let rr=pr+2;rr<r;rr++)for(const col of cols){const c=ws.getCell(rr,col);const v=c.value;if(v&&typeof v==="object"&&v.formula&&/^[A-Z]+\d+(\+[A-Z]+\d+)*$|^0$/.test(v.formula)){const t=v.formula==="0"?0:v.formula.split("+").reduce((a,ref)=>{const m=ref.match(/^([A-Z]+)(\d+)$/);return a+val(+m[2],col)},0);c.value={formula:v.formula,result:r3(t)}}}
        if(altS)for(let rr=pr+2;rr<r;rr++){const f=ws.getCell(rr,5);if(f.value&&f.value.formula===`C${rr}-D${rr}`)f.value={formula:f.value.formula,result:r3(val(rr,3)-val(rr,4))}}}
      '''
s=s[:a]+new+s[b:]
s=s.replace('const PAGE_VER="v96";','const PAGE_VER="v97";')
open(p,'w',encoding='utf8').write(s)
print('ok')
