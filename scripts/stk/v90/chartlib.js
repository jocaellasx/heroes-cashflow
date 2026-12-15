/* v90 (Joanna 8 Dec: "el gráfico tiene que ser dinámico como lo tengo yo"): native Excel charts that read the Summary cells, written into the file after ExcelJS (ExcelJS cannot make charts).
   XCH = list of chart specs filled while the Summary sheet is built. Also fixes sheetPr child order (tabColor, outlinePr, pageSetUpPr: ExcelJS writes outlinePr last, which Excel rejects and then wipes the sheet) and the outline flags (collapsed only on the summary row). */
let XCH=[];
const xEsc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function chXML(sp){
  const NS='xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const num=v=>(typeof v==="number"&&isFinite(v))?String(Math.round(v*1000)/1000):null;
  const numCache=(arr,fmt)=>`<c:numCache><c:formatCode>${xEsc(fmt||"General")}</c:formatCode><c:ptCount val="${arr.length}"/>${arr.map((v,i)=>num(v)===null?"":`<c:pt idx="${i}"><c:v>${num(v)}</c:v></c:pt>`).join("")}</c:numCache>`;
  const cat=sp.cat.str?`<c:cat><c:strRef><c:f>${xEsc(sp.cat.ref)}</c:f><c:strCache><c:ptCount val="${sp.cat.cache.length}"/>${sp.cat.cache.map((v,i)=>`<c:pt idx="${i}"><c:v>${xEsc(v)}</c:v></c:pt>`).join("")}</c:strCache></c:strRef></c:cat>`
    :`<c:cat><c:numRef><c:f>${xEsc(sp.cat.ref)}</c:f>${numCache(sp.cat.cache,sp.cat.fmt||"d mmm")}</c:numRef></c:cat>`;
  const fillSp=s=>s.noFill?`<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>`:s.type==="line"?`<c:spPr><a:ln w="${s.w||28575}" cap="rnd"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill>${s.dash?`<a:prstDash val="${s.dash}"/>`:""}<a:round/></a:ln></c:spPr>`:`<c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>`;
  const lbl=(s)=>s.labels?`<c:dLbls><c:numFmt formatCode="#,##0;(#,##0);;" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${s.lsz||700}" b="${s.lb?1:0}"><a:solidFill><a:srgbClr val="${s.lcol||"404040"}"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>${s.lpos?`<c:dLblPos val="${s.lpos}"/>`:""}<c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>`:"";
  const ser=(s,i)=>{const tx=`<c:tx><c:v>${xEsc(s.name)}</c:v></c:tx>`,val=`<c:val><c:numRef><c:f>${xEsc(s.ref)}</c:f>${numCache(s.cache,"#,##0")}</c:numRef></c:val>`;
    return s.type==="line"?`<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}${fillSp(s)}<c:marker><c:symbol val="none"/></c:marker>${lbl(s)}${cat}${val}<c:smooth val="0"/></c:ser>`
      :`<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}${fillSp(s)}<c:invertIfNegative val="0"/>${lbl(s)}${cat}${val}</c:ser>`};
  const bars=sp.ser.map((s,i)=>[s,i]).filter(([s])=>s.type!=="line"),lines=sp.ser.map((s,i)=>[s,i]).filter(([s])=>s.type==="line");
  const AX=`<c:axId val="5001"/><c:axId val="5002"/>`;
  let pa="";
  if(bars.length)pa+=`<c:barChart><c:barDir val="${sp.barDir||"col"}"/><c:grouping val="${sp.stacked?"stacked":"clustered"}"/><c:varyColors val="0"/>${bars.map(([s,i])=>ser(s,i)).join("")}<c:gapWidth val="${sp.gap||60}"/><c:overlap val="${sp.stacked||sp.overlap?100:0}"/>${AX}</c:barChart>`;
  if(lines.length)pa+=`<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${lines.map(([s,i])=>ser(s,i)).join("")}<c:marker val="1"/>${AX}</c:lineChart>`;
  const hb=sp.barDir==="bar";
  const catAx=`<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="${hb?"maxMin":"minMax"}"/></c:scaling><c:delete val="0"/><c:axPos val="${hb?"l":"b"}"/><c:numFmt formatCode="${xEsc(sp.cat.str?"General":(sp.cat.fmt||"d mmm"))}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
  const valAx=`<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${hb?"b":"l"}"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E7E7E7"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr><c:crossAx val="5001"/><c:crosses val="${hb?"max":"autoZero"}"/><c:crossBetween val="between"/></c:valAx>`;
  const title=`<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-GB" sz="1200" b="1"><a:solidFill><a:srgbClr val="${sp.tcol||"1F3864"}"/></a:solidFill></a:rPr><a:t>${xEsc(sp.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`;
  const leg=sp.legendDel?"":`<c:legend><c:legendPos val="b"/>${sp.ser.map((s,i)=>s.noLegend?`<c:legendEntry><c:idx val="${i}"/><c:delete val="1"/></c:legendEntry>`:"").join("")}<c:overlay val="0"/><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="800"/></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr></c:legend>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace ${NS}><c:roundedCorners val="0"/><c:chart>${title}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${pa}${catAx}${valAx}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:plotArea>${leg}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>`}
async function addCharts(z,specs){
  if(!specs.length)return;
  const wbx=await z.file("xl/workbook.xml").async("string"),wbr=await z.file("xl/_rels/workbook.xml.rels").async("string");
  const sheetPath=name=>{const m=[...wbx.matchAll(/<sheet [^>]*name="([^"]*)"[^>]*r:id="([^"]*)"/g)].find(x=>x[1]===xEsc(name));if(!m)return null;const t=[...wbr.matchAll(/<Relationship [^>]*>/g)].map(x=>x[0]).find(x=>x.includes(`Id="${m[2]}"`));const tg=t&&(t.match(/Target="([^"]*)"/)||[])[1];return tg?("xl/"+tg.replace(/^\/?xl\//,"")).replace(/^xl\/\.\.\//,""):null};
  let ct=await z.file("[Content_Types].xml").async("string");
  const used=k=>Object.keys(z.files).filter(f=>new RegExp("^xl/"+k+"s/"+k+"\\d+\\.xml$").test(f)).map(f=>+f.match(/(\d+)\.xml$/)[1]);
  let nc=Math.max(0,...used("chart")),nd=Math.max(0,...used("drawing"));
  const bySheet={};for(const s of specs)(bySheet[s.sheet]=bySheet[s.sheet]||[]).push(s);
  for(const sh in bySheet){const sp=sheetPath(sh);if(!sp||!z.file(sp))continue;let sx=await z.file(sp).async("string");if(/<drawing /.test(sx))continue;
    nd++;const dPath=`xl/drawings/drawing${nd}.xml`;let anchors="",drel="";
    bySheet[sh].forEach((s,k)=>{nc++;z.file(`xl/charts/chart${nc}.xml`,chXML(s));ct=ct.replace("</Types>",`<Override PartName="/xl/charts/chart${nc}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/></Types>`);
      drel+=`<Relationship Id="rId${k+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${nc}.xml"/>`;
      anchors+=`<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${s.from.c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${s.from.r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${s.to.c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${s.to.r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k+2}" name="Chart ${k+1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${k+1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`});
    z.file(dPath,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">${anchors}</xdr:wsDr>`);
    z.file(`xl/drawings/_rels/drawing${nd}.xml.rels`,`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drel}</Relationships>`);
    ct=ct.replace("</Types>",`<Override PartName="/${dPath}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`);
    const rp=sp.replace(/worksheets\/(sheet\d+\.xml)$/,"worksheets/_rels/$1.rels");let rx=z.file(rp)?await z.file(rp).async("string"):`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;
    const rid="rIdChX"+nd;rx=rx.replace("</Relationships>",`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${nd}.xml"/></Relationships>`);z.file(rp,rx);
    const tags=["<legacyDrawing","<legacyDrawingHF","<picture","<oleObjects","<controls","<webPublishItems","<tableParts","<extLst","</worksheet>"];let at=-1;for(const t of tags){const p=sx.indexOf(t);if(p>=0&&(at<0||p<at))at=p}
    sx=sx.slice(0,at)+`<drawing r:id="${rid}"/>`+sx.slice(at);z.file(sp,sx)}
  z.file("[Content_Types].xml",ct)}
function fixSheetXML(x){
  /* sheetPr children in schema order */
  x=x.replace(/<sheetPr([^>]*)>([\s\S]*?)<\/sheetPr>/,(m,a,b)=>{const g=t=>(b.match(new RegExp("<"+t+"[^>]*/>|<"+t+"[^>]*>[\\s\\S]*?</"+t+">"))||[""])[0];return `<sheetPr${a}>${g("tabColor")}${g("outlinePr")}${g("pageSetUpPr")}</sheetPr>`});
  if(!/outlineLevel="/.test(x.split("<sheetData")[1]||""))return x;
  /* outline: collapsed="1" only on the visible row just above a hidden detail block (summary rows above, summaryBelow=0) */
  x=x.replace(/ collapsed="1"/g,"");
  const rows=[...x.matchAll(/<row r="(\d+)"([^>]*)>/g)].map(m=>({r:+m[1],a:m[2],hid:/hidden="1"/.test(m[2]),lv:+((m[2].match(/outlineLevel="(\d+)"/)||[])[1]||0)}));
  let mx=0;const col=new Set();rows.forEach((w,i)=>{mx=Math.max(mx,w.lv);const nx=rows[i+1];if(!w.hid&&nx&&nx.r===w.r+1&&nx.hid&&nx.lv>w.lv)col.add(w.r)});
  x=x.replace(/<row r="(\d+)"([^>]*)>/g,(m,r,a)=>col.has(+r)?`<row r="${r}"${a} collapsed="1">`:m);
  x=x.replace(/(<sheetFormatPr[^>]*outlineLevelRow=")\d+(")/,"$1"+mx+"$2");
  return x}
