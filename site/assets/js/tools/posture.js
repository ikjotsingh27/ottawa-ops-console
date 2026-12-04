/* Lab tools 8, 9, 10 and 12: posture boards. */
import {t} from "../i18n/index.js";
import {statusOf} from "../state.js";
import {SW, esc, linkify, panel, sevBadge, table} from "../ui.js";
import {progress} from "../views/soc-parts.js";

/* 8, 9, 10, 12 posture board */
export function postureTool(m){const s=[...m.items].sort((a,b)=>SW[b.sev]-SW[a.sev]);const done=s.filter(i=>statusOf(i.k)==="resolved").length;
 const rows=s.map(i=>[`<input type="checkbox" class="ui-check" data-fix="${esc(i.k)}" ${statusOf(i.k)==="resolved"?"checked":""} aria-label="${esc(t("tool.fix.mark",{code:i.code}))}">`,`<span class="ui-fixcell"><span class="ui-fixhead"><button type="button" class="ui-ref" data-open="${esc(i.k)}">${esc(i.code)}</button>${sevBadge(i.sev)}</span><span>${esc(i.title)}</span></span>`,`<span>${linkify((i.triage.split("\n")[0]||"").replace(/^\d+\.\s*/,""))}</span>`]);
 return panel({title:t("tool.fix.done",{done,total:s.length}),body:`<p>${esc(t("tool.fix.hint"))}</p>${progress({label:t("tool.fix.progress"),now:done,max:s.length,tone:"ok"})}${table([{label:t("tool.fix.fixed")},{label:t("tool.fix.finding")},{label:t("tool.fix.step")}],rows,{label:t("tool.fix.finding"),stackAlways:true})}`})}
