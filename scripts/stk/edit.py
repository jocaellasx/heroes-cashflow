import sys
p=sys.argv[1];s=open(p).read()
E=[]
E.append(('for(const it of itemsOf(doc,"adj"))if(it.nline&&it.line){','for(const it of itemsOf(doc,"adj"))if(it.nline&&it.line&&!(it.split&&it.split.length)){'))
E.append(('for(const it of itemsOf(doc,"adj"))if(it.eline){const s0=','for(const it of itemsOf(doc,"adj"))if(it.eline&&!clLine(doc,fc,it)){const s0='))
i=s.index('    const line=(it.kind==="adj"&&s.lines.find(l=>l.id===it.line))||')
j=s.index('al.v[i]+=a}}}}',i)+len('al.v[i]+=a}}}}')
old=s[i:j]
new='''    const L0=(it.kind==="adj"&&s.lines.find(l=>l.id===it.line))||(it.kind==="upl"&&s.lines.find(l=>l.id==="upl"))||(it.kind==="tim"&&s.lines.find(l=>l.id==="tim"))||s.lines[0];
    /* Joanna 8 Dec: changes go INTO the original lines. it.split=[{cl,el,oc,sh}] spreads an adjustment over consolidated line cl and entity line el (occurrence oc) by share sh; typed weeks/assumptions on an entity line go to that line's consolidated line (clLine) */
    let parts;if(it.kind==="adj"&&it.split&&it.split.length)parts=it.split.map(p=>({line:s.lines.find(l=>l.id===p.cl)||L0,sh:+p.sh||0,el:p.el,oc:+p.oc||0,cl:true}));else{const cid=it.kind==="adj"&&it.eline?clLine(doc,fc,it):null;const ln=cid?s.lines.find(l=>l.id===cid):null;parts=[{line:ln||L0,sh:1,cl:!!ln}]}
    for(const [iso,amt] of Object.entries(it.pay||{})){const i=doc.weeks.indexOf(iso);const a=sg*(+amt||0);if(i<0||!a)continue;
      s.total[i]+=a;fc.net[i]+=a;if(sid!=="one"&&sid!=="fund")fc.opfcf[i]+=a;dG[i]+=a;if(dE[it.e])dE[it.e][i]+=a;
      for(const P of parts){const pa=a*P.sh;const line=P.line;if(line){line.v[i]+=pa;if(line.by){let b=line.by.find(x=>x.e===it.e);if(!b&&(P.cl||sid==="fund"||line.id==="eadj"||line.id==="tim"||it.nline)){b={e:it.e,v:Z(N)};line.by.push(b)}if(b)b.v[i]+=pa}}
      if(ed&&ed[it.e]){const cat=sid;if(!ed[it.e].cats[cat]){const L1=Object.values(ed[it.e].cats)[0];ed[it.e].cats[cat]=Z(L1?L1.length:N)}if(ed[it.e].cats[cat]){ed[it.e].cats[cat][i]+=pa;const L=ed[it.e].lines=ed[it.e].lines||{};const ls=L[cat]=L[cat]||[];const AL=P.el||(it.kind==="tim"?"Timing moves (Timing tab)":it.kind==="upl"?"Potential uplift (included)":it.kind==="adj"&&it.nline?it.nline:sid==="fund"?"Capital injections":"Adjustments made here");let al=null;if(P.el){let k=0;for(const x of ls)if(x.label===P.el){if(k===P.oc){al=x;break}k++}}else{const ix=it.eline?elIdx(doc,it.e,cat,it.eline):-1;al=ix>=0&&ls[ix]?ls[ix]:ls.find(x=>x.label===AL)}if(!al){al={label:AL,v:Z(ed[it.e].cats[cat].length)};ls.push(al)}al.v[i]+=pa}}}}}'''
E.append((old,new))
fn='''/* Joanna 8 Dec ("2027 tiene que tener las mismas líneas que 2026"): which consolidated line an entity line belongs to (same grouping as her Consol. FCF; checked against the cobros entity splits) */
const CL_AMZ={BOB:/^(Beco|Boba)$/,ONC:/^(Baby Uma|Bumco|Cherish|Cradle Star|Onco|Trunki|Beco|Event Uplift)/,SMO:/^(Snuggle Me Organic|Prime Day|Black Friday)/,TUT:/^Tutti Bambini$/};
function clOfLabel(doc,e,cat,lab,idx){
  if(cat==="cobros"){const d=St.entdetail[doc.id],ls=(d&&d.entities[e]&&d.entities[e].lines&&d.entities[e].lines.cobros)||[];
    const one=l=>{if(e==="KGP"||(CL_AMZ[e]&&CL_AMZ[e].test(l)))return "amz-collections";if(/^(Collections D2C|\\(-\\) Returns|Tutti\\.com|\\(-\\) D2C Comm|\\(-\\) Payment Com|- Returns|- Commissions|D2C Sales|\\(-\\) Commissions)/.test(l))return "d2c-collections";if(/^(Exhibitions|Expos)/.test(l))return "expo-other-collections";return "b2b-collections"};
    if(/^\\(\\+\\) (VAT|GST)/.test(lab)){let j=(idx!=null&&ls[idx]&&ls[idx].label===lab?idx:ls.findIndex(x=>x.label===lab))-1;while(j>=0&&/^\\(\\+\\)/.test(ls[j].label))j--;return j>=0?one(ls[j].label):"b2b-collections"}return one(lab)}
  if(cat==="mkt")return /PPC/i.test(lab)?"marketing-amz":/^Other/.test(lab)?"marketing-other":"marketing-d2c";
  if(cat==="log")return e==="TUT"?"tut-fulfilment":e==="ILT"?"ilt-fulfilment":e==="SMO"?"smo-fulfilment":"3pl-warehousing";
  if(cat==="pos"){const R=[[/^FXPC Repayment/,"fxpc-repayment"],[/^FXPC Drawdown/,"fxpc-drawdown"],[/HSBC Loan Bond Repayment/,"hsbc-repayment"],[/HSBC Loan Bond Draw/,"hsbc-drawdown"],[/Shopify Capital.*Repayment/,"shopify-capital-repayment"],[/Shopify Capital.*Draw/,"shopify-capital-drawdown"],[/^Live POs? - Deposit/,"live-pos-deposit"],[/^Live POs?.*Balance/,"live-pos-balance"],[/^Live POs? - Freight/,"live-pos-freight"],[/^Closed POs/,"closed-pos-freight-duty"],[/Import VAT/,"import-vat-gst"],[/^New POs - Deposit/,"new-pos-deposit"],[/^New POs - Balance/,"new-pos-balance"],[/^New POs - Freight|Estimated Freight/,"new-pos-freight-duty"]];for(const [r,id] of R)if(r.test(lab))return id;return "other"}
  if(cat==="opex"){if(/Payroll|^NI |PAYE|Superannuation|Agency|Contractor|Personnel|Pension|Sanitas|Healthcare|Medical|Benefits|^VAs/i.test(lab))return "payroll";if(/^Office/.test(lab))return "office";if(/Insurance/.test(lab))return "insurance";if(/Software|Netsuite|Oracle|Google|G-Suite|Shopify|Loop|Attentive|Northbeam|DoiT|Softcat|PayFit|SPS|Website|Orderwise|Hard &/i.test(lab))return "software";if(/Audit|BDO|EY |GRANT|Grant Thornton|Accounting|Tax Compliance|Galan|^IP |Consult|CountX|S&W|Legal|Advisory/i.test(lab))return "professional";return "other-opex"}
  if(cat==="int")return "interest";if(cat==="tax")return "vat-sales-tax-corp-tax";return null}
function clLine(doc,fc,it){const s=fc.sections.find(x=>x.id===it.sec);if(!s)return null;const el=it.eline||{};const id=it.cl||clOfLabel(doc,it.e,el.cat||it.sec,el.label||"",el.idx);return id&&s.lines.some(l=>l.id===id)?id:null}
function elIdx('''
E.append(('function elIdx(',fn))
for o,n in E:
  assert s.count(o)==1,(o[:60],s.count(o))
  s=s.replace(o,n)
open(p,'w').write(s)
print('ok')
