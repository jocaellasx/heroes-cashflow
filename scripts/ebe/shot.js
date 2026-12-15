const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const DB='/tmp/stk/sc/sim';const rd=f=>JSON.parse(fs.readFileSync(f));
const col=c=>{const d=path.join(DB,c);return fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const x=rd(path.join(d,f));x.__id=f.slice(0,-5);return x})};
(async()=>{const weeks=col('weeks').map(w=>{w.id=w.__id;delete w.__id;return w});const items=col('items').map(i=>{if(!i.id)i.id=i.__id;delete i.__id;return i});
const entdetail={};for(const e of col('entdetail')){const id=e.__id;delete e.__id;entdetail[id]=e}const scen={};for(const n of col('scen')){const id=n.__id;delete n.__id;scen[id]=n}
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1400,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://fonts.googleapis.com/**',r=>r.abort());
await p.goto('about:blank');
await p.setContent('<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('p4.html','utf8')+'</body></html>');
await p.evaluate(o=>window.__cfTest(o),{weeks,items,entdetail,recon:{},months:[],notes:{},settings:{},scen,scenario:'sale',grow:'budget'});await p.waitForTimeout(500);
await p.click('#hz [data-h="Y27"]');await p.waitForTimeout(600);
const c=await p.$('[data-chart="cash"]');await c.scrollIntoViewIfNeeded();const card=await p.evaluateHandle(e=>e.closest('.card'),c);await card.screenshot({path:'/tmp/ebe/chart_base.png'});
await p.click('#scn [data-s="harvest"]');await p.waitForTimeout(600);const c2=await p.$('[data-chart="cash"]');const card2=await p.evaluateHandle(e=>e.closest('.card'),c2);await card2.screenshot({path:'/tmp/ebe/chart_down.png'});
console.log('errors',errs.length?errs:'none');await b.close()})();
