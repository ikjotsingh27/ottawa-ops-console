/* Triage queue view. */
import {num} from "../format.js";
import {infoBtn} from "../info.js";
import {t, tn} from "../i18n/index.js";
import {MODSHORT} from "../routes.js";
import {S, ctx, statusOf} from "../state.js";
import {SEVS, SW, button, chip, esc, findingRow, pageHeader, panel} from "../ui.js";
import {field, sevChip} from "./soc-parts.js";

export function vQueue(){
  const f=S.qfilter,tx=f.text.toLowerCase();
  const list=ctx.ITEMS.filter(i=>(f.sev==="all"||i.sev===f.sev)&&(f.status==="all"||statusOf(i.k)===f.status)&&(f.mod==="all"||String(i.num)===f.mod)&&(!tx||(i.code+" "+i.title+" "+i.tech+" "+i.tactic).toLowerCase().includes(tx))).sort((a,b)=>SW[b.sev]-SW[a.sev]||a.num-b.num);
  const open=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length,shown=Math.min(f.n,list.length),rest=list.length-shown;
  const mods=`<select class="ui-input" id="qmod"><option value="all">${esc(t("queue.allModules"))}</option>${ctx.D.soc.map(m=>`<option value="${m.num}" ${f.mod===String(m.num)?"selected":""}>${m.num}. ${esc(MODSHORT[m.num])}</option>`).join("")}</select>`;
  const find=`<input class="ui-input" id="qtx" type="search" value="${esc(f.text)}" placeholder="${esc(t("queue.findPh"))}" autocomplete="off">`;
  const states=["all","open","acknowledged","resolved"].map(s=>chip({label:t(s==="all"?"queue.all":"state."+s),pressed:f.status===s,attrs:{"data-qst":s}})).join("");
  const sevs=["all",...SEVS].map(s=>s==="all"?chip({label:t("queue.allSev"),pressed:f.sev==="all",attrs:{"data-qsev":"all"}}):sevChip(s,{pressed:f.sev===s,attr:["data-qsev",s]})).join("");
  const filters=`<div class="ui-filters"><div class="ui-filter-pair">${field(t("queue.find"),"qtx",find)}${field(t("queue.module"),"qmod",mods)}</div>
   <div class="ui-field"><span class="ui-label" id="qstl">${esc(t("queue.state"))}</span><div class="ui-wrap" role="group" aria-labelledby="qstl">${states}</div></div>
   <div class="ui-field"><span class="ui-label" id="qsvl">${esc(t("queue.severity"))}</span><div class="ui-wrap" role="group" aria-labelledby="qsvl">${sevs}</div></div></div>`;
  const body=list.length?`<div class="ui-rows">${list.slice(0,f.n).map(findingRow).join("")}</div>`:`<p>${esc(t("queue.none"))}</p>`;
  const more=rest>0?`<div class="ui-more"><p class="ui-caption">${esc(t("queue.showing",{shown:num(shown),total:num(list.length)}))}</p>${button({label:t("queue.more",{n:Math.min(25,rest)}),attrs:{"data-act":"more"}})}</div>`:"";
  return`<div class="ui-soc-stack">${pageHeader({title:t("queue.title"),bottom:t("queue.bottom",{open:num(open),total:num(ctx.ITEMS.length)}),source:t("queue.source"),info:infoBtn("soc-queue")})}
   ${panel({title:t("queue.filters"),body:filters})}
   <p class="ui-count" role="status">${esc(tn("queue.shown",list.length))}</p>
   ${panel({cls:"ui-panel-rows",body:body+more})}</div>`;
}
