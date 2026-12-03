/* Lab tool 6: sandbox replay. */
import {t} from "../i18n/index.js";
import {S} from "../state.js";
import {button, esc, linkify, panel, sevBadge} from "../ui.js";
import {codeChip, labTimeline} from "../views/soc-parts.js";

/* 6 Sandbox replay, 7 super-timeline */
export const tool6=m=>{const sel=m.items[S.sel.sbx||0];return`<div class="ui-tool-stack"><div class="ui-field"><span class="ui-label" id="sbxl">${esc(t("tool.6.choose"))}</span><div class="ui-wrap" role="group" aria-labelledby="sbxl">${m.items.map((i,ix)=>codeChip(i.code,{pressed:i===sel,attr:["data-sbx",ix]})).join("")}</div></div>${panel({title:sel.title,body:`<div class="ui-facts">${sevBadge(sel.sev)}<span class="ui-mono" lang="en">${esc(sel.tech)}</span></div>${/T\+\d|\d{2}:\d{2}/.test(sel.ev)?labTimeline([sel]):`<pre class="ui-code" lang="en">${linkify(sel.ev)}</pre>`}<div class="ui-actions">${button({label:t("tool.fullFinding"),attrs:{"data-open":sel.k}})}</div>`})}</div>`};
