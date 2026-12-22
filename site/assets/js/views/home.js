/* Home: the dark band with one sentence, four readings and the ward map, then what changed, the lab story and short tours. */
import {age, clock, day, num, pct, temp, wait} from "../format.js";
import {liveWarnings} from "../feeds/weather.js";
import {t, tn} from "../i18n/index.js";
import {infoBtn} from "../info.js";
import {card as mapCard, legend, seg, wardMap, wardName, zoomSeg} from "../map.js";
import {biggestMove, slice} from "../police-data.js";
import {line, target, yearBars} from "../charts.js";
import {P, Q, S, ctx, labCounts} from "../state.js";
import {L, SEVS, button, chip, esc, icon, notice, sevBadge, sparkline} from "../ui.js";
import {statusLine} from "./status.js";
import {story} from "./story.js";
import {O, enIf, feed, localCrossings, sentence} from "./shared.js";

const asOfDay=()=>day(ctx.POLICE.asOf+"T17:00:00Z");
/* The latest year in the annual reports. */
const reportYear=()=>Number(O().PARA.levelZero.at(-1).year);
const minutesOf=c=>typeof c.travellers==="number"?c.travellers:null;

function status(){
  const w=feed("weather"),r=feed("traffic"),b=localCrossings().filter(c=>minutesOf(c)!=null);
  return statusLine({warnings:w?.data?w.data.warnings||[]:null,border:b.length?b:null,roads:r?.data?r.data.events||[]:null});
}
/* One reading. Each opens a side panel with the detail. */
function reading(id,label,value,unit,text,graph=""){
  return`<button type="button" class="rd${graph?" has-graph":""}" id="rd-${id}" data-panel="${id}" aria-haspopup="dialog"><b>${esc(label)}</b><span><span class="rd-v">${value==null?esc(t("home.noData")):esc(value)}${unit&&value!=null?` <small>${esc(unit)}</small>`:""}</span><span class="rd-x">${text}</span></span>${graph}${icon("chev")}</button>`;
}
function readings(){
  const w=feed("weather"),wd=w?.data,r=feed("traffic")?.data,k=L("kev")?.data,b=localCrossings().filter(c=>minutesOf(c)!=null),top=[...b].sort((x,y)=>y.travellers-x.travellers)[0];
  const hist=(ctx.HIST?.border||[]).map(h=>top?h.w?.[top.key]:null).map(v=>typeof v==="number"?v:null);
  const warn=liveWarnings(wd?.warnings);
  return`<div class="rds">`
    +reading("weather",t("home.weather"),wd?.temp!=null?temp(wd.temp):null,"",wd?enIf(esc([sentence(wd.condition),wd.wind&&t("home.wind",{wind:wd.wind})].filter(Boolean).join(", ")),w.en)+(warn.length?` <span class="is-warn">${icon("alert")}${esc(tn("home.warnings",warn.length))}</span>`:""):"")
    +reading("border",t("home.border"),top?wait(top.travellers):null,"",top?esc(top.travellers?t("home.border.ctx",{name:top.name}):tn("home.border.clear",b.length)):"",top&&hist.filter(v=>v!=null).length>1?sparkline(hist):"")
    +reading("roads",t("home.roads"),r?num(r.counts.incidents):null,r?tn("home.roads.unit",r.counts.incidents):"",r?esc(t("home.roads.ctx",{construction:num(r.counts.construction),high:num(r.counts.highPriority)})):"")
    +reading("cyber",t("home.cyber"),typeof k?.added7==="number"?num(k.added7):null,k?tn("home.cyber.unit",k.added7):"",k?esc(t("home.cyber.ctx")):"")
    +`</div>`;
}
const MODES=()=>[["roads",t("map.roads")],["count",t("map.crime")],["change",t("map.change")]];
/* What was tapped on the map: a road event, or a ward with its numbers and the way to more. */
function tapped(events){
  const e=S.sel.ev&&events.find(x=>x.headline===S.sel.ev),w=S.sel.mw;
  if(e)return mapCard(e.headline,esc([t("cond.roads.kind."+e.kind),e.priority==="HIGH"?t("map.high"):"",e.closure].filter(Boolean).join(", ")),`<button type="button" class="ui-link" data-panel="roads" aria-haspopup="dialog">${esc(t("map.allRoads"))}</button>`);
  if(!w||!ctx.WARDS[w])return"";
  const p=ctx.POLICE,s=p&&slice(p,null,{ward:+w}),q="ward="+w;
  return mapCard(wardName(w),s?esc(t(s.change==null?"map.wardNowFew":"map.wardNow",{n:num(s.now),date:asOfDay(),change:s.change==null?"":pct(s.change,{signed:true}),prev:p.year-1})):"",p?`<a href="#ps-police?${q}" data-go="ps-police" data-q="${q}">${esc(t("map.openWard"))}</a>`:"");
}
function mapBlock(){
  if(!ctx.WARDS)return"";
  const q=Q("home"),mode=ctx.POLICE&&["count","change"].includes(q.map)?q.map:"roads",zoom=q.zoom==="centre"?"centre":"city",ev=feed("traffic")?.data?.events||[];
  const cap=mode==="roads"?tn("map.capRoads",ev.filter(e=>e.x!=null).length):t(mode==="count"?"map.capCount":"map.capChange",{date:asOfDay(),year:ctx.POLICE.year,prev:ctx.POLICE.year-1});
  return`<div class="mp"><div class="mp-head">${seg(t("map.shows"),ctx.POLICE?MODES():MODES().slice(0,1),mode,v=>`data-set="map:${v==="roads"?"":v}"`)}${zoomSeg(zoom)}</div>${wardMap({mode,zoom,events:ev,ward:+S.sel.mw||null})}${tapped(ev)}${legend(mode)}<p class="ui-caption">${esc(cap)} ${esc(t("map.how"))} ${esc(t("map.credit"))}</p></div>`;
}
function wall(){
  const s=status(),live=ctx.LIVE?.generatedAt||L("weather")?.fetchedAt,mark=s.level==="watch"?icon("alert"):"";
  const say=s.alerts.length?`${s.alerts.map(a=>`<span class="say-a">${mark}${esc(a)}</span>`).join(" ")}${s.calm?` <span class="say-c">${esc(s.calm)}</span>`:""}`:`<span class="${s.level==="none"?"say-c":""}">${esc(s.calm)}</span>`;
  const newest=Math.max(...Object.values(ctx.LIVE?.sources||{}).map(x=>Date.parse(x.fetchedAt)||0),0),now=new Date();
  return`<section class="wall" data-theme="dark"><div class="in"><div class="wall-l"><div class="ui-h1-line"><h1 tabindex="-1">${esc(t("view.home.title"))}</h1>${infoBtn("home")}</div>
    <p class="say">${say}</p>
    <p class="wall-when"><span>${esc(day(now))}, ${esc(clock(now))}</span>${newest?`<span>${esc(t("home.checked",{age:age(new Date(newest).toISOString())}))}</span>`:""}${live?`<button type="button" class="ui-link" data-act="copy-sitrep">${esc(t("home.copySitrep"))}</button>`:""}</p>
    ${ctx.LIVE?"":notice({text:t("home.live.missing")})}${readings()}</div>${mapBlock()}</div></section>`;
}

/* ---- what changed ---- */
const card=(href,go,q,title,svg,cap)=>`<a class="cg" href="${href}" data-go="${go}"${q?` data-q="${q}"`:""}><h3>${esc(title)}</h3>${svg}<span class="ui-caption">${esc(cap)}</span></a>`;
function crimeCard(cat){
  const p=ctx.POLICE,s=slice(p,null,{cat}),name=cat==null?t("crime.all"):t("cat."+cat);
  const title=t(Math.abs(s.change)<.005?"home.chg.same":s.change>0?"home.chg.up":"home.chg.down",{name,pct:pct(Math.abs(s.change)),year:p.year});
  const cap=t("home.chg.cap",{now:num(s.now),was:num(s.was),date:asOfDay(),prev:p.year-1});
  return card("#ps-police"+(cat==null?"":"?cat="+cat),"ps-police",cat==null?"":"cat="+cat,title,line(s.weeksNow,s.weeksWas,{year:p.year,label:title}),cap);
}
function changed(){
  const o=O(),lz=o.PARA.levelZero,y=o.Y2025.para,yr=reportYear(),down=ctx.POLICE&&(biggestMove(ctx.POLICE,-1)||biggestMove(ctx.POLICE,1)),cards=[];
  if(ctx.POLICE){cards.push(crimeCard(null));if(down)cards.push(crimeCard(down.cat))}
  const lzT=t("home.chg.lz",{n:num(lz.at(-1).minutes),year:yr});
  cards.push(card("#ps-para","ps-para","",lzT,yearBars(lz.map(r=>[r.year,r.minutes]),{label:lzT+": "+lz.map(r=>r.year+", "+num(r.minutes)).join("; ")}),t("home.chg.lzCap")));
  const tT=t(y.ctas1<y.ctas1Target?"home.chg.missed":"home.chg.met",{pct:pct(y.ctas1/100)});
  cards.push(card("#ps-para","ps-para","",tT,target([[yr-1,y.ctas1Prior],[yr,y.ctas1]],y.ctas1Target,{label:tT}),t("home.chg.ctasCap")));
  return`<section class="in sec"><div class="sec-head"><h2>${esc(t("home.chg.title"))}</h2><span class="ui-small">${esc(t("home.chg.sub"))}</span></div><div class="cgs">${cards.join("")}</div>${ctx.POLICE?`<p class="ui-caption">${esc(t("police.caution"))}</p>`:""}</section>`;
}

/* ---- the lab ---- */
function lab(){
  const c=labCounts();
  const bar=SEVS.map(s=>c.all[s]?`<span class="is-${s}" style="flex-grow:${c.all[s]}" aria-hidden="true">${c.all[s]}</span>`:"").join("");
  return`<section class="in sec"><div class="sec-head"><h2>${esc(t("story.title",{n:c.modules}))}</h2><span class="ui-small">${esc(t("story.sub"))}</span></div><div class="two"><div class="ui-panel">${story()}</div>
   <div class="ui-panel"><h3>${esc(t("home.lab.title",{n:c.total}))}</h3><div class="sv">${bar}</div><p class="sv-k">${SEVS.map(s=>`<span>${sevBadge(s)} <span class="ui-sr">${c.all[s]}</span></span>`).join("")}</p>
    <p>${esc(t("home.lab.text",{n:c.modules}))} ${esc(t("home.lab.open",{open:num(c.open),total:num(c.total)}))}</p>
    <div class="ui-actions">${button({label:t("home.soc.open"),kind:"primary",href:"#soc-queue",attrs:{"data-go":"soc-queue"}})}${button({label:t("nav.soc-modules"),href:"#soc-modules",attrs:{"data-go":"soc-modules"}})}</div></div></div></section>`;
}

/* ---- short tours, one for each kind of reader ---- */
const TOURS={
  em:[["ps-live"],["ps-para"],["ps-fire"],["ps-sources","live"]],
  board:[["ps-police"],["ps-police","explore"],["ps-brief"],["ps-sources","cav"]],
  para:[["ps-para"],["ps-fire"],["ps-live"]],
  ciso:[["soc-feed"],["soc-queue"],["soc-overview"],["soc-m11"]],
  hire:[["ps-sources"],["ps-live"],["soc-m5","tool"],["ps-brief"]],
};
function tours(){
  const r=TOURS[P.role]?P.role:null,f=O().Y2025.fire,vars={pct:pct(Math.round((f.calls-f.callsPrior)/f.callsPrior*100)/100),modules:labCounts().modules,year:ctx.POLICE?.year??""};
  const chips=Object.keys(TOURS).map(k=>chip({label:t(`role.${k}.label`),pressed:r===k,attrs:{"data-role":r===k?"":k,id:"role-"+k}})).join("");
  return`<section class="in sec"><div class="sec-head"><h2>${esc(t("home.roles.title"))}</h2><span class="ui-small">${esc(r?t(`role.${r}.why`):t("home.roles.pick"))}</span></div><div class="ui-wrap">${chips}</div>${r?`<ol class="hm-steps" aria-label="${esc(t("home.roles.pathLabel",{role:t(`role.${r}.label`)}))}">${TOURS[r].map(([v,tab],i)=>`<li><a class="hm-step" href="#${v}${tab?"/"+tab:""}" data-go="${v}"${tab?` data-gotab="${tab}"`:""}><b>${esc(t(`role.${r}.${i}.t`,vars))}</b><span>${esc(t(`role.${r}.${i}.d`,vars))}</span></a></li>`).join("")}</ol>`:""}</section>`;
}
export const vHome=()=>wall()+changed()+lab()+tours();

/* The text behind "Copy as a situation report", in the page language. */
export function sitrep(){
  const now=new Date(),w=feed("weather")?.data,r=feed("traffic")?.data,k=L("kev")?.data,c=feed("cyber")?.data,b=localCrossings(),y=O().Y2025,p=ctx.POLICE;
  const out=[t("home.sitrep.head",{time:`${day(now)}, ${clock(now)}`,age:age(ctx.LIVE?.generatedAt)})];
  if(w)out.push(t("home.sitrep.weather",{alerts:liveWarnings(w.warnings).map(a=>a.title).join("; ")||t("home.sitrep.noAlerts")})+(w.temp!=null?" "+t("home.sitrep.now",{cond:`${w.condition}, ${temp(w.temp)}`}):""));
  if(b.length)out.push(t("home.sitrep.border",{list:b.map(x=>`${x.name} ${wait(x.travellers)}`).join("; ")}));
  if(r)out.push(t("home.sitrep.roads",{a:tn("home.sitrep.incidents",r.counts.incidents),b:t("home.sitrep.high",{n:r.counts.highPriority}),c:tn("home.sitrep.construction",r.counts.construction)}));
  if(k)out.push(tn("home.sitrep.cyber",k.added7)+(c?.items?.[0]?" "+t("home.sitrep.cyberLatest",{title:c.items[0].title}):""));
  if(p){const s=slice(p,null,{});out.push(t("home.sitrep.police",{now:num(s.now),was:num(s.was),date:asOfDay(),prev:p.year-1}))}
  out.push(t("home.sitrep.context",{lz:num(y.para.levelZero),year:reportYear(),ctas1:num(y.para.ctas1),target:num(y.para.ctas1Target),fire:num(y.fire.incidents),csi:num(y.statcan.ottawaCsi)}));
  return out.join("\n");
}
