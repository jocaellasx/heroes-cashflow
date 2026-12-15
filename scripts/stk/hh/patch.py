import sys
src,dst=sys.argv[1],sys.argv[2]
s=open(src,encoding='utf-8').read()
def R(a,b,cnt=1):
  global s
  n=s.count(a)
  assert n==cnt,(a[:80],n)
  s=s.replace(a,b)
R('.seg.scn button.on[data-s="nosale"]{background:#B42318}','.seg.scn button.on[data-s="nosale"]{background:#B42318}\n.seg.scn button.on[data-s="harvest"]{background:#B54708}')
R('<button type="button" data-s="nosale">No sale</button>','<button type="button" data-s="nosale">Hold &amp; grow</button><button type="button" data-s="harvest">Hold &amp; harvest</button>')
R('scen:(()=>{try{return localStorage.getItem("cf-scen")==="nosale"?"nosale":"sale"}catch(_){return "sale"}})(),',
  'scen:(()=>{try{const v=localStorage.getItem("cf-scen");return v==="nosale"||v==="harvest"?"nosale":"sale"}catch(_){return "sale"}})(),harv:(()=>{try{return localStorage.getItem("cf-scen")==="harvest"}catch(_){return false}})(),')
R('function scenFor(w){',
  '/* Joanna 9 Dec: third view. "Hold & grow" = no sale, ONC/KGP/BOB keep buying (St.scen nosale). "Hold & harvest" = no sale, Amazon brands stop buying from Q2 and sell down their stock (St.scen nosale + St.harv). Item field hscen: "harvest" = only in Hold & harvest, "hold" = only in Hold & grow. */\nfunction hHid(i,mode,harv){if(!i||!i.hscen)return false;const H=mode==="nosale"&&!!harv;return i.hscen==="harvest"?!H:(i.hscen==="hold"?H:false)}\nfunction scName(){return St.scen==="nosale"?(St.harv?"Hold & harvest":"Hold & grow"):"Nexxus sale"}\nfunction scenFor(w){')
R('((S.mode==="nosale"&&saleOnly(i))||gHidIn(i,S.gmode))','((S.mode==="nosale"&&saleOnly(i))||gHidIn(i,S.gmode)||hHid(i,S.mode,S.harv))')
R('const key=St.scen+"|"+St.grow+"|"+','const key=St.scen+"|"+St.grow+"|"+(St.harv?"H":"")+"|"+')
R('S.key=key;S.mode=St.scen;','S.key=key;S.mode=St.scen;S.harv=St.harv;')
R('.filter(i=>!gHidIn(i,St.grow))}','.filter(i=>!gHidIn(i,St.grow)&&!hHid(i,St.scen,St.harv))}')
R('const key=doc.id+"|"+St.scen;','const key=doc.id+"|"+St.scen+(St.harv?"H":"");')
R('try{St.scen="nosale";scenSync();','const kh=St.harv;try{St.scen="nosale";St.harv=false;scenSync();',2)
R('finally{St.scope=sv;St.scen=keep;scenSync()}','finally{St.scope=sv;St.scen=keep;St.harv=kh;scenSync()}')
R('finally{St.scen=keep;scenSync()}','finally{St.scen=keep;St.harv=kh;scenSync()}')
R('const sc=St.scen==="nosale"?"No Nexxus sale":"Nexxus sale"','const sc=scName()')
R('St.scen==="nosale"?"Scenario: no Nexxus sale":"Scenario: Nexxus sale"','"Scenario: "+scName()',2)
R('${doc.scen==="nosale"?" · SCENARIO: NO NEXXUS SALE":" · Scenario: Nexxus sale"}','${" · Scenario: "+scName()}')
R('${doc.scen==="nosale"?"_NoSale":""}','${St.scen==="nosale"?(St.harv?"_HoldHarvest":"_HoldGrow"):""}')
R('(${St.scen==="nosale"?"No Nexxus sale":"Nexxus sale"} ·','(${scName()} ·')
R('(it.scen==="nosale"?"No sale only":"Sale only")','(it.scen==="nosale"?(it.hscen==="harvest"?"Hold & harvest only":it.hscen==="hold"?"Hold & grow only":"No-sale views only"):"Sale only")')
old_b='<b>Scenario: no Nexxus sale.</b> Onco, KG Physio and Boba keep trading as today (Amazon, B2B, D2C, new POs, deposits, freight, payroll, tax and interest carry on), there are no Nexxus proceeds, no AMZ severance and no Amazon payroll saving, and the model\'s own month-end sweeps apply. Everything else is the same as the sale case. Switch back with <b>Nexxus sale</b> at the top.'
new_b='${St.harv?"<b>Scenario: Hold &amp; harvest.</b> No Nexxus sale. Onco, KG Physio and Boba keep their Amazon brands but stop buying after Q1: only POs already placed are paid, the stock is sold down and slow stock is cleared in H2. Tutti on Amazon US/EU carries on. The Amazon team leaves in all views.":"<b>Scenario: Hold &amp; grow.</b> No Nexxus sale. Onco, KG Physio and Boba keep trading and buying (2027 purchases at the 2026 pace). The Amazon team leaves in all views."}'
R(old_b,new_b)
R('St.scen=b.dataset.s==="nosale"?"nosale":"sale";try{localStorage.setItem("cf-scen",St.scen)}catch(_){}',
  'St.scen=b.dataset.s==="sale"?"sale":"nosale";St.harv=b.dataset.s==="harvest";try{localStorage.setItem("cf-scen",b.dataset.s)}catch(_){}')
R('x.classList.toggle("on",x.dataset.s===St.scen));','x.classList.toggle("on",x.dataset.s===(St.scen==="nosale"&&St.harv?"harvest":St.scen)));')
R('if(o.scenario)St.scen=o.scenario;','if(o.scenario){St.harv=o.scenario==="harvest";St.scen=o.scenario==="sale"?"sale":"nosale"}')
R('const PAGE_VER="v98";','const PAGE_VER="v99";')
open(dst,'w',encoding='utf-8').write(s);print('ok')
