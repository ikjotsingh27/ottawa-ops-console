/* Live conditions view: weather, border crossings and City road incidents. */
import {clock, num, temp, wait} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {infoBtn} from "../info.js";
import {S, ctx} from "../state.js";
import {L, chartFrame, chip, columns, esc, figureRow, gauge, icon, pageHeader, panel, rankedBars, sparkline, table} from "../ui.js";
import {asOfText, feedNotice, liveBanner, srcLine} from "./conditions-parts.js";

const PRI={HIGH:"high",MEDIUM:"medium",LOW:"low"};
const SEVICON={high:"tri",medium:"dot",low:"hollow"};
const sevWord=s=>`<span class="ui-sev is-${s}">${icon(SEVICON[s])}${esc(t("sev."+s))}</span>`;
const isNum=v=>typeof v==="number"&&!Number.isNaN(v);

/* ---------- text pulled from the feeds, one place per section ---------- */
function weatherText(wd){
  const cur=wd.current||{};
  return{
    alerts:(wd.alerts||[]).map(a=>({title:a.title||"",summary:String(a.summary||"").slice(0,260),link:a.link||""})),
    temperature:cur.temperature?temp(cur.temperature):"",
    condition:String(cur.title||"").replace(/[,:]?\s*[-−+]?\d+(?:[.,]\d+)?\s*°\s*C\s*$/i,"").trim(),
    pairs:[["humidity",cur.humidity],["wind",cur.wind],["visibility",cur.visibility],["aqhi",cur.aqhi]].filter(p=>p[1]),
    observed:cur.updated||"",
    forecast:(wd.forecast||[]).slice(0,4).map(x=>{const i=String(x).indexOf(": ");return i>0?[x.slice(0,i),x.slice(i+2)]:["",String(x)]}),
  };
}
function incidentText(e){
  return{
    title:e.headline||e.sub||t("cond.roads.incident"),
    facts:[e.main,e.cross1&&t("cond.roads.at",{x:e.cross1}),e.area,e.closure].filter(Boolean),
    message:e.message?String(e.message).slice(0,180):"",
  };
}
/* CBSA gives "2026-12-02 20:50 AST": keep its zone, show the time in the page's style. */
function stamp(s){const m=String(s||"").match(/(\d{2}):(\d{2})\s*([A-Za-z]{2,5})?/);return m?t("cond.border.stamp",{h:m[1],m:m[2],tz:m[3]||""}).trim():String(s||"")}

/* ---------- panels ---------- */
function weatherPanel(){
  const s=L("weather"),wd=s?.data;let body;
  if(!wd)body=`<p class="ui-small">${esc(t("cond.weather.none"))}</p>`;
  else{
    const w=weatherText(wd);
    const alerts=w.alerts.length?w.alerts.map(a=>`<div class="cv-alert"><div class="cv-alert-head"><span class="ui-pill is-warn">${icon("alert")}${esc(t("state.alert"))}</span><b>${esc(a.title)}</b></div>${a.summary?`<p class="ui-small">${esc(a.summary)}</p>`:""}${a.link?`<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(t("cond.alert.read"))}</a>`:""}</div>`).join(""):`<p class="cv-clear">${icon("check")}${esc(t("cond.alert.none"))}</p>`;
    const cur=w.temperature||w.condition?`<div class="cv-now"><span class="cv-temp">${esc(w.temperature)}</span><span class="cv-cond">${esc(w.condition)}</span></div>`:"";
    const pairs=w.pairs.length?`<dl class="cv-kv">${w.pairs.map(([k,v])=>`<div><dt>${esc(t("cond.weather."+k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`:"";
    const obs=w.observed?`<p class="ui-caption">${esc(t("cond.weather.observed",{time:clock(w.observed)}))}</p>`:"";
    const fc=w.forecast.length?`<h3 class="cv-h3">${esc(t("cond.weather.forecast"))}</h3><dl class="cv-fc">${w.forecast.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`:"";
    body=`${alerts}${cur}${pairs}${obs}${fc}`;
  }
  return panel({title:t("cond.weather.title"),info:infoBtn("live-weather"),gauge:gauge(s,{compact:true}),body:`<div class="cv-body">${feedNotice("weather")}${body}${srcLine("weather")}</div>`});
}
function borderPanel(){
  const s=L("border"),bd=s?.data,all=bd?.crossings||[];
  const local=all.filter(c=>c.local);
  const hist=ctx.HIST?.border||[];
  const head=[{label:t("cond.border.crossing")},{label:t("cond.border.travellers"),num:true},{label:t("cond.border.commercial"),num:true},{label:t("cond.border.trend")},{label:t("cond.border.updated")}];
  const rows=local.map(c=>[`<b>${esc(c.name)}</b>`,esc(wait(c.travellers)),esc(wait(c.commercial)),sparkline(hist.map(h=>h.w?.[c.name]).map(v=>isNum(v)?v:null)),esc(stamp(c.updated))]);
  const busiest=all.filter(c=>isNum(c.travellers)).sort((a,b)=>b.travellers-a.travellers).slice(0,5);
  let rank="";
  if(busiest.length){
    const top=busiest[0],title=top.travellers?t("cond.rank.title",{name:top.name,wait:wait(top.travellers)}):t("cond.rank.titleNone");
    rank=`<h3 class="cv-h3">${esc(t("cond.rank.h"))}</h3>${chartFrame({title,sub:t("cond.rank.sub"),label:t("cond.rank.aria",{title,n:busiest.length}),chart:rankedBars(busiest.map(c=>({label:c.name,v:c.travellers,txt:wait(c.travellers)}))),table:table([{label:t("cond.border.crossing")},{label:t("cond.rank.col"),num:true}],busiest.map(c=>[esc(c.name),esc(wait(c.travellers))]),{stack:false,label:title}),source:t("cond.rank.source")})}`;
  }
  const body=local.length?`<div class="cv-scroll">${table(head,rows,{label:t("cond.border.title")})}</div>`:`<p class="ui-small">${esc(t("cond.border.none"))}</p>`;
  return panel({title:t("cond.border.title"),info:infoBtn("live-border"),gauge:gauge(s,{compact:true}),body:`<div class="cv-body"><p class="ui-small cv-sub">${esc(t("cond.border.sub"))}</p>${feedNotice("border")}${body}${rank}${srcLine("border")}</div>`});
}
function roadsPanel(){
  const s=L("traffic"),td=s?.data,tp=S.sel.tpri||"all";let body;
  if(!td)body=`<p class="ui-small">${esc(t("cond.roads.nodata"))}</p>`;
  else{
    const c=td.counts||{},list=(td.incidents||[]).filter(e=>tp==="all"||e.priority===tp),shown=list.slice(0,15);
    const figs=figureRow([
      {label:t("cond.roads.incidents"),value:num(c.incidents??0),ctx:t("cond.roads.incidentsCtx")},
      {label:t("cond.roads.high"),value:num(c.highPriority??0),ctx:t("cond.roads.highCtx")},
      {label:t("cond.roads.construction"),value:num(c.construction??0),ctx:t("cond.roads.constructionCtx")},
      {label:t("cond.roads.special"),value:num(c.special??0),ctx:t("cond.roads.specialCtx")},
    ]);
    const chips=`<div class="ui-chips-row" role="group" aria-label="${esc(t("cond.roads.filter"))}">${["all","HIGH","MEDIUM","LOW"].map(x=>chip({label:x==="all"?t("cond.roads.all"):t("sev."+PRI[x]),pressed:tp===x,attrs:{"data-tpri":x}})).join("")}</div>`;
    const rows=shown.map(e=>{const x=incidentText(e),p=PRI[e.priority]||"low";return`<li class="cv-inc"><div><span class="ui-row-title">${esc(x.title)}</span>${x.facts.length?`<span class="ui-row-facts">${x.facts.map(f=>`<span>${esc(f)}</span>`).join("")}</span>`:""}${x.message?`<span class="ui-caption">${esc(x.message)}</span>`:""}</div>${sevWord(p)}</li>`}).join("");
    const more=list.length>shown.length?`<p class="ui-caption">${esc(t("cond.roads.showing",{shown:num(shown.length),total:num(list.length)}))}</p>`:"";
    body=`${figs}${chips}${rows?`<ul class="cv-incs">${rows}</ul>${more}`:`<p class="ui-small">${esc(t(tp==="all"?"cond.roads.noneAll":"cond.roads.none"))}</p>`}`;
  }
  return panel({title:t("cond.roads.title"),info:infoBtn("live-traffic"),gauge:gauge(s,{compact:true}),body:`<div class="cv-body">${feedNotice("traffic")}${body}${srcLine("traffic")}</div>`});
}

export function vLive(){
  const head=(bottom,asOf)=>pageHeader({title:t("nav.ps-live"),bottom,source:t("cond.sources"),asOf,info:infoBtn("ps-live")});
  if(!ctx.LIVE)return`<div class="cv-stack">${head(t("cond.b.noData"))}${liveBanner()}</div>`;
  const wd=L("weather")?.data,bd=L("border")?.data,td=L("traffic")?.data,parts=[];
  if(wd)parts.push(wd.alerts?.length?tn("cond.b.alerts",wd.alerts.length):t("cond.b.alertsNone"));
  const waits=(bd?.crossings||[]).filter(c=>c.local&&isNum(c.travellers)).map(c=>c.travellers);
  if(waits.length)parts.push(t("cond.b.border",{wait:wait(Math.max(...waits))}));
  if(td)parts.push(td.counts?.highPriority?tn("cond.b.roads",td.counts.highPriority):t("cond.b.roadsNone"));
  return`<div class="cv-stack">${head(parts.join(" ")||t("cond.b.noData"),asOfText())}${liveBanner()}${columns([[6,weatherPanel()],[6,borderPanel()],[12,roadsPanel()]])}</div>`;
}
