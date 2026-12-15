import re
p='/tmp/stk/sc/p4.html';s=open(p).read()
i=s.index('  if(scenFor(doc0))h+=`<div class="scnbar">${St.harv?');j=s.index('\n',i)
new='  h+=caseNote();'
s=s[:i]+new+s[j:]
fn=r'''function caseNote(){
const nos=St.scen==="nosale",c=nos?(St.harv?"bleed":"down"):(St.up?"up":"base"),L=St.lev||{};
const T={base:"Base case",up:"Upside",down:"Downside",bleed:"Amazon bleed-down"};
const A={
base:["Nexxus asset sale of Onco, KG Physio and Boba Amazon brands: 8.75M in 3 payments (1 Feb, 1 Mar, 29 Mar 2027) + 0.5M holdback per entity in 2028 (outside the horizon). Deal fees paid.","From the sale Onco, KG Physio and Boba only pay POs already placed (deposits, balances, freight &amp; duty); proceeds swept to HTL. The entities stay open and keep selling Tutti on Amazon US (Boba) and EU (Onco).","Sale retention bonus (Performance Bonus HTL 2, 996k) paid 22 Feb 2027.","Tutti Bambini, Il Tutto and Snuggle Me on the FY27 budget."],
up:["Nexxus asset sale one month earlier: 8.75M in 3 payments (4 Jan, 1 Feb, 1 Mar 2027) + 0.5M holdback per entity in 2028. Deal fees paid.","From the sale Onco, KG Physio and Boba only pay POs already placed; proceeds swept to HTL. Tutti on Amazon US (Boba) and EU (Onco) continues.","Sale retention bonus (996k) moves to June 2027.","Tutti Bambini, Il Tutto and Snuggle Me on the FY27 budget."],
down:["No Nexxus sale. Onco, KG Physio and Boba keep trading and buying on Amazon: May–Dec 2027 purchases at the same month of 2026.","Tutti Bambini and Snuggle Me 2027 sales at the 2026 level (no budget growth); Il Tutto on the FY27 budget.","No sale retention bonus; no Nexxus deal fees.","Month-end sweeps to HTL from Onco, KG Physio and Boba only above their 200k minimum."],
bleed:["No Nexxus sale. Onco, KG Physio and Boba stop buying their own Amazon brands from April 2027: POs already placed are paid, new POs stop (deposits April, balances May, freight &amp; duty June).","Stock sold down at 80% of the last 14 months' pace per SKU; stock above 12 months' cover cleared Jul–Dec 2027 at 25% of cost; marketing 15% of collections.","Tutti Bambini, Il Tutto and Snuggle Me on the FY27 budget. No sale retention bonus; no Nexxus deal fees.","Month-end sweeps to HTL from Onco, KG Physio and Boba only above their 200k minimum."]};
const common=["Opening cash 6 Dec 2026 (bank). Includes the 5M capital injection into HTL on 14 Dec 2026.","The Amazon team leaves in every case (350k severance, payroll saving from January 2027). HTL overheads as today (no HTL Lite saving).","Every entity except Tutti sweeps month-end cash above its minimum (200k, Snuggle Me 250k) to HTL. No automatic funding."];
const refi=nos?"Refi: 20M into HTL, w/c 26 Apr 2027":"Refi: 25M into HTL, w/c 29 Mar 2027";
const lv=[["refi",refi+" (no interest or repayments yet: terms pending)."],["shopify","Shopify loan: AUD 3M into Il Tutto, 1 Feb 2027, repaid with 17.5% of Il Tutto D2C collections to Oct 2027."],["goglobal","GoGlobal deal, 1 May 2027 (buys HTL, Il Tutto and Snuggle Me): legal 700k, due diligence 200k, success fees 1M paid at closing; proceeds go to the shareholders."]];
const li=a=>a.map(x=>`<li>${x}</li>`).join("");
return `<div class="scnbar"><b>${T[c]}: main assumptions</b><ul style="margin:6px 0 4px 18px;padding:0">${li(A[c])}${li(common)}</ul><b>Buttons</b> (only included when pressed)<ul style="margin:4px 0 0 18px;padding:0">${lv.map(([k,t])=>`<li>${L[k]===true?"<b>ON</b> · ":"off · "}${t}</li>`).join("")}</ul></div>`}
'''
k=s.index('function scName(')
s=s[:k]+fn+s[k:]
open(p,'w').write(s);print("ok")
