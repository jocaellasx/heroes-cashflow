import sys
p='/tmp/stk/sc/p3.html';s=open(p).read()
def rep(a,b,cnt=1):
    global s
    n=s.count(a)
    if n!=cnt: sys.exit(f"count {n} for {a[:90]}")
    s=s.replace(a,b)
rep('<button type="button" data-s="harvest">Downside</button>','<button type="button" data-s="harvest">Downside</button><button type="button" data-s="bleed">Amazon bleed-down</button>')
rep('.seg.scn button.on[data-s="harvest"]{background:#B54708}','.seg.scn button.on[data-s="harvest"]{background:#B54708}.seg.scn button.on[data-s="bleed"]{background:#7A2E0E}')
rep('return v==="nosale"||v==="harvest"?"nosale":"sale"','return v==="nosale"||v==="harvest"||v==="bleed"?"nosale":"sale"')
rep('return v==="harvest"||v==="nosale"}catch(_){return false}})(),','return v==="harvest"||v==="nosale"||v==="bleed"}catch(_){return false}})(),bleed:(()=>{try{return localStorage.getItem("cf-scen")==="bleed"}catch(_){return false}})(),')
# hHid
rep('function hHid(i,mode,harv,up){if(!i||!i.hscen)return false;','function hHid(i,mode,harv,up,bl){if(!i||!i.hscen)return false;if(i.hscen==="down")return !(mode==="nosale"&&!!harv&&!bl);if(i.hscen==="bleed")return !(mode==="nosale"&&!!harv&&!!bl);')
rep('hHid(i,S.mode,S.harv,S.up)','hHid(i,S.mode,S.harv,S.up,S.bl)')
rep('hHid(i,St.scen,St.harv,St.up)','hHid(i,St.scen,St.harv,St.up,St.bleed)')
rep('(St.harv?"H":"")+(St.up?"U":"")','(St.harv?"H":"")+(St.up?"U":"")+(St.bleed?"B":"")')
rep('S.harv=St.harv;S.up=St.up;','S.harv=St.harv;S.up=St.up;S.bl=!!St.bleed;')
rep('function scName(){return St.scen==="nosale"?(St.harv?"Downside":"Hold & grow")','function scName(){return St.scen==="nosale"?(St.harv?(St.bleed?"Amazon bleed-down":"Downside"):"Hold & grow")')
# cases
rep('down:{scen:"nosale",harv:true,up:false,lab:"Downside",col:"B54708",bg:"FDF0E6"}};','down:{scen:"nosale",harv:true,up:false,lab:"Downside",col:"B54708",bg:"FDF0E6"},bleed:{scen:"nosale",harv:true,up:false,bleed:true,lab:"Amazon bleed-down",col:"7A2E0E",bg:"F6E9E2"}};')
rep('function curCase(){return St.scen==="nosale"?"down":(St.up?"up":"base")}','function curCase(){return St.scen==="nosale"?(St.bleed?"bleed":"down"):(St.up?"up":"base")}')
rep('const keep=St.scen,kh=St.harv,ku=St.up;let out=null;\n  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;','const keep=St.scen,kh=St.harv,ku=St.up,kb=St.bleed;let out=null;\n  try{St.scen=K.scen;St.harv=K.harv;St.up=K.up;St.bleed=!!K.bleed;')
rep('finally{St.scen=keep;St.harv=kh;St.up=ku;scenSync()}return out}','finally{St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;scenSync()}return out}')
rep('const kh=St.harv,ku=St.up;try{St.scen="nosale";St.harv=true;St.up=false;','const kh=St.harv,ku=St.up,kb=St.bleed;try{St.scen="nosale";St.harv=true;St.up=false;St.bleed=false;')
rep('finally{St.scope=sv;St.scen=keep;St.harv=kh;St.up=ku;scenSync()}return out}','finally{St.scope=sv;St.scen=keep;St.harv=kh;St.up=ku;St.bleed=kb;scenSync()}return out}')
# click + init highlight
rep('St.harv=b.dataset.s==="harvest";St.up=b.dataset.s==="upside";','St.harv=b.dataset.s==="harvest"||b.dataset.s==="bleed";St.bleed=b.dataset.s==="bleed";St.up=b.dataset.s==="upside";')
rep('x.dataset.s===(St.scen==="nosale"&&St.harv?"harvest":','x.dataset.s===(St.scen==="nosale"&&St.harv?(St.bleed?"bleed":"harvest"):')
# test hook
rep('St.harv=o.scenario==="harvest";St.up=o.scenario==="upside";','St.harv=o.scenario==="harvest"||o.scenario==="bleed";St.bleed=o.scenario==="bleed";St.up=o.scenario==="upside";')
# scenario bar
rep('${St.harv?"<b>Scenario: Downside.</b> No Nexxus sale.','${St.harv&&St.bleed?"<b>Scenario: Amazon bleed-down.</b> No Nexxus sale. Onco, KG Physio and Boba stop buying their own Amazon brands after Q1: only POs already placed are paid and the stock is sold down, slow stock cleared in H2. Tutti Bambini and Snuggle Me on the budget. The Amazon team leaves in all views.":St.harv?"<b>Scenario: Downside.</b> No Nexxus sale. Tutti Bambini and Snuggle Me 2027 sales at the 2026 level.')
# file name
rep('(St.harv?"_Downside":"_HoldGrow")','(St.harv?(St.bleed?"_AmazonBleed":"_Downside"):"_HoldGrow")')
# views label
rep('it.hscen==="up"?"Upside only":','it.hscen==="up"?"Upside only":it.hscen==="down"?"Downside only":it.hscen==="bleed"?"Amazon bleed-down only":')
rep('it.hscen==="harvest"?"Downside only"','it.hscen==="harvest"?"Downside and Amazon bleed-down"')
s=s.replace('const PAGE_VER="v106"','const PAGE_VER="v107"')
open(p,'w').write(s);print('ok')
