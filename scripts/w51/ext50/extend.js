// extend her weekly model by K columns, copying her formulas to the right
const HF=require('../hf/node_modules/hyperformula');
const {buildEngine,registerRunMin,parseAddr,colNum}=require('../engine.js');
const fs=require('fs');
const [inp,out,tt]=process.argv.slice(2);
const K=27;
const model=JSON.parse(fs.readFileSync(inp));
const W={'Consol. FCF':'AF','Currency':'AF','HTL':'AL','ONC':'AL','TUT':'AL','KGP':'AL','SMO':'AL','BOB':'AL','HAP':'AL','Tax':'AM','Except.':'AM','Live POs':'AE','Interest':'AD','DTC':'AF'};
const cl=n=>{let s='';n++;while(n){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=Math.floor((n-1)/26)}return s};
registerRunMin(HF);
const hf=buildEngine(HF,model,null);
// TUT Targets weekly collections block: EH.. = 28 Jun 2027 onwards (data, from tt json)
const T=JSON.parse(fs.readFileSync(tt));
const ttId=hf.getSheetId('TUT Targets');
hf.suspendEvaluation();
for(const [a,v] of Object.entries(T)){const [r,c]=parseAddr(a);hf.setCellContents({sheet:ttId,row:r,col:c},[[v]])}
// 1) insert columns
for(const [n,L] of Object.entries(W)){const id=hf.getSheetId(n);hf.addColumns(id,[colNum(L)+1,K])}
// 2) extend ranges ending at the old last column
const NEWL={};for(const [n,L] of Object.entries(W))NEWL[n]=cl(colNum(L)+K);
const rng=/((?:'[^']+'|[A-Za-z][\w\.]*)!)?(\$?)([A-Z]{1,3})(\$?\d*):(\$?)([A-Z]{1,3})(\$?\d*)/g;
let changed=0;
for(const sh of model.sheets){
  const id=hf.getSheetId(sh.name);const dim=hf.getSheetDimensions(id);
  for(let r=0;r<dim.height;r++)for(let c=0;c<dim.width;c++){
    const f=hf.getCellFormula({sheet:id,row:r,col:c});if(!f)continue;
    let f2=f.replace(rng,(m0,pre,d1,c1,r1,d2,c2,r2)=>{
      const tgt=pre?pre.slice(0,-1).replace(/^'|'$/g,''):sh.name;
      if(!(tgt in W))return m0; if(c2!==W[tgt])return m0;
      if(!(d2==='$'||c1!==c2))return m0;
      return `${pre||''}${d1}${c1}${r1}:${d2}${NEWL[tgt]}${r2}`;});
    if(sh.name==='TUT') f2=f2.replace(/'TUT Targets'!\$DD\$5:\$EG(\$?)41/g,"'TUT Targets'!$DD$5:$FH$41");
    if(f2!==f){hf.setCellContents({sheet:id,row:r,col:c},[[f2]]);changed++}
  }
}
console.log('ranges extended',changed);
hf.resumeEvaluation();
// 3) copy last column to the new columns
for(const [n,L] of Object.entries(W)){
  const id=hf.getSheetId(n);const c0=colNum(L);const h=hf.getSheetDimensions(id).height;
  hf.copy({start:{sheet:id,row:0,col:c0},end:{sheet:id,row:h-1,col:c0}});
  for(let k=1;k<=K;k++)hf.paste({sheet:id,row:0,col:c0+k});
}
// 4) SMO row 127: 5-week RUNMIN window as in her J..AG columns
{const id=hf.getSheetId('SMO');const last=colNum('AL')+K;
 for(let c=colNum('AH');c<=last;c++){const f=hf.getCellFormula({sheet:id,row:126,col:c});
  const e=cl(Math.min(c+4,last));const x=cl(c);
  const f2=f.replace(/RUNMIN\(([A-Z]+)\$131,([A-Z]+)\$125:\$?[A-Z]+\$125\)/,()=>`RUNMIN(${x}$131,${x}$125:${e}$125)`);
  hf.setCellContents({sheet:id,row:126,col:c},[[f2]]);}}
// 5) serialize back to model json
const isErr=v=>v&&typeof v==='object'&&v.type;
let errs={};
for(const sh of model.sheets){
  const id=hf.getSheetId(sh.name);const dim=hf.getSheetDimensions(id);
  const old=sh.cells;const shift=(sh.name in W)?colNum(W[sh.name]):null;
  const cells={};
  for(let r=0;r<dim.height;r++)for(let c=0;c<dim.width;c++){
    const raw=hf.getCellSerialized({sheet:id,row:r,col:c});if(raw===null||raw===undefined||raw==='')continue;
    const a=cl(c)+(r+1);
    // style source
    let sc=c; if(shift!==null){ if(c>shift+K) sc=c-K; else if(c>shift) sc=shift; }
    const o=old[cl(sc)+(r+1)]||{};const cell={};for(const k of ['n','b','bg','i','fc'])if(o[k]!==undefined)cell[k]=o[k];
    if(typeof raw==='string'&&raw.startsWith('=')){cell.f=raw;let v=hf.getCellValue({sheet:id,row:r,col:c});
      if(isErr(v)){if(sh.kind==='model')errs[sh.name]=(errs[sh.name]||0)+1;v='#'+v.type} cell.v=v;}
    else cell.v=raw;
    cells[a]=cell;
  }
  sh.cells=cells;
}
console.log('errors',JSON.stringify(errs));
fs.writeFileSync(out,JSON.stringify(model));
