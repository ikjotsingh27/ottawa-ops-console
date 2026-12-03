/* Small UI helpers: DOM and escaping, toast and copy, tabs, chart bars and columns, KPI tiles, finding rows, cross reference links, freshness tags, source lines, sparkline, mobile table labels. */
import {ICONS, glyph} from "./icons.js";
import {freshness} from "./freshness.js";
import {age, ageMin, ago, clock, day, fmt, num, pct, share} from "./format.js";
import {t, tn} from "./i18n/index.js";
import {MODSHORT} from "./routes.js";
import {S, ctx, statusOf} from "./state.js";

export function labelStackCells(root=document){for(const c of root.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}
/* ---------- helpers ---------- */
export const $=s=>document.querySelector(s);
export const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export const SEVS=["critical","high","medium","low"];export const SW={critical:4,high:3,medium:2,low:1};
export const sevTag=s=>`<span class="sev ${s}">${s}</span>`;
export function legacyTabs(view,list){const cur=S.tab[view]||list[0][0];return{cur,html:`<div class="tabs" role="tablist">${list.map(([id,l])=>`<button role="tab" data-tab="${id}" aria-selected="${id===cur}">${esc(l)}</button>`).join("")}</div>`}}
/* ---------- shared chart pieces ---------- */
export const bars=(rows,color)=>{const max=Math.max(...rows.map(r=>r.v))||1;return`<div class="bars">${rows.map(r=>`<div class="bar"><span>${esc(r.label)}</span><span class="t"><i style="width:${Math.max(r.v/max*100,1.5)}%;background:${r.color||color||"var(--dusk)"}"></i></span><span class="num">${r.txt??fmt(r.v)}</span></div>`).join("")}</div>`};
export const cols=(rows,max)=>{max=max||Math.max(...rows.map(r=>r.v));return`<div class="cols" role="img" aria-label="${esc(rows.map(r=>r.label+": "+fmt(r.v)).join(", "))}">${rows.map(r=>`<div class="c"><b>${fmt(r.v)}</b><i style="height:${Math.max(r.v/max*100,1.2)}%;background:${r.color||"var(--dusk)"}"></i></div>`).join("")}</div><div class="colx">${rows.map(r=>`<span>${esc(r.label)}</span>`).join("")}</div>`};
export const kpi=(v,k,d,cls="")=>`<div class="card kpi"><div class="v ${cls}">${v}</div><div class="k">${k}</div>${d?`<div class="d">${d}</div>`:""}</div>`;
/* ============ CYBER DEFENCE ============ */
export function itemRow(i){const st=statusOf(i.k);return`<button class="it" data-open="${i.k}"><span class="dot ${i.sev}" aria-hidden="true"></span><span><span class="nm">${esc(i.code)} · ${esc(i.title)}</span><span class="meta" style="display:block">${esc(MODSHORT[i.num])} · ${esc(i.tech)} · ${esc(i.tactic)} · <span class="${i.sev}">${i.sev}</span></span></span><span class="st ${st}">${st}</span></button>`}
export function linkify(s){return esc(s).replace(ctx.CODE_RE,c=>ctx.BYCODE[c]?`<button type="button" class="ref ui-ref" data-open="${ctx.BYCODE[c].k}">${c}</button>`:c)}
export const IOC_RE=/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\b|\b[0-9a-f]{4}…[0-9a-f]{4}\b|\b[\w-]+\.(?:docm|exe|dat|dll|ps1)\b|\b(?:[a-z0-9-]+\.)+(?:example|onion)\b/gi;
export function iocsOf(i){const set=new Set();for(const m of (i.title+"\n"+i.ev).match(IOC_RE)||[])if(!/^\d+\.\d+$/.test(m))set.add(m);return[...set].slice(0,10)}
const freshCls=src=>{if(!src||!src.fetchedAt)return"";const m=ageMin(src.fetchedAt);return !src.ok&&m>180?"bad":m<=150?"ok":m<=360?"warn":"bad"};
export const L=id=>ctx.LIVE?.sources?.[id]||null;
export function freshTag(id){const s=L(id);if(!s)return`<span class="fresh"><i></i>Not connected</span>`;return`<span class="fresh" title="${esc(s.error||"")}"><i class="${freshCls(s)}"></i>${s.ok?"Updated "+ago(s.fetchedAt):s.fetchedAt?"Feed down, showing data from "+ago(s.fetchedAt):"Feed down"} · <a href="${esc(s.page)}" target="_blank" rel="noopener">source</a></span>`}
export const srcLine=o=>o&&o.src?`<p class="faint" style="font-size:12.5px;margin-top:10px">Source: ${esc(o.src)}. <a href="${esc(o.url)}" target="_blank" rel="noopener">Read it</a></p>`:"";
export function spark(name){const pts=(ctx.HIST?.border||[]).slice(-24).map(s=>s.w?.[name]).map(v=>typeof v==="number"?v:null);if(pts.filter(v=>v!=null).length<2)return`<span class="faint" style="font-size:12px">building history</span>`;const max=Math.max(5,...pts.filter(v=>v!=null));const W=120,H=28;const xy=pts.map((v,i)=>v==null?null:`${(i/(pts.length-1)*W).toFixed(1)},${(H-2-(v/max)*(H-4)).toFixed(1)}`).filter(Boolean).join(" ");return`<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Wait time trend, last ${pts.length} checks, max ${max} minutes"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="1.6"/></svg>`}

/* ====================================================================================
   Component helpers (blueprint Components section). Each returns an HTML string except
   toast, copy, applyVars and tabKeys. All classes start with ui-. No style attributes:
   widths, heights and fills go in data-w, data-h, data-fill, data-t and data-n, and
   applyVars(root) turns them into CSS custom properties after render().
   ==================================================================================== */
export {glyph};
const attrs=o=>Object.entries(o||{}).filter(([k,v])=>v!=null&&v!==false&&/^[a-z][\w:-]*$/i.test(k)).map(([k,v])=>v===true?` ${k}`:` ${k}="${esc(v)}"`).join("");
const cx=(...a)=>a.filter(Boolean).join(" ");
export const icon=(name,cls)=>`<span class="${cx("ui-ic",cls)}">${ICONS[name]||""}</span>`;
export function applyVars(root=document){
  for(const el of root.querySelectorAll("[data-w],[data-h],[data-fill],[data-t],[data-n]")){
    const d=el.dataset,set=(k,v)=>el.style.setProperty(k,v);
    if(d.w!=null)set("--w",d.w+"%");if(d.h!=null)set("--h",d.h+"%");if(d.fill!=null)set("--fill",d.fill+"%");if(d.t!=null)set("--t",d.t+"%");if(d.n!=null)set("--n",d.n);
  }
}
const pctOf=(v,max)=>Math.max(0,Math.min(100,max?v/max*100:0)).toFixed(1);

/* ---- status ---- */
const PILLS={fresh:["ok","check"],met:["ok","check"],resolved:["ok","check"],relief:["ok","check"],ageing:["caution","half"],watch:["caution","half"],acknowledged:["caution","half"],advisory:["caution","half"],stale:["warn","alert"],missed:["warn","alert"],failed:["warn","alert"],alert:["warn","alert"],open:["","hollow"],signal:["","dot"],inLab:["","check"]};
export function pill(state,label){const [tone,ic]=PILLS[state]||["","hollow"];return`<span class="${cx("ui-pill",tone&&"is-"+tone)}">${icon(ic)}${esc(label??t("state."+state))}</span>`}
const SEVICON={critical:"diamond",high:"tri",medium:"dot",low:"hollow"};
export function sevBadge(sev,label){return`<span class="ui-sev is-${esc(sev)}">${icon(SEVICON[sev]||"hollow")}${esc(label??t("sev."+sev))}</span>`}
/* Data-age gauge. source: a live.json source or null. opts: {compact, fillIn, now}. */
export function gauge(source,{compact=false,fillIn=false,now=Date.now()}={}){
  const f=freshness(source,now);let state=f.state,text,detail;
  if(!source||!source.fetchedAt){text=t("gauge.none");detail=t("gauge.detailNone")}
  else{
    const a=age(f.fetchedAt,now);
    text=source.ok?t("gauge.updated",{age:a}):t("gauge.down",{age:a});
    detail=t("gauge.detail",{time:clock(f.fetchedAt),date:day(f.fetchedAt),next:clock(f.nextDue)});
  }
  const fill=f.ageMin==null?0:Math.max(0,1-f.ageMin/360)*100;
  const ic={fresh:"check",ageing:"half",stale:"alert"}[state];
  return`<span class="${cx("ui-gauge","is-"+state,compact&&"is-compact",fillIn&&"is-fill-in")}" title="${esc(detail)}"><span class="ui-gauge-track"><span class="ui-gauge-fill" data-fill="${fill.toFixed(1)}"></span></span><span class="ui-gauge-text">${icon(ic)}${esc(text)}</span><span class="ui-sr">${esc(detail)}</span></span>`;
}

/* ---- content ---- */
export function infoButton(key,title){return`<button class="ui-info" data-info="${esc(key)}" aria-label="${esc(t("ui.aboutSection",{title}))}" aria-expanded="false">${ICONS.info}</button>`}
/* o: {title, agency, bottom, source, asOf, info (button html)}. */
export function pageHeader(o){
  const prov=[o.source&&["ui.source",o.source],o.asOf&&["ui.asOf",o.asOf]].filter(Boolean);
  return`<header class="ui-page-head"><div class="ui-h1-line"><h1 tabindex="-1">${esc(o.title)}</h1>${o.info||""}</div>${o.agency?`<p class="ui-agency">${esc(o.agency)}</p>`:""}${o.bottom?`<div class="ui-bottom"><div class="ui-bottom-label">${esc(t("ui.bottomLine"))}</div><p class="ui-bottom-text">${esc(o.bottom)}</p></div>`:""}${prov.length?`<dl class="ui-prov">${prov.map(([k,v])=>`<div><dt>${esc(t(k))}:</dt> <dd>${esc(v)}</dd></div>`).join("")}</dl>`:""}</header>`;
}
/* o: {title, level=2, info, gauge, actions, body (html), cls}. */
export function panel(o){
  const lvl=o.level||2,head=o.title||o.actions||o.gauge?`<div class="ui-panel-head"><div class="ui-panel-title">${o.title?`<h${lvl}>${esc(o.title)}</h${lvl}>`:""}${o.info||""}</div><div class="ui-panel-actions">${o.gauge||""}${o.actions||""}</div></div>`:"";
  return`<section class="${cx("ui-panel",o.cls)}">${head}${o.body||""}</section>`;
}
/* Change line: only coloured when polarity is "lower-better". */
export function change(ratio,{polarity="context",year}={}){
  if(ratio==null||Number.isNaN(ratio))return"";
  if(Math.abs(ratio)<0.0005)return`<span class="ui-change">${esc(t("ui.changeSame",{year}))}</span>`;
  const up=ratio>0,words=t(up?"ui.changeUp":"ui.changeDown",{pct:pct(Math.abs(ratio)),year});
  const tone=polarity==="lower-better"?(up?"is-bad":"is-good"):"";
  return`<span class="${cx("ui-change",tone)}">${icon(up?"up":"down")}${esc(words)}</span>`;
}
/* cells: [{label, value, ctx, change (html), gauge (html)}]; opts.board for the large Home figures. */
export function figureRow(cells,{board=false}={}){
  const n=Math.min(Math.max(cells.length,1),4);
  return`<div class="ui-figures" data-n="${n}">${cells.map(c=>`<div class="${cx("ui-figure",board&&"is-board")}"><span class="ui-figure-label">${esc(c.label)}</span><span class="ui-figure-value">${esc(c.value)}</span>${c.ctx?`<span class="ui-figure-ctx">${esc(c.ctx)}</span>`:""}${c.change||""}${c.gauge||""}</div>`).join("")}</div>`;
}
/* it: a finding from ctx.ITEMS. The whole row is one button. */
export function findingRow(it){
  const st=statusOf(it.k);
  return`<button class="ui-row" data-open="${esc(it.k)}"><span class="ui-sev is-${esc(it.sev)}">${icon(SEVICON[it.sev]||"hollow")}<span class="ui-sr">${esc(t("sev."+it.sev))}</span></span><span><span class="ui-row-title">${esc(it.title)}</span><span class="ui-row-facts"><span class="ui-mono">${esc(it.code)}</span><span class="ui-mono" lang="en">${esc(it.tech)}</span><span lang="en">${esc(it.tactic)}</span><span>${esc(MODSHORT[it.num]||"")}</span></span></span>${pill(st)}</button>`;
}
/* head: [{label, num}], rows: [[cell html] | {cells, selected}], o: {stack=true, label}. Cell html is trusted: escape it first. */
export function table(head,rows,{stack=true,label,stackAlways=false}={}){
  return`<table class="${cx("ui-table",stack&&(head.length>3||stackAlways)&&"is-stack")}"${label?` aria-label="${esc(label)}"`:""}><thead><tr>${head.map(h=>`<th scope="col"${h.num?' class="is-num"':""}>${esc(h.label)}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>{const cells=Array.isArray(r)?r:r.cells;return`<tr${r.selected?' aria-selected="true"':""}${attrs(r.attrs)}>${cells.map((c,i)=>`<td${head[i]?.num?' class="is-num"':""} data-l="${esc(head[i]?.label||"")}">${c}</td>`).join("")}</tr>`}).join("")}</tbody></table>`;
}
/* o: {text} or {html}; optional action (html). One sentence on what is missing, one on what to do. */
export function notice(o){return`<div class="ui-notice" role="note">${icon("alert")}<div>${o.html??`<p>${esc(o.text)}</p>`}${o.action||""}</div></div>`}
export function columns(items){return`<div class="ui-grid">${items.map(([span,html])=>`<div class="ui-span-${span}">${html}</div>`).join("")}</div>`}

/* ---- controls ---- */
/* o: {label, kind: "primary"|"quiet"|undefined, attrs: {"data-act": "..."}, href, icon, cls} */
export function button(o){
  const c=cx("ui-btn",o.kind&&"is-"+o.kind,o.cls),inner=`${o.icon?icon(o.icon):""}${esc(o.label)}`;
  return o.href?`<a class="${c}" href="${esc(o.href)}"${attrs(o.attrs)}>${inner}</a>`:`<button type="button" class="${c}"${attrs(o.attrs)}>${inner}</button>`;
}
export function chip(o){return`<button type="button" class="ui-chip" aria-pressed="${!!o.pressed}"${attrs(o.attrs)}>${o.pressed?icon("check"):""}${esc(o.label)}</button>`}
export const curTab=(view,list)=>{const c=S.tab[view];return list.some(x=>x[0]===c)?c:list[0][0]};
/* list: [[id, label]]. Pair with tabPanel(view, id, html). Arrow keys: see tabKeys(), wired in app.js. */
export function tabs(view,list){
  const cur=curTab(view,list);
  return`<div class="ui-tabs" role="tablist">${list.map(([id,l])=>`<button type="button" class="ui-tab" role="tab" id="tab-${esc(view)}-${esc(id)}" data-tab="${esc(id)}" aria-selected="${id===cur}" aria-controls="tabp-${esc(view)}" tabindex="${id===cur?0:-1}">${esc(l)}</button>`).join("")}</div>`;
}
export const tabPanel=(view,list,html)=>{const cur=curTab(view,list);return`<div role="tabpanel" id="tabp-${esc(view)}" aria-labelledby="tab-${esc(view)}-${esc(cur)}" tabindex="0">${html}</div>`};
/* keydown handler for tabs: Left, Right, Home, End move focus and select (selecting re-renders, so focus is restored by id). */
export function tabKeys(e){
  const tab=e.target.closest?.('[role="tab"]');if(!tab||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return false;
  const all=[...tab.parentElement.querySelectorAll('[role="tab"]')],i=all.indexOf(tab);
  const j=e.key==="Home"?0:e.key==="End"?all.length-1:(i+(e.key==="ArrowRight"?1:-1)+all.length)%all.length;
  /* Selecting re-renders the view, so find the new tab again: by id, else by its place (tab lists without ids). */
  e.preventDefault();const id=all[j].id,li=[...document.querySelectorAll('[role="tablist"]')].indexOf(tab.parentElement);all[j].click();
  (id&&document.getElementById(id)||document.querySelectorAll('[role="tablist"]')[li]?.querySelectorAll('[role="tab"]')[j])?.focus();return true;
}

/* ---- charts ---- */
/* Wrapper: title states the finding, sub gives the unit, source line, a "Show as table" toggle. chartHtml gets role=img; tableHtml is a real table. */
export function chartFrame(o){
  return`<figure class="ui-chart" data-chart><div class="ui-chart-title">${esc(o.title)}</div>${o.sub?`<div class="ui-chart-sub">${esc(o.sub)}</div>`:""}<div data-chart-view><div role="img" aria-label="${esc(o.label||o.title)}">${o.chart}</div></div>${o.table?`<div data-chart-table hidden>${o.table}</div>`:""}${o.source?`<figcaption class="ui-caption">${esc(o.source)}</figcaption>`:""}${o.table?`<button type="button" class="ui-btn is-quiet" data-chart-toggle aria-pressed="false">${esc(t("ui.showTable"))}</button>`:""}</figure>`;
}
export function toggleChart(btn){const f=btn.closest("[data-chart]");const on=btn.getAttribute("aria-pressed")!=="true";btn.setAttribute("aria-pressed",String(on));btn.textContent=t(on?"ui.showChart":"ui.showTable");f.querySelector("[data-chart-view]").hidden=on;f.querySelector("[data-chart-table]").hidden=!on}
/* Columns, one per year. rows: [{label, v}]. The latest (or opts.accent index) is accent; only it and the highest print their value. */
export function columnChart(rows,{accent=rows.length-1,max}={}){
  const m=max||Math.max(...rows.map(r=>r.v))||1,hi=rows.reduce((b,r,i)=>r.v>rows[b].v?i:b,0);
  return`<div class="ui-cols">${rows.map((r,i)=>`<div class="${cx("ui-col",i===accent&&"is-accent")}" data-h="${pctOf(r.v,m)}" title="${esc(r.label+": "+(r.txt??num(r.v)))}">${i===accent||i===hi?`<span class="ui-col-val">${esc(r.txt??num(r.v))}</span>`:""}</div>`).join("")}</div><div class="ui-col-axis">${rows.map(r=>`<span>${esc(r.label)}</span>`).join("")}</div>`;
}
/* Ranked horizontal bars, largest first (sorted here). rows: [{label, v, txt, accent, tick (same scale as v)}]. opts.total adds the share. */
export function rankedBars(rows,{total,sort=true}={}){
  const list=sort?[...rows].sort((a,b)=>b.v-a.v):rows,m=Math.max(...list.map(r=>Math.max(r.v,r.tick||0)))||1;
  return`<div class="ui-ranks">${list.map(r=>{const txt=r.txt??(total?`${num(r.v)}, ${share(r.v/total)}`:num(r.v));return`<div class="ui-rank" title="${esc(r.label+": "+txt)}"><span>${esc(r.label)}</span><span class="ui-rank-bar"><span class="${cx("ui-rank-fill",r.accent&&"is-accent")}" data-w="${pctOf(r.v,m)}"></span>${r.tick!=null?`<span class="ui-rank-tick" data-t="${pctOf(r.tick,m)}"></span>`:""}</span><span class="ui-rank-val">${esc(txt)}</span></div>`}).join("")}</div>`;
}
/* One row per target or severity. rows: [{label, v (0..1 fill), tick (0..1), sev, right (html: a pill or severity badge)}]. */
export function meterList(rows){
  return`<div class="ui-meters">${rows.map(r=>`<div class="ui-meter"><span>${esc(r.label)}</span><span class="ui-meter-track"><span class="${cx("ui-meter-fill",r.sev&&"is-"+r.sev)}" data-w="${(Math.max(0,Math.min(1,r.v))*100).toFixed(1)}"></span>${r.tick!=null?`<span class="ui-meter-tick" data-t="${(r.tick*100).toFixed(1)}"></span>`:""}</span><span>${r.right||""}</span></div>`).join("")}</div>`;
}
/* values: numbers or null. 120 by 28, 2 px line, dot on the latest point. */
export function sparkline(values,{label}={}){
  const pts=values.map(v=>typeof v==="number"?v:null),ok=pts.filter(v=>v!=null);
  if(ok.length<2)return`<span class="ui-caption">${esc(t("ui.noHistory"))}</span>`;
  const W=120,H=28,mx=Math.max(5,...ok),mn=Math.min(...ok);
  const xy=pts.map((v,i)=>v==null?null:[i/(pts.length-1)*(W-6)+1,H-3-(v/mx)*(H-6)]).filter(Boolean);
  const d=xy.map((p,i)=>(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1)).join(" "),last=xy[xy.length-1];
  const aria=label||t("ui.sparkLabel",{n:ok.length,min:num(mn),max:num(Math.max(...ok))});
  return`<svg class="ui-spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}"><path d="${d}"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3"/></svg>`;
}

/* ---- overlays and actions ---- */
/* Keeps Tab inside an open overlay. Call from a keydown handler; returns true when it handled the key. */
export function trapTab(e,root){
  if(e.key!=="Tab"||!root)return false;
  const f=[...root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(x=>x.tabIndex>=0&&x.getClientRects().length);
  const a=document.activeElement;
  if(!f.length){e.preventDefault();return true}
  if(!root.contains(a)||(e.shiftKey&&a===f[0])){e.preventDefault();f[e.shiftKey?f.length-1:0].focus();return true}
  if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus();return true}
  return false;
}
let toastT;
export function toast(msg){
  let el=document.getElementById("ui-toast");
  if(!el){el=document.createElement("div");el.id="ui-toast";el.className="ui-toast";el.setAttribute("role","status");document.body.appendChild(el)}
  el.textContent=msg;el.classList.add("is-on");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("is-on"),2600);
}
export async function copy(text,label){try{await navigator.clipboard.writeText(text);toast(label||t("toast.copied"))}catch{toast(t("err.copyBlocked"))}}
