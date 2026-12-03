/* SOC module view and the module report text. */
import {infoBtn} from "../info.js";
import {lang, locale, t} from "../i18n/index.js";
import {openCount} from "../shell.js";
import {S, ctx, statusOf} from "../state.js";
import {SEVS, SW, button, chip, curTab, esc, findingRow, linkify, pageHeader, panel, tabPanel, tabs} from "../ui.js";
import {TOOLS} from "../tools/index.js";
import {postureTool} from "../tools/posture.js";
import {progress, sevChip} from "./soc-parts.js";
import {enTag} from "./ps-parts.js";

const colon=()=>lang==="fr"?" :":":";
export function vModule(num){
  const m=ctx.MOD[num],v="soc-m"+num;
  const list=[["findings",t("module.tab.findings")],["tool",t("tool."+num+".name")],["writeup",t("module.tab.writeup")],["report",t("module.tab.report")],["steps",t("module.tab.steps")]];
  const cur=curTab(v,list),sf=S.sel["msev"+num]||"all";
  let body="";
  if(cur==="findings"){
    const shown=m.items.filter(i=>sf==="all"||i.sev===sf);
    const chips=["all",...SEVS].filter(s=>s==="all"||m.items.some(i=>i.sev===s)).map(s=>s==="all"?chip({label:t("module.sevAll",{n:m.items.length}),pressed:sf==="all",attrs:{"data-msev":"all"}}):sevChip(s,{pressed:sf===s,attr:["data-msev",s],count:m.items.filter(i=>i.sev===s).length})).join("");
    body=`<div class="ui-soc-stack"><div class="ui-wrap">${chips}</div>${panel({cls:"ui-panel-rows",body:`<div class="ui-rows">${shown.map(findingRow).join("")}</div>`})}</div>`;
  }
  else if(cur==="tool")body=TOOLS[num]?TOOLS[num](m):postureTool(m);
  else if(cur==="writeup"){
    const keys=["problem","methodology","findings","challenges","learned"],en=k=>lang==="fr"&&(m.enWriteup||[]).includes(k);
    body=panel({body:keys.filter(k=>m.writeup[k]).map((k,ix)=>`<details class="ui-details" ${ix===0?"open":""}><summary>${esc(t("module.wu."+k))}</summary><div class="ui-details-body"${en(k)?' lang="en"':""}>${m.writeup[k].split(/\n+/).map(p=>`<p>${linkify(p)}</p>`).join("")}${en(k)?enTag():""}</div></details>`).join("")});
  }
  else if(cur==="report"){
    body=panel({title:t("module.tab.report"),actions:button({label:t("module.copyReport"),kind:"primary",attrs:{"data-act":"copy-report","data-num":num}}),body:`<p>${esc(t("module.reportIntro"))}</p><pre class="ui-code ui-report">${esc(reportText(m))}</pre>`});
  }
  else{
    body=panel({title:t("module.tab.steps"),body:`<ol class="ui-steps">${m.steps.map(s=>`<li>${esc(s)} <span class="ui-done"><span class="ui-sr">${esc(t("module.stepDone"))}</span></span></li>`).join("")}</ol><p class="ui-caption">${esc(t("module.stepsNote"))}${m.url?` ${esc(t("module.brief"))}${colon()} <a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.url)}</a>`:""}</p>`});
  }
  const done=m.items.length-openCount(num);
  const head=pageHeader({title:m.title,agency:t("module.of",{n:num,total:13}),bottom:m.desc,info:infoBtn("module")});
  const prog=`<div class="ui-modbar"><p class="ui-modcat"><span class="ui-modcat-k">${esc(t("module.category"))}${colon()}</span> ${esc(m.cat)}</p><div class="ui-modprog"><span class="ui-modprog-text">${esc(t("module.triaged",{done,total:m.items.length}))}</span>${progress({label:t("module.progress"),now:done,max:m.items.length})}</div></div>`;
  return`<div class="ui-soc-stack">${head}${prog}<div>${tabs(v,list)}${tabPanel(v,list,`<div id="tool" class="ui-tabbody">${body}</div>`)}</div></div>`;
}
export function reportText(m){
  const s=[...m.items].sort((a,b)=>SW[b.sev]-SW[a.sev]),word=x=>t("sev."+x).toLocaleLowerCase(locale);
  const counts=SEVS.map(x=>t("module.report.sevCount",{n:m.items.filter(i=>i.sev===x).length,sev:word(x)})).join(", ");
  const L=[t("module.report.title",{title:m.title}),t("module.report.sub",{n:m.num}),m.desc,t("module.report.count",{total:m.items.length,counts}),""];
  s.forEach((i,ix)=>L.push(t("module.report.item",{i:ix+1,sev:t("sev."+i.sev),code:i.code,title:i.title}),"    "+t("module.report.facts",{tech:i.tech,tactic:i.tactic,src:i.src}),"    "+t("module.report.state",{state:t("state."+statusOf(i.k))}),"    "+t("module.report.evidence",{text:(i.ev.split("\n")[0]||"").slice(0,300)}),"    "+t("module.report.triage",{text:(i.triage.split("\n")[0]||"").slice(0,300)}),""));
  if(m.writeup.findings)L.push(t("module.report.summary"),m.writeup.findings);return L.join("\n");
}
