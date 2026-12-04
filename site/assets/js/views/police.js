/* Police view: indicators, year to date (live), crime mix, two totals and context. */
import {day, num, pct, ratio, share} from "../format.js";
import {infoBtn} from "../info.js";
import {lang, t, tn} from "../i18n/index.js";
import {S, ctx} from "../state.js";
import {L, button, change, chartFrame, columnChart, columns, curTab, esc, figureRow, gauge, notice, pageHeader, panel, pill, rankedBars, table, tabPanel, tabs} from "../ui.js";
import {O, ind} from "./shared.js";
import {cmp, enTag, link, note, section, srcCaption, stack, wrap} from "./ps-parts.js";

const CONTEXT_CATS=["Missing Person"];
/* Category names from the live feed: French by the fixed list, anything unknown stays English with the EN tag. */
function catName(name){
  if(lang==="en")return esc(name);
  const k="cat."+name,v=t(k);
  return v!==k?esc(v):`<span lang="en">${esc(name)}</span>${enTag()}`;
}
const distLabel=c=>/^\d+$/.test(c)?t("police.district",{n:c}):c;

export function vPolice(){
  const o=O(),year=ctx.LIVE?.sources?.ops?.data?.year||2026;
  const list=[["explore",t("police.tab.explore")],["ytd",t("police.tab.ytd",{year})],["mix",t("police.tab.mix")],["totals",t("police.tab.totals")]],cur=curTab("ps-police",list);
  const body=cur==="explore"?explore(o):cur==="ytd"?ytd():cur==="mix"?mix(o):totals(o);
  return wrap(pageHeader({title:t("view.ps-police.title"),agency:t("agency.ops"),bottom:t("view.ps-police.bottom"),source:t("police.source"),asOf:t("police.asOf",{date:day("2026-11-20T17:00:00Z")}),info:infoBtn("ps-police")})+tabs("ps-police",list)+tabPanel("ps-police",list,stack(body)));
}

function explore(o){
  const sel=ind(S.sel.ind||"total")||o.INDICATORS[3],r=ratio(sel.cy,sel.py);
  const rows=o.INDICATORS.map(x=>({selected:x.id===sel.id,cells:[`<button type="button" class="ps-rowbtn" data-ind="${esc(x.id)}" aria-pressed="${x.id===sel.id}">${esc(x.name)}</button>`,num(x.cy),num(x.py),cmp(ratio(x.cy,x.py),x.polarity)]}));
  const main=panel({title:t("police.ind.title"),body:`<p class="ui-caption ps-lead">${esc(t("police.ind.hint"))}</p>`+table([{label:t("police.col.indicator")},{label:t("police.col.cy"),num:true},{label:t("police.col.py"),num:true},{label:t("police.col.change"),num:true}],rows,{label:t("police.ind.title")})});
  const title=Math.abs(r)<0.0005?t("police.chart.same",{name:sel.name}):t(r>0?"police.chart.up":"police.chart.down",{name:sel.name,pct:pct(Math.abs(r))});
  const chart=chartFrame({title,sub:t("police.chart.sub"),label:t("police.chart.label",{title,cy:num(sel.cy),py:num(sel.py)}),
    chart:rankedBars([{label:t("police.col.cy"),v:sel.cy,accent:true},{label:"2024",v:sel.py}],{sort:false}),
    table:table([{label:t("police.col.year")},{label:t("police.col.count"),num:true}],[[esc(t("police.col.cy")),num(sel.cy)],["2024",num(sel.py)]]),source:t("police.chartSource")});
  const share_=sel.shareOf==="total-crime"?`<p class="ps-note">${esc(t("police.shareNote",{pct:share(sel.cy/o.POLICE_TOTAL),total:num(o.POLICE_TOTAL)}))}</p>`:"";
  const side=panel({title:sel.name,cls:"ps-side",body:`<p class="ui-caption">${esc(t("police.selected"))}</p>`
    +figureRow([{label:t("police.col.cy"),value:num(sel.cy),ctx:t("police.was",{n:num(sel.py)}),change:change(r,{polarity:sel.polarity,year:2024})}])
    +chart+`<p>${esc(sel.note)}</p><p class="ps-dim">${esc(sel.reading)}</p>${share_}`
    +(sel.polarity==="context"?`<p class="ui-caption">${esc(t("police.workload"))}</p>`:"")
    +`<div class="ps-actions">${button({label:t("police.cite"),attrs:{"data-ps":"cite","data-id":sel.id}})}</div>`});
  return`<div class="ps-split">`+columns([[8,main],[4,side]])+`</div>`;
}

function ytd(){
  const s=L("ops");
  if(!ctx.LIVE)return notice({text:t("err.liveNotConnected")});
  if(!s?.data)return notice({html:`<p><b>${esc(t("police.ytd.missing"))}</b> ${esc(t("police.ytd.missingHow"))} ${link(s?.page||"https://data.ottawapolice.ca",t("police.ytd.portalLink"))}</p>${s?.error?`<p class="ui-caption">${esc(t("police.ytd.lastError"))} <span lang="en">${esc(s.error)}</span></p>`:""}`});
  const d=s.data,prev=d.year-1,r=ratio(d.totalYtd,d.totalPrior);
  const cell=(label,x)=>({label,value:num(x.ytd),ctx:t("police.ytd.same",{year:prev,n:num(x.prior)}),change:change(ratio(x.ytd,x.prior),{polarity:"lower-better",year:prev})});
  const cells=[{label:t("police.ytd.total",{year:d.year}),value:num(d.totalYtd),ctx:t("police.ytd.same",{year:prev,n:num(d.totalPrior)}),change:change(r,{polarity:"lower-better",year:prev})}];
  if(d.shootings)cells.push(cell(t("police.ytd.shootings",{year:d.year}),d.shootings));
  if(d.hateCrimes)cells.push(cell(t("police.ytd.hate",{year:d.year}),d.hateCrimes));
  const head=`<div class="ps-sec-head"><h2>${esc(t("police.ytd.title",{year:d.year}))}</h2>${gauge(s,{compact:true})}</div><p class="ps-lead">${esc(t("police.ytd.intro",{date:day(d.asOf+"T17:00:00Z"),prev}))}</p>`;
  const tbl=panel({title:t("police.ytd.byCat"),body:table([{label:t("police.col.category")},{label:t("police.ytd.colYtd",{year:d.year}),num:true},{label:t("police.ytd.colSame",{year:prev}),num:true},{label:t("police.col.change"),num:true}],
    d.rows.map(x=>[catName(x.category),num(x.ytd),num(x.prior),x.prior?cmp(ratio(x.ytd,x.prior),CONTEXT_CATS.includes(x.category)?"context":"lower-better"):esc(t("police.new"))]),{label:t("police.ytd.byCat")})});
  let dist="";
  if(d.districts?.length){
    const rows=d.districts.map(x=>({label:distLabel(x.category),v:x.ytd,tick:x.prior,txt:`${num(x.ytd)}, ${x.prior?pct(ratio(x.ytd,x.prior),{signed:true}):t("police.new")}`}));
    const top=[...rows].sort((a,b)=>b.v-a.v)[0];
    const title=t("police.dist.title",{name:top.label,year:d.year});
    dist=panel({title:t("police.dist.panel"),info:infoBtn("ops-district"),body:chartFrame({title,sub:t("police.dist.sub",{year:d.year}),label:title+": "+rows.map(x=>x.label+" "+num(x.v)).join(", "),
      chart:`<div class="ps-ranks-wide">${rankedBars(rows)}</div><p class="ui-caption ps-legend">${esc(t("police.dist.legend",{year:d.year,prev}))}</p>`,
      table:table([{label:t("police.col.district")},{label:t("police.ytd.colYtd",{year:d.year}),num:true},{label:t("police.ytd.colSame",{year:prev}),num:true},{label:t("police.col.change"),num:true}],d.districts.map(x=>[esc(distLabel(x.category)),num(x.ytd),num(x.prior),x.prior?cmp(ratio(x.ytd,x.prior),"lower-better"):esc(t("police.new"))])),
      source:t("police.ytd.source")})});
  }
  return`<div class="ps-block">${head}</div>`+figureRow(cells)+tbl+dist+note(t("police.ytd.note"))+`<p class="ui-caption ps-src">${esc(t("ps.sourceLine",{src:t("police.ytd.source")}))} ${link(s.page,t("ps.openSource"))}</p>`;
}

function mix(o){
  const rows=o.INDICATORS.filter(x=>x.shareOf).sort((a,b)=>b.cy-a.cy),tot=o.POLICE_TOTAL;
  const theft=ind("theft"),title=t("police.mix.title",{name:theft.name,pct:share(theft.cy/tot)});
  return panel({title:t("police.mix.panel"),body:chartFrame({title,sub:t("police.mix.sub",{total:num(tot)}),label:title,
    chart:rankedBars(rows.map(x=>({label:x.name,v:x.cy})),{total:tot}),
    table:table([{label:t("police.col.category")},{label:t("police.col.count"),num:true},{label:t("police.col.share"),num:true}],rows.map(x=>[esc(x.name),num(x.cy),share(x.cy/tot)])),source:t("police.chartSource")})
    +`<p class="ps-note">${esc(t("police.mix.note",{name:theft.name,pct:share(theft.cy/tot)}))}</p>`});
}

function totals(o){
  const sc=o.STATCAN,y5=o.Y2025.statcan,e9=o.Y2025.e911;
  const fig=figureRow([{label:t("police.tot.portal"),value:num(o.POLICE_TOTAL),ctx:t("police.tot.portalCtx",{prior:num(o.POLICE_TOTAL_PRIOR)})},{label:t("police.tot.annual"),value:num(o.ANNUAL_OFFENCES),ctx:t("police.tot.annualCtx")},{label:t("police.tot.calls"),value:num(o.ANNUAL_CALLS),ctx:t("police.tot.callsCtx",{rate:pct(sc.clearance/100)})}]);
  const csiRows=[{label:t("police.csi.ottawa25"),v:y5.ottawaCsi,accent:true},{label:t("police.csi.ottawa24"),v:sc.ottawaCsi},{label:t("police.csi.toronto"),v:y5.torontoCsi},{label:t("police.csi.ontario"),v:y5.ontarioCsi},{label:t("police.csi.canada"),v:y5.canadaCsi}];
  const csiTitle=t(y5.ottawaCsiChange<0?"police.csi.titleDown":"police.csi.titleUp",{pct:pct(Math.abs(y5.ottawaCsiChange)/100)});
  const csi=panel({title:t("police.csi.panel"),info:infoBtn("csi"),body:chartFrame({title:csiTitle,sub:t("police.csi.sub"),label:csiTitle+": "+csiRows.map(r=>r.label+" "+num(r.v)).join(", "),
    chart:rankedBars(csiRows),table:table([{label:t("police.col.place")},{label:t("police.csi.col"),num:true}],csiRows.map(r=>[esc(r.label),num(r.v)])),source:t("police.csi.source")})
    +`<p class="ps-note">${esc(t(y5.ottawaRateChange<0?"police.csi.textDown":"police.csi.textUp",{rateChange:pct(Math.abs(y5.ottawaRateChange)/100),rate:num(y5.ottawaRate),canada:num(y5.canadaRate),ops:num(sc.opsCsi)}))}</p>`});
  const missed=e9.answered6s<e9.target;
  const e911=section(t("police.e911.title"),figureRow([{label:t("police.e911.calls"),value:num(e9.calls),ctx:t("police.e911.callsCtx",{n:num(e9.calls2023)}),change:change(ratio(e9.calls,e9.calls2024),{polarity:"context",year:2024})},
    {label:t("police.e911.answered"),value:pct(e9.answered6s/100),ctx:t(missed?"police.e911.missedCtx":"police.e911.metCtx",{target:pct(e9.target/100),n:num(e9.missedYears)}),change:pill(missed?"missed":"met")}])+`<p class="ps-dim">${esc(t("police.e911.who"))}</p>`,{info:infoBtn("e911")});
  return fig+`<p class="ps-note">${esc(t("police.tot.note",{a:num(o.POLICE_TOTAL),b:num(o.ANNUAL_OFFENCES)}))}</p>`+csi+e911+srcCaption(y5)+srcCaption(e9);
}
