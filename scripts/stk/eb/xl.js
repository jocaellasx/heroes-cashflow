
  /* 7b2 · EBITDA to cash 2027 by month (same as the "EBITDA to cash" tab) */
  {const D=ebData(doc0X.doc,doc0X.X),np=D.P.length;const ws=sheet("EBITDA to cash",2);widths(ws,62,11,np+1);
    head(ws,4,2,["USD'000",...D.P.map(p=>p.lab),"2027"]);let r=6;const TC=3+np;
    const tot=(rr,v)=>FX(`SUM(${CL(3)}${rr}:${CL(2+np)}${rr})`,v.reduce((a,x)=>a+x,0));
    const val=(rr,v,o)=>{put(ws,rr,2,o.t,v.concat([tot(rr,v)]),o)};
    const k0=r;for(const k of D.eb){val(r,k.p,{t:"   "+k.t,kid:true});ws.getRow(r).outlineLevel=1;r++}
    const eR=r;put(ws,r,2,"EBITDA (FY27 budget)",D.ebitda.map((v,j)=>FX(`SUM(${CL(3+j)}${k0}:${CL(3+j)}${r-1})`,v)).concat([tot(r,D.ebitda)]),{bold:true,bg:XC.grey});r++;
    const wcR=[];for(const x of D.wc){if(x.kids.length===2){const a=r;val(r,x.kids[0].p,{t:"   "+x.kids[0].t,kid:true});ws.getRow(r).outlineLevel=1;r++;val(r,x.kids[1].p,{t:"   "+x.kids[1].t,kid:true});ws.getRow(r).outlineLevel=1;r++;
        put(ws,r,2,x.t,x.v.map((v,j)=>FX(`${CL(3+j)}${a}-${CL(3+j)}${a+1}`,v)).concat([tot(r,x.v)]),{bold:true})}else put(ws,r,2,x.t,x.v.concat([tot(r,x.v)]),{bold:true});wcR.push(r);r++}
    const oR=r;put(ws,r,2,"Operating cash flow (Tutti Bambini, Il Tutto, Snuggle Me, HTL)",D.op.map((v,j)=>FX(`${CL(3+j)}${eR}+`+wcR.map(h=>CL(3+j)+h).join("+"),v)).concat([tot(r,D.op)]),{bold:true,bg:XC.grey});r++;
    const bR=[];for(const x of D.below.concat(D.res.some(v=>Math.abs(v)>=0.0005)?[{t:"Other (rounding)",v:D.res,kids:[]}]:[])){if(!x.v.some(v=>Math.abs(v)>=0.0005))continue;
      if(x.kids.length){const a=r;for(const k of x.kids){val(r,k.p,{t:"   "+k.t,kid:true});ws.getRow(r).outlineLevel=1;r++}const rest=x.v.map((v,j)=>v-x.kids.reduce((q,k)=>q+k.p[j],0));if(rest.some(v=>Math.abs(v)>=0.0005)){val(r,rest,{t:"   Other",kid:true});ws.getRow(r).outlineLevel=1;r++}
        put(ws,r,2,x.t,x.v.map((v,j)=>FX(`SUM(${CL(3+j)}${a}:${CL(3+j)}${r-1})`,v)).concat([tot(r,x.v)]),{bold:true})}else put(ws,r,2,x.t,x.v.concat([tot(r,x.v)]),{bold:true});bR.push(r);r++}
    const net=D.net.map((v,j)=>v+D.res[j]);const nR=r;put(ws,r,2,"Net cash flow",net.map((v,j)=>FX(`${CL(3+j)}${oR}+`+bR.map(h=>CL(3+j)+h).join("+"),v)).concat([tot(r,net)]),{bold:true,bg:XC.grey});r++;
    const sR=r;put(ws,r,2,"Cash at the start of the month",D.start.map((v,j)=>j?FX(`${CL(2+j)}${r+1}`,v):v).concat([FX(`${CL(3)}${r}`,D.start[0])]),{bold:true});r++;
    put(ws,r,2,"Cash at the end of the month",D.end.map((v,j)=>FX(`${CL(3+j)}${sR}+${CL(3+j)}${nR}`,v)).concat([FX(`${CL(2+np)}${r}`,D.end[np-1])]),{bold:true,grand:true,bg:XC.grand});const cR=r;r++;
    put(ws,r,2,"Check: cash at the end in the model",D.end.concat([D.end[np-1]]),{kid:true});r++;
    put(ws,r,2,"Difference (should be 0)",D.end.map((v,j)=>FX(`${CL(3+j)}${cR}-${CL(3+j)}${r-1}`,0)).concat([FX(`${CL(TC)}${cR}-${CL(TC)}${r-1}`,0)]),{kid:true});r++}
