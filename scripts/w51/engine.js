// shared engine builder (used in node test and inlined in page)
function colNum(s){let n=0;for(const ch of s)n=n*26+(ch.charCodeAt(0)-64);return n-1}
function parseAddr(a){const m=/^([A-Z]+)(\d+)$/.exec(a);return [parseInt(m[2])-1,colNum(m[1])]}
function registerRunMin(HF){
  class RunMin extends HF.FunctionPlugin{
    runmin(ast,state){
      return this.runFunction(ast.args,state,this.metadata('RUNMIN'),(start,range)=>{
        let acc=start, mn=Infinity;
        const data=range.data? range.data : [[range]];
        for(const row of data) for(const v of row){acc+= (typeof v==='number'?v:0); if(acc<mn)mn=acc}
        return mn===Infinity?start:mn;
      });
    }
  }
  RunMin.implementedFunctions={RUNMIN:{method:'runmin',parameters:[{argumentType:'NUMBER'},{argumentType:'RANGE'}]}};
  HF.HyperFormula.registerFunctionPlugin(RunMin,{enGB:{RUNMIN:'RUNMIN'}});
}
function buildEngine(HF,model,overrides){
  const sheets={};
  for(const sh of model.sheets){
    let maxR=0,maxC=0;const ent=[];
    for(const [a,c] of Object.entries(sh.cells)){const [r,cc]=parseAddr(a);ent.push([r,cc,c]);if(r>maxR)maxR=r;if(cc>maxC)maxC=cc}
    const arr=Array.from({length:maxR+1},()=>Array(maxC+1).fill(null));
    for(const [r,cc,c] of ent){ arr[r][cc]= c.f!==undefined? c.f : (c.v===undefined?null:c.v) }
    sheets[sh.name]=arr;
  }
  if(overrides) for(const [k,val] of Object.entries(overrides)){
    const i=k.lastIndexOf('!');const s=k.slice(0,i),a=k.slice(i+1);const [r,c]=parseAddr(a);
    const arr=sheets[s]; if(!arr) continue; while(arr.length<=r)arr.push([]); arr[r][c]=val;
  }
  const hf=HF.HyperFormula.buildFromSheets(sheets,{licenseKey:'gpl-v3',useArrayArithmetic:(globalThis.ARR??false),maxRows:100000,dateFormats:['DD/MM/YYYY','YYYY-MM-DD'],functionArgSeparator:',',smartRounding:false,useStats:false,precisionRounding:10,leapYear1900:false,nullDate:{year:1899,month:12,day:30},evaluateNullToZero:true},
    Object.entries(model.names||{}).map(([n,e])=>({name:n,expression:e})));
  return hf;
}
if(typeof module!=='undefined') module.exports={buildEngine,registerRunMin,parseAddr,colNum};
