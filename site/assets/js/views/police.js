/* Police: reported crime this year on a map (the explorer), then the 2025 indicators, the crime mix, severity and 9-1-1, and how to read places. */
import {day, num, pct, ratio, share} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {hourGrid, hourName, line, weekStart, weekday, yearBars} from "../charts.js";
import {legend, placeName, placeOf, seg, wardMap, wardName, zoomSeg} from "../map.js";
import {CAT_COUNT, CITY_ONLY, changeOf, count, slice} from "../police-data.js";
import {Q, S, ctx} from "../state.js";
import {button, change, chartFrame, columns, curTab, esc, figureRow, notice, pageHeader, panel, pill, rankedBars, table, tabPanel, tabs} from "../ui.js";
import {O, ind} from "./shared.js";
import {cmp, link, section, srcCaption, stack, wrap} from "./ps-parts.js";
import {placeTab} from "./place.js";

const PORTAL="https://data.ottawapolice.ca";
export function vPolice(){
  const o=O(),list=[["map",t("police.tab.map")],["explore",t("police.tab.explore")],["mix",t("police.tab.mix")],["totals",t("police.tab.totals")],["place",t("police.tab.place")]],cur=curTab("ps-police",list);
  const x=cur==="map"&&ctx.POLICE&&ctx.WARDS?pick():null;
  const body=cur==="explore"?explore(o):cur==="mix"?mix(o):cur==="totals"?totals(o):cur==="place"?placeTab():x?explorer(x):notice({html:`<p>${esc(t("police.missing"))} ${link(PORTAL,t("police.portalLink"))}</p>`});
  const head=x?{bottom:x.lede,note:t("police.caution")}:cur==="place"?{bottom:t("place.bottom"),source:t("place.source")}:{bottom:t("view.ps-police.bottom"),source:t("police.source"),asOf:t("police.asOf")};
  return wrap(pageHeader({title:t("view.ps-police.title"),...head,info:infoBtn("ps-police")})+tabs("ps-police",list)+tabPanel("ps-police",list,stack(body)));
}

/* ---- the explorer ---- */
const int=(v,max)=>{const n=Number(v);return v!=null&&Number.isInteger(n)&&n>=0&&n<=max?n:null};
const asOf=()=>day(ctx.POLICE.asOf+"T17:00:00Z");
/* The filters in the link, the numbers for them and the sentence that sums them up. */
function pick(){
  const q=Q("ps-police"),p=ctx.POLICE,cat=int(q.cat,CAT_COUNT-1),ward=int(q.ward,24)||null,s=slice(p,p.history,{cat,ward}),w=s.cityOnly?null:ward;
  const name=cat==null?t("crime.all"):t("cat."+cat),v={name:w?t("crime.in",{name,ward:wardName(w)}):name,now:num(s.now),was:num(s.was),date:asOf(),prev:p.year-1,pct:s.change==null?"":pct(Math.abs(s.change))};
  const lede=t(s.change==null?"crime.few":Math.abs(s.change)<.005?"crime.same":s.change>0?"crime.up":"crime.down",v);
  return{p,cat,ward:w,s,name:v.name,lede,mode:q.map==="change"?"change":"count",zoom:q.zoom==="centre"?"centre":"city",all:q.all==="1",at:placeOf(q.at||""),cityOnly:s.cityOnly};
}
const dash=(now,was)=>{const r=changeOf(now,was);return r==null?`<span class="ui-caption">${esc(t("police.few"))}</span>`:cmp(r,"lower-better")};
function explorer(x){
  const {p,cat,ward,s,mode,zoom}=x,yr=p.year,prev=yr-1,ids=Object.keys(ctx.WARDS).map(Number);
  const opt=(v,l,on)=>`<option value="${v}"${on?" selected":""}>${esc(l)}</option>`;
  const byName=ids.map(n=>[n,wardName(n)]).sort((a,b)=>a[1].localeCompare(b[1]));
  const filters=`<div class="px-bar"><div class="ui-field"><label class="ui-label" for="f-cat">${esc(t("crime.offence"))}</label><select class="ui-input" id="f-cat" data-q="cat">${opt("",t("crime.allOffences"),cat==null)}${Array.from({length:CAT_COUNT},(_,i)=>opt(i,t("cat."+i),i===cat)).join("")}</select></div>
   <div class="ui-field"><label class="ui-label" for="f-ward">${esc(t("crime.ward"))}</label><select class="ui-input" id="f-ward" data-q="ward"${x.cityOnly?" disabled":""}>${opt("",t("crime.city"),!ward)}${byName.map(([n,l])=>opt(n,l,n===ward)).join("")}</select></div>
   ${cat!=null||ward?`<a class="ui-link px-clear" href="#ps-police" data-go="ps-police">${esc(t("crime.clear"))}</a>`:""}
   <p class="px-tot"><span><b>${num(s.now)}</b> ${esc(t("crime.toDate",{year:yr}))}</span><span><b>${num(s.was)}</b> ${esc(t("crime.sameDays",{year:prev}))}</span></p></div>`;
  /* Names people use, such as Nepean, are not wards. This says which wards to read. */
  const at=x.at?`<div class="mc"><div><b>${esc(placeName(x.at))}</b><span>${esc(t(x.at.w.length>1?"map.inWards":"map.inWard"))}</span><span class="ui-wrap">${x.at.w.map(n=>`<button type="button" class="ui-chip" data-ward="${n}" aria-pressed="${n===ward}">${esc(wardName(n))}</button>`).join("")}</span></div></div>`:"";
  const map=x.cityOnly?panel({title:t("crime.mapTitle"),body:`<p>${esc(t("crime.cityOnly"))}</p>`}):panel({theme:"dark",cls:"px-map",body:`<div class="mp-head">${seg(t("map.shows"),[["count",t("map.count")],["change",t("map.change")]],mode,v=>`data-set="map:${v==="count"?"":v}"`)}${zoomSeg(zoom)}</div>${wardMap({mode,cat,ward,zoom,wards:x.at?.w})}${at}${legend(mode,cat)}<p class="ui-caption">${esc(t("map.howWard"))} ${esc(t("map.credit"))}</p>`});
  const rows=ids.map(n=>({n,now:count(p,"now",cat,n),was:count(p,"was",cat,n)})).sort((a,b)=>b.now-a.now),mx=rows[0].now||1,shown=x.all?rows:rows.slice(0,innerWidth<720?6:12);
  if(ward&&!shown.some(r=>r.n===ward))shown.push(rows.find(r=>r.n===ward));
  const list=panel({title:t("crime.byWard"),body:`<p class="ui-caption">${esc(t("crime.counts"))}</p><div class="wl">${shown.map(r=>`<button type="button" id="wr-${r.n}" data-ward="${r.n}" aria-pressed="${r.n===ward}"><span>${esc(wardName(r.n))}</span><span class="wl-b" data-w="${(r.now/mx*100).toFixed(1)}"></span><span class="wl-n">${num(r.now)}</span><span class="wl-c">${changeOf(r.now,r.was)==null?esc(t("police.fewShort")):esc(pct(changeOf(r.now,r.was),{signed:true}))}</span></button>`).join("")}</div>
   ${x.all||rows.length<=shown.length?`<button type="button" class="ui-link" data-set="all:">${esc(t("crime.fewerWards"))}</button>`:`<button type="button" class="ui-link" id="wr-all" data-set="all:1">${esc(t("crime.allWards"))}</button>`}`});
  const wk=t("crime.weekLabel",{name:x.name,year:yr,prev});
  const weeks=panel({title:t("crime.perWeek"),body:chartFrame({svg:line(s.weeksNow,s.weeksWas,{year:yr,big:true,label:wk}),table:table([{label:t("crime.week")},{label:String(yr),num:true},{label:String(prev),num:true}],s.weeksWas.map((v,i)=>[esc(weekStart(yr,i)),s.weeksNow[i]==null?"":num(s.weeksNow[i]),num(v)]),{stack:false,label:wk})})});
  let hi=[0,0,-1];s.hours.forEach((r,d)=>r.forEach((v,h)=>{if(v>hi[2])hi=[d,h,v]}));
  const hl=t("crime.hourLabel",{day:weekday(hi[0]),hour:hourName(hi[1])});
  const hours=panel({title:t("crime.when"),body:chartFrame({svg:hourGrid(s.hours,{label:hl}),sub:hl,source:t(ward?"crime.whenNoteWard":"crime.whenNote",{year:yr}),table:table([{label:t("crime.hour")},...[0,1,2,3,4,5,6].map(d=>({label:weekday(d),num:true}))],Array.from({length:24},(_,h)=>[esc(hourName(h)),...s.hours.map(r=>num(r[h]))]),{stack:false,label:hl})})});
  const off=Array.from({length:CAT_COUNT},(_,i)=>({i,now:count(p,"now",i,CITY_ONLY.includes(i)?null:ward),was:count(p,"was",i,CITY_ONLY.includes(i)?null:ward)})).sort((a,b)=>b.now-a.now);
  const offT=ward?t("crime.byOffenceIn",{ward:wardName(ward)}):t("crime.byOffence");
  const offences=panel({title:offT,body:`<div class="cv-scroll px-off">${table([{label:t("crime.offence")},{label:t("crime.toDate",{year:yr}),num:true},{label:t("crime.sameDays",{year:prev}),num:true},{label:t("police.col.change"),num:true}],off.map(r=>({selected:r.i===cat,cells:[`<button type="button" class="ps-rowbtn" data-set="cat:${r.i===cat?"":r.i}" aria-pressed="${r.i===cat}">${esc(t("cat."+r.i))}</button>${CITY_ONLY.includes(r.i)&&ward?` <span class="ui-caption">${esc(t("crime.wholeCity"))}</span>`:""}`,num(r.now),num(r.was),dash(r.now,r.was)]})),{stack:false,label:offT})}</div>`});
  const yrs=s.years,yt=yrs.length?t("crime.yearsLabel",{name:x.name,a:yrs[0][0],b:yrs.at(-1)[0],na:num(yrs[0][1]),nb:num(yrs.at(-1)[1])}):"";
  const years=yrs.length?panel({title:t("crime.years"),body:chartFrame({svg:yearBars(yrs,{label:yt,h:190}),sub:yt,table:table([{label:t("police.col.year")},{label:t("police.col.count"),num:true}],yrs.map(([y,v])=>[esc(y),num(v)]),{stack:false,label:yt}),source:t("crime.yearsNote")})}):"";
  return filters+columns([[7,map],[5,list],[7,weeks],[5,hours],[7,offences],[5,years]])
    +`<p class="ui-caption ps-src">${esc(t("ps.sourceLine",{src:t("crime.source",{date:asOf()})}))} ${esc(t("police.licence"))} ${link(PORTAL,t("ps.openSource"))}</p>`;
}

/* ---- 2025 indicators ---- */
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
