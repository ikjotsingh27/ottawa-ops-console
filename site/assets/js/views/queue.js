/* Triage queue: the list, and on wide screens the evidence beside it. */
import {num} from "../format.js";
import {findingHtml} from "../drawer.js";
import {infoBtn} from "../info.js";
import {t, tn} from "../i18n/index.js";
import {MODSHORT} from "../routes.js";
import {Q, S, ctx, statusOf} from "../state.js";
import {SEVS, SW, button, chip, esc, findingRow, pageHeader, panel} from "../ui.js";
import {field, sevChip} from "./soc-parts.js";

export const queueWide=()=>S.view==="soc-queue"&&innerWidth>=1100;
const state=()=>["open","acknowledged","resolved"].includes(S.tab["soc-queue"])?S.tab["soc-queue"]:"all";
const sevOf=()=>SEVS.includes(Q("soc-queue").sev)?Q("soc-queue").sev:"all";
/* skip: leave one filter out, to count what its buttons would show. */
export function queueList(skip){
  const f=S.qfilter,tx=f.text.toLowerCase(),st=state(),sv=sevOf();
  return ctx.ITEMS.filter(i=>(skip==="sev"||sv==="all"||i.sev===sv)&&(skip==="state"||st==="all"||statusOf(i.k)===st)&&(f.mod==="all"||String(i.num)===f.mod)&&(!tx||(i.code+" "+i.title+" "+i.tech+" "+i.tactic).toLowerCase().includes(tx))).sort((a,b)=>SW[b.sev]-SW[a.sev]||a.num-b.num);
}
export function vQueue(){
  const f=S.qfilter,list=queueList(),wide=queueWide(),open=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length,shown=Math.min(f.n,list.length),rest=list.length-shown;
  const sel=wide?ctx.ITEMS.find(i=>i.k===S.sel.finding)||list[0]:null,rows=list.slice(0,f.n);
  if(sel&&!rows.includes(sel))rows.unshift(sel);
  const mods=`<select class="ui-input" id="qmod"><option value="all">${esc(t("queue.allModules"))}</option>${ctx.D.soc.map(m=>`<option value="${m.num}" ${f.mod===String(m.num)?"selected":""}>${m.num}. ${esc(MODSHORT[m.num])}</option>`).join("")}</select>`;
  const find=`<input class="ui-input" id="qtx" type="search" value="${esc(f.text)}" placeholder="${esc(t("queue.findPh"))}" autocomplete="off">`;
  const forState=queueList("state"),forSev=queueList("sev"),st=state(),sv=sevOf();
  const states=["all","open","acknowledged","resolved"].map(s=>chip({label:`${t(s==="all"?"queue.all":"state."+s)} ${num(s==="all"?forState.length:forState.filter(i=>statusOf(i.k)===s).length)}`,pressed:st===s,attrs:{"data-qst":s,id:"qst-"+s}})).join("");
  const sevs=chip({label:t("queue.allSev"),pressed:sv==="all",attrs:{"data-qsev":"all"}})+SEVS.map(s=>sevChip(s,{pressed:sv===s,attr:["data-qsev",s],count:num(forSev.filter(i=>i.sev===s).length)})).join("");
  const filters=`<div class="q-bar"><div class="ui-filter-pair">${field(t("queue.find"),"qtx",find)}${field(t("queue.module"),"qmod",mods)}</div><div class="ui-wrap" role="group" aria-label="${esc(t("queue.state"))}">${states}</div><div class="ui-wrap" role="group" aria-label="${esc(t("queue.severity"))}">${sevs}</div></div>`;
  const body=rows.length?`<div class="ui-rows q-list">${rows.map(i=>findingRow(i,{current:i===sel})).join("")}</div>`:`<p>${esc(t("queue.none"))}</p>`;
  const more=rest>0?`<div class="ui-more"><p class="ui-caption">${esc(t("queue.showing",{shown:num(shown),total:num(list.length)}))}</p>${button({label:t("queue.more",{n:Math.min(25,rest)}),attrs:{"data-act":"more"}})}</div>`:"";
  const pane=sel?`<aside class="ui-panel q-pane" aria-label="${esc(t("queue.pane"))}"><p class="ui-mono ui-caption" lang="en">${esc(sel.code)}</p><h2>${esc(sel.title)}</h2>${findingHtml(sel,"p")}</aside>`:"";
  return`<div class="ui-soc-stack">${pageHeader({title:t("queue.title"),bottom:t("queue.bottom",{open:num(open),total:num(ctx.ITEMS.length)}),info:infoBtn("soc-queue")})}${filters}
   <div class="q-head"><p role="status"><b>${esc(tn("queue.shown",list.length))}</b></p>${wide?`<p class="ui-caption">${esc(t("queue.keys"))}</p>`:""}</div>
   <div class="q${sel?" has-pane":""}">${panel({cls:"ui-panel-rows",body:body+more})}${pane}</div></div>`;
}
