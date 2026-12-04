/* Lab tool 4: threat hunts. */
import {t} from "../i18n/index.js";
import {S, ctx, logAct} from "../state.js";
import {$, button, esc, linkify, panel, sevBadge} from "../ui.js";
import {codeChip, labTimeline} from "../views/soc-parts.js";

/* 4 Hunts */
export const tool4=m=>{const sel=m.items[S.sel.hunt||0];return`<div class="ui-tool-stack"><div class="ui-field"><span class="ui-label" id="hntl">${esc(t("tool.4.choose"))}</span><div class="ui-wrap" role="group" aria-labelledby="hntl">${m.items.map((i,ix)=>codeChip(i.code,{pressed:i===sel,attr:["data-hunt",ix]})).join("")}</div></div><div class="ui-tool"><div class="ui-tool-in">${panel({title:sel.title,body:`<div class="ui-facts">${sevBadge(sel.sev)}<span class="ui-mono" lang="en">${esc(sel.tech)}</span><span lang="en">${esc(sel.tactic)}</span></div><div class="ui-field"><span class="ui-label">${esc(t("tool.4.query"))}</span><pre class="ui-code" lang="en">${esc(sel.logic)}</pre></div><div class="ui-actions">${button({label:t("tool.4.run"),kind:"primary",attrs:{"data-act":"run-hunt"}})}${button({label:t("tool.fullFinding"),attrs:{"data-open":sel.k}})}</div>`})}</div><div id="tout" class="ui-tool-out">${panel({body:`<p>${esc(t("tool.4.empty"))}</p>`})}</div></div></div>`};
export function runHunt(){const i=ctx.MOD[4].items[S.sel.hunt||0];logAct("hunt",t("tool.4.act",{code:i.code,title:i.title.slice(0,50)}));$("#tout").innerHTML=panel({title:t("tool.results"),body:`${labTimeline([i])}<div class="ui-field"><span class="ui-label">${esc(t("tool.4.raw"))}</span><pre class="ui-code" lang="en">${linkify(i.ev)}</pre></div><div class="ui-field"><span class="ui-label">${esc(t("tool.4.next"))}</span><pre class="ui-code">${linkify(i.triage)}</pre></div>`})}
