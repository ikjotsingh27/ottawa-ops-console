/* SOC overview view and triage metrics. */
import {clock, day, num, share, wait} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {infoBtn} from "../info.js";
import {critOpen, openCount} from "../shell.js";
import {P, ctx, statusOf} from "../state.js";
import {button, chartFrame, columns, esc, figureRow, icon, linkify, pageHeader, panel, rankedBars, table} from "../ui.js";
import {incidentTimeline} from "./so-parts.js";

const median=a=>a.length?a[Math.floor(a.length/2)]:null;
const mins=(a,b)=>(Date.parse(a)-Date.parse(b))/60000;
/* Median times, in minutes, from the saved triage states (same maths as before). */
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
function findingsSection(openN,ack,res,crit){
  return`<section class="so-sec">${heading(t("so.find.title"))}${figureRow([
    {label:t("so.find.total"),value:num(ctx.ITEMS.length),ctx:t("so.find.totalCtx")},
    {label:t("so.find.critical"),value:num(crit),ctx:t("so.find.criticalCtx")},
    {label:t("so.find.open"),value:num(openN),ctx:t("so.find.openCtx")},
    {label:t("so.find.resolved"),value:num(res),ctx:t("so.find.resolvedCtx",{n:num(ack)})},
  ])}</section>`;
}
function modulesPanel(){
  const cats=[...new Set(ctx.D.soc.map(m=>m.cat))];
  const body=cats.map(c=>`<h3 class="so-cat">${esc(c)}</h3><ul class="so-mods">${ctx.D.soc.filter(m=>m.cat===c).map(m=>{
    const n=m.items.length,o=openCount(m.num),cr=critOpen(m.num);
    return`<li><button type="button" class="so-mod" data-go="soc-m${m.num}"><span class="so-num" aria-hidden="true">${m.num}</span><span class="ui-sr">${esc(t("drawer.module",{n:m.num}))}: </span><span class="so-mod-text"><span class="ui-row-title">${esc(m.title)}</span><span class="so-mod-desc">${esc(m.desc)}</span></span><span class="so-stats"><span>${esc(tn("so.mod.findings",n))}</span><span class="${cr?"so-crit":""}">${cr?icon("diamond"):""}${esc(tn("so.mod.crit",cr))}</span><span>${esc(tn("so.mod.open",o))}</span></span></button></li>`}).join("")}</ul>`).join("");
  return panel({title:t("so.mod.title"),body:`<p class="so-story">${esc(t("so.story"))}</p>${body}`});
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
  const openN=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length,ack=ctx.ITEMS.filter(i=>statusOf(i.k)==="acknowledged").length,res=ctx.ITEMS.length-openN-ack;
  const crit=ctx.ITEMS.filter(i=>i.sev==="critical").length;
  return`<div class="so-stack">${pageHeader({title:t("nav.soc-overview"),bottom:t("so.bottom",{total:num(ctx.ITEMS.length),crit:num(crit),open:num(openN)}),source:t("so.source"),asOf:t("so.asOf",{date:day(new Date("2026-11-20T12:00:00Z"))}),info:infoBtn("soc-overview")})}
  ${triageSection()}${findingsSection(openN,ack,res,crit)}${modulesPanel()}${columns([[6,attackPanel()],[6,incidentPanel()]])}${activityPanel()}</div>`;
}
