/* Cyber overview (the break-in in order, open work, triage times) and the list of 13 modules. */
import {clock, day, num, share, wait} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {infoBtn} from "../info.js";
import {critOpen, openCount} from "../shell.js";
import {P, ctx, statusOf} from "../state.js";
import {SEVS, button, chartFrame, columns, esc, figureRow, findingRow, icon, linkify, meterList, pageHeader, panel, rankedBars, sevBadge, table} from "../ui.js";
import {story} from "./story.js";
import {incidentTimeline} from "./so-parts.js";

const median=a=>a.length?a[Math.floor(a.length/2)]:null;
const mins=(a,b)=>(Date.parse(a)-Date.parse(b))/60000;
/* Median times, in minutes, from the saved triage states. */
function triageStats(){
  const st=Object.entries(P.states);
  const res=st.filter(([,v])=>v.status==="resolved"&&v.first&&v.ts?.resolved).map(([,v])=>mins(v.ts.resolved,v.first)).filter(x=>x>=0).sort((a,b)=>a-b);
  const ack=st.filter(([,v])=>v.ts?.acknowledged&&v.first).map(([,v])=>mins(v.ts.acknowledged,v.first)).filter(x=>x>=0).sort((a,b)=>a-b);
  return{med:median(res),mta:median(ack),closed:ctx.ITEMS.filter(i=>statusOf(i.k)==="resolved").length};
}
const dur=m=>wait(Math.max(1,Math.round(m)));
const heading=(title,info)=>`<div class="so-head"><h2>${esc(title)}</h2>${info||""}</div>`;

function triageSection(){
  const {med,mta,closed}=triageStats(),total=ctx.ITEMS.length;
  const cells=[{label:t("so.triage.closure"),value:share(total?closed/total:0),ctx:t("so.triage.closureCtx",{closed:num(closed),total:num(total)})}];
  if(mta!=null)cells.push({label:t("so.triage.ack"),value:dur(mta),ctx:t("so.triage.ackCtx")});
  if(med!=null)cells.push({label:t("so.triage.resolve"),value:dur(med),ctx:t("so.triage.resolveCtx")});
  const msg=mta==null&&med==null?t("so.triage.empty"):med==null?t("so.triage.noResolve"):"";
  return`<section class="so-sec">${heading(t("so.triage.title"),infoBtn("triage-metrics"))}${figureRow(cells)}${msg?`<p class="so-empty">${icon("half")}${esc(msg)}</p>`:""}</section>`;
}
/* Open findings by severity, and the worst ones to start with. */
function openPanel(){
  const rows=SEVS.map(s=>{const all=ctx.ITEMS.filter(i=>i.sev===s),o=all.filter(i=>statusOf(i.k)==="open").length;return{label:t("ui.openOf",{open:num(o),total:num(all.length)}),v:all.length?o/all.length:0,sev:s,right:sevBadge(s)}});
  const worst=ctx.ITEMS.filter(i=>i.sev==="critical"&&statusOf(i.k)==="open").slice(0,3);
  return panel({title:t("home.soc.bySev"),body:`${meterList(rows)}${worst.length?`<h3 class="so-cat">${esc(t("so.start"))}</h3><div class="ui-rows">${worst.map(i=>findingRow(i)).join("")}</div>`:""}<div class="ui-actions">${button({label:t("home.soc.open"),kind:"primary",href:"#soc-queue",attrs:{"data-go":"soc-queue"}})}</div>`});
}
export function vModules(){
  const cats=[...new Set(ctx.D.soc.map(m=>m.cat))];
  const body=cats.map(c=>`<h2 class="so-cat">${esc(c)}</h2><ul class="so-mods">${ctx.D.soc.filter(m=>m.cat===c).map(m=>{
    const n=m.items.length,o=openCount(m.num),cr=critOpen(m.num);
    return`<li><a class="so-mod" href="#soc-m${m.num}" data-go="soc-m${m.num}"><span class="so-num" aria-hidden="true">${m.num}</span><span class="ui-sr">${esc(t("drawer.module",{n:m.num}))}: </span><span class="so-mod-text"><span class="ui-row-title">${esc(m.title)}</span><span class="so-mod-desc">${esc(m.desc)}</span></span><span class="so-stats"><span>${esc(tn("so.mod.findings",n))}</span><span class="${cr?"so-crit":""}">${cr?icon("diamond"):""}${esc(tn("so.mod.crit",cr))}</span><span>${esc(tn("so.mod.open",o))}</span></span></a></li>`}).join("")}</ul>`).join("");
  return`<div class="so-stack">${pageHeader({title:t("nav.soc-modules"),bottom:t("so.mod.bottom",{n:num(ctx.D.soc.length),total:num(ctx.ITEMS.length)}),note:t("so.lab"),info:infoBtn("module")})}${panel({body})}</div>`;
}
function attackPanel(){
  const tactics={};ctx.ITEMS.forEach(i=>tactics[i.tactic]=(tactics[i.tactic]||0)+1);
  const tr=Object.entries(tactics).sort((a,b)=>b[1]-a[1]).slice(0,10),total=ctx.ITEMS.length;
  const k=Math.min(3,tr.length),topN=tr.slice(0,k).reduce((s,x)=>s+x[1],0);
  const title=t("so.attack.title",{k:num(k),share:share(total?topN/total:0)});
  const chart=chartFrame({title,sub:t("so.attack.sub"),label:t("so.attack.aria",{title,n:num(tr.length)}),chart:`<div lang="en">${rankedBars(tr.map(([l,v])=>({label:l,v})))}</div>`,table:`<div lang="en">${table([{label:t("so.attack.tactic")},{label:t("so.attack.findings"),num:true}],tr.map(([l,v])=>[esc(l),num(v)]),{stack:false,label:title})}</div>`,source:t("so.attack.source")});
  return panel({title:t("so.attack.title2"),body:chart});
}
function incidentPanel(){
  const inv=ctx.BYCODE["INV-07"];
  return panel({title:t("so.inc.title"),body:`<p class="ui-small so-sub">${esc(t("so.inc.sub"))} ${inv?linkify("INV-07"):""}</p>${inv?`<div class="so-scroll" tabindex="0" role="region" aria-label="${esc(t("so.inc.title"))}">${incidentTimeline([inv])}</div>`:""}`});
}
function activityPanel(){
  const rows=P.activity.slice(0,8).map(a=>`<li><span class="ui-mono so-when">${esc(day(a.t))}, ${esc(clock(a.t))}</span><span>${esc(a.summary)}</span></li>`).join("");
  return panel({title:t("so.act.title"),actions:P.activity.length?button({label:t("so.act.clear"),kind:"quiet",attrs:{"data-act":"clear-act"}}):"",body:rows?`<ul class="so-act">${rows}</ul>`:`<p class="ui-small">${esc(t("so.act.none"))}</p>`});
}

export function vSocOverview(){
  const openN=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length,crit=ctx.ITEMS.filter(i=>i.sev==="critical").length;
  return`<div class="so-stack">${pageHeader({title:t("nav.soc-overview"),bottom:t("so.bottom",{total:num(ctx.ITEMS.length),crit:num(crit),open:num(openN)}),note:t("so.lab"),info:infoBtn("soc-overview")})}
  ${columns([[6,panel({title:t("so.storyTitle"),body:story()})],[6,openPanel()]])}${triageSection()}${columns([[6,attackPanel()],[6,incidentPanel()]])}${activityPanel()}</div>`;
}
