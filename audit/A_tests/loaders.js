const fs=require('fs'),path=require('path');const DB='/home/user/heroes-cashflow/audit/frozen_v189/db',PK='/home/user/heroes-cashflow/packs';
const rd=f=>JSON.parse(fs.readFileSync(f));const col=c=>fs.readdirSync(path.join(DB,c)).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(DB,c,f));x.__id=f.slice(0,-5);return x});
const items=col('items');const F=id=>items.find(y=>(y.id||y.__id)===id);const weeks=col('weeks');
const C={
 w51:()=>!weeks.find(w=>w.__id==='2026-12-14'),
 w51c:()=>{const w=weeks.find(w=>w.__id==='2026-12-14');return w&&w.loadTag!=='w51c'},
 w51d:()=>!F('adj-13w-ilt-nspo-w51'),
 w51e:()=>F('adj-13w-ilt-nspo-w51')&&!F('adj-13w-missingpo-smo-w51'),
 w51f:()=>F('adj-13w-missingpo-smo-w51')&&!F('adj-q2amz-onc-pos-w51'),
 w51g:()=>F('adj-q2amz-onc-pos-w51')&&!F('adj-h2restock-bob-w51'),
 w51h:()=>F('adj-h2restock-bob-w51')&&!F('adj-int-tut-hsbc-down-w51'),
 w51i:()=>F('adj-int-tut-hsbc-down-w51')&&!F('adj-h2top20-bob-fxpc-w51'),
 w51j:()=>F('adj-h2top20-bob-fxpc-w51')&&!F('adj-pc3cal-onc-cobros-w51'),
 w51k:()=>F('adj-pc3cal-onc-cobros-w51')&&!F('adj-t20cov-onc-pos-w51'),
 w51l:()=>F('adj-t20cov-onc-pos-w51')&&!((F('adj-t20cov-onc-fxpc-w51')||{}).note||'').includes('each repaid 12 weeks later'),
 w51m:()=>F('adj-t20cov-onc-pos-w51')&&!F('adj-hsbc1m-tut-base-w51'),
 w51n:()=>F('adj-hsbc1m-tut-base-w51')&&!F('adj-ilt-mondfrt-nodown-w51'),
 w51o:()=>{const q=F('adj-ilt-mondfrt-nodown-w51');return q&&q.pay&&('2027-01-04' in q.pay)},
 w51p:()=>{const q=F('adj-dn27-htl-amzteam5-w51');return q&&q.pay&&(+q.pay['2027-01-18']>-50)&&F('adj-ilt-mondfrt-nodown-w51')},
 w51q:()=>{const q=F('adj-herdn-onc-log-w51');return q&&Array.isArray(q.split)&&q.split.some(z=>z.el==='AMZPR001 AMZ Prep')&&F('adj-ilt-mondfrt-nodown-w51')},
 w51r:()=>!F('adj-tut-fulbud-base-w51')&&F('adj-ilt-mondfrt-nodown-w51'),
 w51s:()=>{const q=F('fund-shopify-ilt-w51');return q&&!q.shp},
 w51t:()=>{const q=F('adj-dn27-htl-amzteam5-w51');return q&&q.pay&&Object.keys(q.pay).length>0},
 w51u:()=>F('adj-tut-nspo-w51')&&!F('adj-13w-tut-ydup-w51'),
 w51v:()=>F('adj-13w-tut-ydup-w51')&&!F('adj-dn27-tut-poslag-w51'),
 w51w:()=>{const q=F('adj-dn27-htl-amzteam5-w51');return q&&(q.split||[]).some(x=>x.v&&Object.keys(x.v).length)},
 w51x:()=>{const q=F('adj-herdn-onc-cobros-w51');return q&&!/v3 file/.test(q.note||'')},
};
const norm=o=>{const x=JSON.parse(JSON.stringify(o));delete x.__id;delete x.updatedAt;delete x.id;return JSON.stringify(x,Object.keys(x).sort())};
for(const [k,f] of Object.entries(C)){const fire=!!f();let diff='';
 if(fire){const ops=rd(path.join(PK,'load_'+k+'.json'));let nd=0,nn=0,same=0;const ex=[];for(const o of ops){const [c,...r]=o.path.split('/');const id=r.join('/');const fp=path.join(DB,c,id+'.json');if(!fs.existsSync(fp)){nn++;continue}const cur=rd(fp);
   const a=JSON.parse(JSON.stringify(cur));const b=JSON.parse(JSON.stringify(o.data));for(const z of [a,b]){delete z.updatedAt;delete z.id;delete z.__id}
   if(JSON.stringify(a)===JSON.stringify(b))same++;else{nd++;if(ex.length<4)ex.push(id)}}
  diff=`ops=${ops.length} identical=${same} WOULD_OVERWRITE=${nd} new=${nn} e.g. ${ex.join(',')}`}
 console.log(k.padEnd(5),fire?'FIRES':'-',diff)}
const q=F('adj-dn27-htl-amzteam5-w51');console.log('amzteam5 pay keys',Object.keys(q.pay||{}).length,'split v?',(q.split||[]).map(x=>x.v?Object.keys(x.v).length:0));
