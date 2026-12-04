/* Lab tool 2: SIEM log search. */
import {num} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {MODSHORT} from "../routes.js";
import {S, ctx, logAct, statusOf} from "../state.js";
import {$, button, esc, panel, pill, toast} from "../ui.js";
import {field, resultRow} from "../views/soc-parts.js";

/* 2 SIEM log search */
const srcClass=s=>{s=s.toLowerCase();if(s.includes("firewall"))return"firewall";if(s.includes("linux")||s.includes("auth.log"))return"linux";if(/windows|sysmon|event log|directory/.test(s))return"windows";return"other"};
export const tool2=()=>`<div class="ui-tool-stack">${panel({body:`<div class="ui-formrow">${field(t("tool.2.terms"),"lq",`<input class="ui-input ui-mono" id="lq" lang="en" placeholder="203.0.113.87 4625" value="${esc(S.sel.lq||"")}">`)}${field(t("tool.2.source"),"lsrc",`<select class="ui-input" id="lsrc">${["all","windows","linux","firewall","other"].map(s=>`<option value="${s}" ${S.sel.lsrc===s?"selected":""}>${esc(t("tool.2.src."+s))}</option>`).join("")}</select>`)}${button({label:t("tool.2.run"),kind:"primary",attrs:{"data-act":"run-logs"}})}</div>
 <div class="ui-field"><span class="ui-label" id="lqsl">${esc(t("tool.2.quick"))}</span><div class="ui-wrap" role="group" aria-labelledby="lqsl">${["203.0.113.87","198.51.100.23","4625","sudo","upd.exe","8443"].map(x=>`<button type="button" class="ui-ioc" lang="en" data-lqs="${x}">${x}</button>`).join("")}</div></div>`})}<div id="tout"></div></div>`;
export function runLogs(){const q=$("#lq").value.trim(),src=$("#lsrc").value;S.sel.lq=q;S.sel.lsrc=src;if(!q){toast(t("tool.2.need"));return}const terms=q.toLowerCase().split(/\s+/);const hits=[];let total=0;
 for(const i of ctx.ITEMS){if(src!=="all"&&srcClass(i.src)!==src)continue;for(const l of i.ev.split("\n")){total++;const ll=l.toLowerCase();if(l.trim()&&terms.every(x=>ll.includes(x))){hits.push({i,l:l.trim()});}}}
 logAct("log-search",t("tool.2.act",{q,n:hits.length}));
 const mark=s=>{let h=esc(s);for(const x of terms){if(!x)continue;h=h.replace(new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/&/g,"&amp;").replace(/</g,"&lt;"),"gi"),mm=>`<mark>${mm}</mark>`)}return h};
 $("#tout").innerHTML=panel({body:`<p class="ui-tool-count" role="status">${esc(tn("tool.2.summary",hits.length,{total:num(total)}))}${hits.length>80?" "+esc(t("tool.2.cap")):""}</p><div class="ui-rows">${hits.slice(0,80).map(h=>resultRow({sev:h.i.sev,open:h.i.k,title:h.i.title,facts:[`<span class="ui-mono">${esc(h.i.code)}</span>`,`<span>${esc(MODSHORT[h.i.num])}</span>`,`<span>${esc(t("tool.2.src."+srcClass(h.i.src)))}</span>`],extra:`<span class="ui-hit-line ui-mono" lang="en">${mark(h.l.slice(0,500))}</span>`,right:pill(statusOf(h.i.k))})).join("")}</div>`})}
