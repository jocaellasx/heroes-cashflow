p='/mnt/project-files/toolkit/dashboard_v72.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
rep("function altGroupEop(id,n){","""/* v90 (Joanna 8 Dec: "tanto el cash por concepto como por legal entity tengan with y without sale"): the No sale view's group, entities and what-moves steps */
function altView(id,n){if(St.scen!=="sale"||!Object.keys(St.scenDocs||{}).length)return null;const keep=St.scen,sv=St.scope;let out=null;
  try{St.scen="nosale";scenSync();const d0=St.weeks.find(w=>w.id===id);if(d0&&St.scenDocs[d0.id]){const X0=C(d0);const ex=St.horizon==="Y27"?extendDoc(d0,X0):{doc:d0,X:X0};const fc=ex.X.fc,eop=fc.eop.slice(0,n);
    St.scope="GRP";const S=scopeData(ex.doc,ex.X,null);const ent={};for(const e in (fc.entities||{}))ent[e]=fc.entities[e].eop.slice(0,n);
    const io=inOut(S,n);out={eop,ent,bop:fc.bop[0],steps:wfSteps(ex.doc,ex.X,S,eop,n,0,n-1),inn:io.inn,out:io.out,net:fc.net.slice(0,n)}}}
  catch(err){console.error(err);out=null}finally{St.scope=sv;St.scen=keep;scenSync()}return out}
function altGroupEop(id,n){""")
# Excel entity rows without sale
rep("""lc.value="No sale view, for comparison (values)";lc.font={italic:true,size:8,color:{argb:"FF"+XC.muted}};RG.sum.ag=r;RG.sum.agv=ag;r++}}""",
"""lc.value="No sale view, for comparison (values) · + opens each entity without sale";lc.font={italic:true,size:8,color:{argb:"FF"+XC.muted}};RG.sum.ag=r;RG.sum.agv=ag;r++;
        const AV=altView(doc.id,n);if(AV)for(const e of ENT_ORDER.filter(e=>AV.ent[e])){const a2=AV.ent[e],mn=entMin(e);put(ws,r,2,ENT[e]+" · without sale",a2.map(v=>Math.round(v*10)/10),{indent:1,kid:true,min:mn});
          const nd=ws.getCell(r,3+n);nd.value=Math.round(Math.max(0,mn-Math.min(...a2))*10)/10;nd.numFmt=NF;nd.font={size:9,color:{argb:"FF"+XC.neg}};ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}""")
# What moves: with / without sale columns
rep("""{const st=wfSteps(doc,X,S,eop,n,0,n-1);r++;sec(r,`What moves cash over ${n} weeks?`,XC.navy);r++;head(ws,r,2,["Group","USD'000"]);r++;""",
"""{const st=wfSteps(doc,X,S,eop,n,0,n-1);const AVw=altView(doc.id,n),altS=AVw?AVw.steps:null;r++;sec(r,`What moves cash over ${n} weeks?`,XC.navy);r++;head(ws,r,2,altS?["Group · USD'000","With sale","Without sale","Difference"]:["Group","USD'000"]);r++;
      const altOf=(t,kt)=>{if(!altS)return null;const a=altS.find(z=>z.t===t);if(!a)return 0;if(kt===undefined)return a.v;const k=(a.kids||[]).find(z=>(z.t+(z.e?" · "+z.e:""))===kt);return k?k.v:0};
      const putAlt=(rr,av,kid)=>{if(av===null)return;const d=ws.getCell(rr,4);d.value=r3(av);d.numFmt=NF;const f=ws.getCell(rr,5);f.value={formula:`C${rr}-D${rr}`,result:r3((+((ws.getCell(rr,3).value||{}).result??ws.getCell(rr,3).value)||0)-av)};f.numFmt=NF;
        const fo={size:kid?9:10,color:{argb:"FF"+XC.muted}};d.font=fo;f.font=fo;const fl=ws.getCell(rr,3).fill;if(fl&&!kid){d.fill=fl;f.fill=fl;d.font={bold:true};f.font={bold:true}}};""")
rep("""        rec.push({row:rr,t:x.t,v:x.v,tot:!!x.tot,sub:!!x.sub});r++;""","""        rec.push({row:rr,t:x.t,v:x.v,tot:!!x.tot,sub:!!x.sub});putAlt(rr,altOf(x.t),false);r++;""")
rep("""kc.value=k.v;kc.numFmt=NF;kc.font={size:9,color:{argb:"FF"+XC.muted}};ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}""",
"""kc.value=k.v;kc.numFmt=NF;kc.font={size:9,color:{argb:"FF"+XC.muted}};putAlt(r,altOf(x.t,k.t+(k.e?" · "+k.e:"")),true);ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}
        /* kids that exist only without sale */
        if(altS){const a=altS.find(z=>z.t===x.t);if(a&&a.kids)for(const k of a.kids){const kt=k.t+(k.e?" · "+k.e:"");if((x.kids||[]).some(z=>(z.t+(z.e?" · "+z.e:""))===kt)||Math.abs(k.v)<0.5)continue;ws.getCell(r,2).value="    "+kt;ws.getCell(r,2).font={size:9,color:{argb:"FF"+XC.muted}};const kc=ws.getCell(r,3);kc.value=0;kc.numFmt=NF;kc.font={size:9,color:{argb:"FF"+XC.muted}};putAlt(r,k.v,true);ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}}""")
open(p,'w',encoding='utf8').write(s)
print('ok')
