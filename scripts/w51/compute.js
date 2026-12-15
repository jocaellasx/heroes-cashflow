const HF=require('./hf/node_modules/hyperformula');
const {buildEngine,registerRunMin,parseAddr}=require('./engine.js');
const fs=require('fs');
const model=JSON.parse(fs.readFileSync(process.argv[2]));
registerRunMin(HF);
const hf=buildEngine(HF,model,null);
let errs={};
for(const sh of model.sheets){ if(sh.kind!=='model')continue; const id=hf.getSheetId(sh.name);
 for(const [a,c] of Object.entries(sh.cells)){ if(c.f===undefined)continue;
  const [r,cc]=parseAddr(a); let v=hf.getCellValue({sheet:id,row:r,col:cc});
  if(v&&typeof v==='object'&&v.type){ errs[sh.name]=(errs[sh.name]||0)+1; v='#'+v.type }
  c.v=v; }}
console.log('errors',JSON.stringify(errs));
fs.writeFileSync(process.argv[3],JSON.stringify(model));
