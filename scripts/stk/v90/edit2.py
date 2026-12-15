p='/mnt/project-files/toolkit/dashboard_v72.html'
s=open(p,encoding='utf8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(a[:80],s.count(a)); s=s.replace(a,b)
rep('<c:plotVisOnly val="1"/>','<c:plotVisOnly val="${sp.showHidden?0:1}"/>')
# chart 1
rep("""    await pic(cashChart2({labels:W.map(dt),eop,prev:pf?pf.fc.eop.slice(0,n):null,min:mc,minLabel:"Minimum cash",H:260},1000),260,14,"When do I run short of cash?");""",
"""    /* v90: native Excel chart reading the Summary rows (dynamic) */
    const xRef=rw=>`'Summary'!$${CL(3)}$${rw}:$${CL(2+n)}$${rw}`,xDates=W.map(w=>Date.parse(w+"T00:00:00Z")/864e5+25569),xTo=Math.min(3+n,30);
    if(RG.sum.hr&&RG.sum.g){const ser=[{name:"Closing cash · Group",ref:xRef(RG.sum.g),cache:eop,color:XC.teal,type:"line",labels:true,lpos:"t",w:31750,lsz:700}];
      if(RG.sum.ag)ser.push({name:"Group without sale",ref:xRef(RG.sum.ag),cache:RG.sum.agv,color:"6B5CA5",type:"line",dash:"sysDash",w:19050});
      if(RG.sum.mn)ser.push({name:"Minimum cash",ref:xRef(RG.sum.mn),cache:W.map(()=>mc),color:XC.low,type:"line",dash:"dash",w:15875});
      const H=20;XCH.push({sheet:"Summary",title:"When do I run short of cash?",from:{c:1,r:r-1},to:{c:xTo,r:r-1+H},cat:{ref:xRef(RG.sum.hr),cache:xDates,fmt:"d mmm"},ser});r+=H+1}""")
# exceptionals next 6 weeks incl receipts
rep("""W.slice(0,hz).forEach((w,i)=>{const v=+((it.pay||{})[w])||0;if(v<=-0.5)rows.push({w,i,it,v})});""","""W.slice(0,hz).forEach((w,i)=>{const v=+((it.pay||{})[w])||0;if(Math.abs(v)>=0.5)rows.push({w,i,it,v})});""")
rep("""sec(r,`Exceptional payments · next ${hz} weeks`+(rows.length?` · ${rows.length} payments · total ${fk(rows.reduce((a2,x)=>a2+x.v,0))}`:""),""","""sec(r,`Exceptionals · next ${hz} weeks (payments and receipts)`+(rows.length?` · ${rows.length} items · net ${fk(rows.reduce((a2,x)=>a2+x.v,0))}`:""),""")
rep("""const c=ws.getCell(r,6);c.value=r3(x.v);c.numFmt=NF;c.font={color:{argb:"FF"+XC.neg}};r++}""","""const c=ws.getCell(r,6);c.value=r3(x.v);c.numFmt=NF;c.font={color:{argb:"FF"+(x.v<0?XC.neg:XC.pos)}};if(soIt(x.it)){const yf={type:"pattern",pattern:"solid",fgColor:{argb:"FFFFF3B0"}};for(let k2=2;k2<=6;k2++)ws.getCell(r,k2).fill=yf}r++}""")
# burn chart
rep("""    await pic(flowChart({labels:W.map(dt),inn,out,net:fc.net.slice(0,n),H:230},1000),230,13,"Which weeks burn cash?");""",
"""    {const ir=r;put(ws,r,2,"Inflows",W.map((_,i)=>r3(inn[i]||0)),{});r++;const orr=r;put(ws,r,2,"Outflows",W.map((_,i)=>r3(out[i]||0)),{});r++;const nr=r;
      put(ws,r,2,"Net cash flow",W.map((_,i)=>FX(`${CL(3+i)}${ir}+${CL(3+i)}${orr}`,(inn[i]||0)+(out[i]||0))),{bold:true});r++;
      if(RG.sum.hr){const H=16;XCH.push({sheet:"Summary",title:"Which weeks burn cash?",from:{c:1,r:r-1},to:{c:xTo,r:r-1+H},cat:{ref:xRef(RG.sum.hr),cache:xDates,fmt:"d mmm"},overlap:true,gap:40,
        ser:[{name:"Inflows",ref:xRef(ir),cache:W.map((_,i)=>inn[i]||0),color:"7FBF9A",type:"bar"},{name:"Outflows",ref:xRef(orr),cache:W.map((_,i)=>out[i]||0),color:"E39A93",type:"bar"},{name:"Net",ref:xRef(nr),cache:W.map((_,i)=>(inn[i]||0)+(out[i]||0)),color:XC.navy,type:"line",w:22225,labels:true,lpos:"t"}]});r+=H+1}}""")
# what moves: record steps, group kids
rep("""      let opR=[],dnR=[],upR=[],c0=null,subR=null,c13=null,phase=0;""","""      let opR=[],dnR=[],upR=[],c0=null,subR=null,c13=null,phase=0;const rec=[];""")
rep("""        if(x.tot||x.sub){ws.getCell(r,2).font={bold:true};c.font={bold:true};ws.getCell(r,2).fill=fill(x.sub?XC.grey:XC.grand);c.fill=fill(x.sub?XC.grey:XC.grand)}
        r++;""","""        if(x.tot||x.sub){ws.getCell(r,2).font={bold:true};c.font={bold:true};ws.getCell(r,2).fill=fill(x.sub?XC.grey:XC.grand);c.fill=fill(x.sub?XC.grey:XC.grand)}
        rec.push({row:rr,t:x.t,v:x.v,tot:!!x.tot,sub:!!x.sub});r++;""")
rep("""kc.value=k.v;kc.numFmt=NF;kc.font={size:9,color:{argb:"FF"+XC.muted}};r++}}""","""kc.value=k.v;kc.numFmt=NF;kc.font={size:9,color:{argb:"FF"+XC.muted}};ws.getRow(r).outlineLevel=1;ws.getRow(r).hidden=true;r++}}""")
rep("""      ws.getCell(r,2).value="The + on the left of a block opens the lines inside it. Operating blocks first, then financing, interest, tax, one-offs, funding and intercompany, as in the dashboard.";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++}""",
"""      ws.getCell(r,2).value="The + on the left of a block opens the lines inside it. Operating blocks first, then financing, interest, tax, one-offs, funding and intercompany, as in the dashboard.";ws.getCell(r,2).font={italic:true,size:9,color:{argb:"FF"+XC.muted}};r++;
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
        XCH.push({sheet:"Summary",title:`What moves cash over ${n} weeks?`,barDir:"bar",stacked:true,gap:40,showHidden:true,from:{c:1,r:r},to:{c:Math.min(xTo,13),r:r+H},cat:{str:true,ref:cr(2),cache:C2.lab},
          ser:[{name:"Base",ref:cr(5),cache:C2.b,noFill:true,noLegend:true,type:"bar"},{name:"Increase",ref:cr(6),cache:C2.u,color:"1E7A4C",type:"bar",labels:true,lcol:"1E7A4C"},{name:"Decrease",ref:cr(7),cache:C2.d,color:"B4312A",type:"bar",labels:true,lcol:"B4312A"},{name:"Cash",ref:cr(8),cache:C2.t,color:XC.navy,type:"bar",labels:true,lb:true}]});
        r+=H+2}}""")
# HSBC facility off the Summary
rep("""    for(const x of idfRows(doc,n)){r++;sec(r,`HSBC ID facility""","""    /* Joanna 8 Dec: "en la tab de Summary en el Excel no quiero HSBC facility" (it stays in the Funding tab) */
    for(const x of []){r++;sec(r,`HSBC ID facility""")
open(p,'w',encoding='utf8').write(s)
print('ok')
