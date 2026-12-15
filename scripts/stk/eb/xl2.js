
  /* 7b2 · EBITDA to cash: month-end close bridge format, 2026 (close bridge) and 2027 by month (same as the tab) */
  {const R=ebTable(doc,X),n6=R.c26.length,n7=R.lab27.length;const ws=sheet("EBITDA to cash",2);widths(ws,58,10,n6+n7);
    head(ws,4,2,["USD'000",...R.c26,...R.lab27.map(l=>l),"FY2027"]);let r=6;const c7=3+n6,cF=c7+n7-1;/* cF = FY2027 column */
    const rowOf={};const flows=[];let kidStart=null,parent=null;
    const vals26=v=>v.map(x=>x===null||x===undefined?"":x);
    for(let i=0;i<R.L.length;i++){const x=R.L[i];const v27=x.v27.slice(0,n7-1+1);
      let f27;
      if(/^Starting Cash/.test(x.t)){f27=v27.map((v,j)=>j===0||j===n7-1?(j===n7-1?FX(`${CL(c7)}${r}`,v):v):FX(`${CL(c7+j-1)}${"__END__"}`,v))}
      else if(/^Ending Balance \(Calc/.test(x.t)){f27=v27.map((v,j)=>j===n7-1?FX(`${CL(cF-1)}${r}`,v):FX(`${CL(c7+j)}${rowOf.start}+`+flows.map(h=>CL(c7+j)+h).join("+"),v))}
      else if(/^Ending Balance \(dash/.test(x.t)){f27=v27.map((v,j)=>j===n7-1?FX(`${CL(cF-1)}${r}`,v):v)}
      else if(/^Unreconciled/.test(x.t)){f27=v27.map((v,j)=>FX(`${CL(c7+j)}${r-1}-${CL(c7+j)}${r-2}`,v))}
      else f27=v27.map((v,j)=>j===n7-1?FX(`SUM(${CL(c7)}${r}:${CL(cF-1)}${r})`,v):v);
      if(x.kid){put(ws,r,2,x.t,vals26(x.v26).concat(f27),{kid:true});ws.getRow(r).outlineLevel=1;if(kidStart===null)kidStart=r;r++;continue}
      if(kidStart!==null&&parent){/* parent row already written above its kids: turn its 2027 months into sums of the kids */
        for(let j=0;j<n7-1;j++){const cc=ws.getCell(parent.r,c7+j);cc.value={formula:`SUM(${CL(c7+j)}${kidStart}:${CL(c7+j)}${r-1})`,result:Math.round(parent.v[j]*1000)/1000}}}
      kidStart=null;
      put(ws,r,2,x.t,vals26(x.v26).concat(f27),{bold:!!(x.b||x.k),grand:!!x.g,bg:x.g?XC.grand:x.b?XC.grey:undefined});
      if(/^Starting Cash/.test(x.t))rowOf.start=r;else if(/^Ending Balance \(Calc/.test(x.t))rowOf.calc=r;else if(/^Ending Balance \(dash/.test(x.t))rowOf.end=r;else if(!/^Unreconciled/.test(x.t))flows.push(r);
      parent={r,v:x.v27};r++}
    if(kidStart!==null&&parent)for(let j=0;j<n7-1;j++){const cc=ws.getCell(parent.r,c7+j);cc.value={formula:`SUM(${CL(c7+j)}${kidStart}:${CL(c7+j)}${r-1})`,result:Math.round(parent.v[j]*1000)/1000}}
    for(let j=1;j<n7-1;j++){const cc=ws.getCell(rowOf.start,c7+j);cc.value={formula:`${CL(c7+j-1)}${rowOf.end}`,result:Math.round(R.L[0].v27[j]*1000)/1000}}}
