import sys
p='/tmp/stk/sc/p4.html';s=open(p).read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a)
    if n!=cnt: sys.exit(f"count {n} for {a[:90]}")
    s=s.replace(a,b)
# levers off by default, new key
rep('lev:(()=>{try{return Object.assign({refi:true,shopify:true},JSON.parse(localStorage.getItem("cf-lev")||"{}"))}catch(_){return {refi:true,shopify:true}}})()',
    'lev:(()=>{try{return Object.assign({refi:false,shopify:false,goglobal:false},JSON.parse(localStorage.getItem("cf-lev2")||"{}"))}catch(_){return {refi:false,shopify:false,goglobal:false}}})()')
rep('localStorage.setItem("cf-lev",JSON.stringify(St.lev))','localStorage.setItem("cf-lev2",JSON.stringify(St.lev))')
rep('function lvHid(i,lv){return !!(i&&i.lever&&lv&&lv[i.lever]===false)}','function lvHid(i,lv){return !!(i&&i.lever&&!(lv&&lv[i.lever]===true))}')
rep('St.lev=Object.assign({},St.lev,{[k]:St.lev[k]===false});','St.lev=Object.assign({},St.lev,{[k]:St.lev[k]!==true});')
rep('b.classList.toggle("on",St.lev[k]!==false)','b.classList.toggle("on",St.lev[k]===true)')
rep('x.classList.toggle("on",St.lev[x.dataset.lv]!==false)','x.classList.toggle("on",St.lev[x.dataset.lv]===true)')
rep('if(o.lev)St.lev=Object.assign({refi:true,shopify:true},o.lev);','St.lev=Object.assign({refi:false,shopify:false,goglobal:false},o.lev||{});')
rep('<button type="button" data-lv="refi" class="on">Refi</button><button type="button" data-lv="shopify" class="on">Shopify loan</button>','<button type="button" data-lv="refi">Refi</button><button type="button" data-lv="shopify">Shopify loan</button><button type="button" data-lv="goglobal">GoGlobal</button>')
rep('${St.lev&&St.lev.refi===false?"_NoRefi":""}${St.lev&&St.lev.shopify===false?"_NoShopify":""}','${St.lev&&St.lev.refi===true?"_Refi":""}${St.lev&&St.lev.shopify===true?"_Shopify":""}${St.lev&&St.lev.goglobal===true?"_GoGlobal":""}')
# Downside = keep buying (harv false); bleed = harv true
rep('function hHid(i,mode,harv,up,bl){if(!i||!i.hscen)return false;if(i.hscen==="down")return !(mode==="nosale"&&!!harv&&!bl);if(i.hscen==="bleed")return !(mode==="nosale"&&!!harv&&!!bl);',
    'function hHid(i,mode,harv,up,bl){if(!i||!i.hscen)return false;if(i.hscen==="down")return !(mode==="nosale"&&!harv);if(i.hscen==="bleed")return !(mode==="nosale"&&!!harv);')
rep('return v==="harvest"||v==="nosale"||v==="bleed"}catch(_){return false}})(),bleed:','return v==="bleed"}catch(_){return false}})(),bleed:')
rep('down:{scen:"nosale",harv:true,up:false,lab:"Downside"','down:{scen:"nosale",harv:false,up:false,lab:"Downside"')
rep('function curCase(){return St.scen==="nosale"?(St.bleed?"bleed":"down")','function curCase(){return St.scen==="nosale"?(St.harv?"bleed":"down")')
rep('try{St.scen="nosale";St.harv=true;St.up=false;St.bleed=false;','try{St.scen="nosale";St.harv=false;St.up=false;St.bleed=false;')
rep('function scName(){return St.scen==="nosale"?(St.harv?(St.bleed?"Amazon bleed-down":"Downside"):"Hold & grow")','function scName(){return St.scen==="nosale"?(St.harv?"Amazon bleed-down":"Downside")')
rep('St.harv=b.dataset.s==="harvest"||b.dataset.s==="bleed";St.bleed=b.dataset.s==="bleed";','St.harv=b.dataset.s==="bleed";St.bleed=b.dataset.s==="bleed";')
rep('x.dataset.s===(St.scen==="nosale"&&St.harv?(St.bleed?"bleed":"harvest"):','x.dataset.s===(St.scen==="nosale"?(St.harv?"bleed":"harvest"):')
rep('St.harv=o.scenario==="harvest"||o.scenario==="bleed";St.bleed=o.scenario==="bleed";','St.harv=o.scenario==="bleed";St.bleed=o.scenario==="bleed";')
rep('(St.harv?(St.bleed?"_AmazonBleed":"_Downside"):"_HoldGrow")','(St.harv?"_AmazonBleed":"_Downside")')
rep('${St.harv&&St.bleed?"<b>Scenario: Amazon bleed-down.</b>','${St.harv?"<b>Scenario: Amazon bleed-down.</b>')
rep('St.harv?"<b>Scenario: Downside.</b> No Nexxus sale. Tutti Bambini and Snuggle Me 2027 sales at the 2026 level. Onco, KG Physio and Boba keep their Amazon brands but stop buying after Q1: only POs already placed are paid, the stock is sold down and slow stock is cleared in H2. Tutti on Amazon US/EU carries on. The Amazon team leaves in all views.":"<b>Scenario: Hold &amp; grow.</b> No Nexxus sale. Onco, KG Physio and Boba keep trading and buying (2027 purchases at the 2026 pace). The Amazon team leaves in all views."',
    '"<b>Scenario: Downside.</b> No Nexxus sale. Onco, KG Physio and Boba keep trading and buying on Amazon (2027 purchases at the 2026 pace). Tutti Bambini and Snuggle Me 2027 sales at the 2026 level. The Amazon team leaves in all views."')
rep('it.hscen==="harvest"?"Downside and Amazon bleed-down"','it.hscen==="harvest"?"Amazon bleed-down only"')
s=s.replace('it.hscen==="hold"?"Hold & grow only"','it.hscen==="hold"?"Downside only"')
s=s.replace('const PAGE_VER="v107"','const PAGE_VER="v108"')
open(p,'w').write(s);print('ok')
