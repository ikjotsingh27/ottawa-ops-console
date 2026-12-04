/* Lab tool 5: indicator enrichment. */
import {t, tn} from "../i18n/index.js";
import {MODSHORT} from "../routes.js";
import {S, ctx, logAct, statusOf} from "../state.js";
import {$, IOC_RE, SW, button, esc, panel, pill, sevBadge, toast} from "../ui.js";
import {field, resultRow} from "../views/soc-parts.js";

/* 5 Enrichment: boundary-safe matching so 10.0.0.1 no longer matches 10.0.0.12 */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
export const tool5=m=>{const quick=m.items.map(i=>(i.title.match(/^(?:IP|Domain|URL|Hash|File|SHA-?256|Email)[^:]*:\s*(.+?)\s+—/i)||[])[1]).filter(Boolean);return`<div class="ui-tool-stack">${panel({body:`<div class="ui-formrow is-two">${field(t("tool.5.label"),"eq",`<input class="ui-input ui-mono" id="eq" lang="en" value="${esc(S.sel.eq||"")}" placeholder="203.0.113.87">`)}${button({label:t("tool.5.run"),kind:"primary",attrs:{"data-act":"run-enrich"}})}</div><div class="ui-field"><span class="ui-label" id="eql">${esc(t("tool.5.quick"))}</span><div class="ui-wrap" role="group" aria-labelledby="eql">${[...new Set([...quick,"Invoice_Q3.docm","upd.exe"])].slice(0,9).map(x=>`<button type="button" class="ui-ioc" lang="en" data-enrich="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`})}<div id="tout"></div></div>`};
export function runEnrich(v){const q=(v??$("#eq").value).trim();S.sel.eq=q;if(q.length<2){toast(t("tool.5.need"));return}
 const re=new RegExp(`(^|[^0-9a-z_.])${reEsc(q.toLowerCase())}(?=$|[^0-9a-z_]|\\.(?![0-9a-z]))`,"i");const hits=[],rel=new Set();
 for(const i of ctx.ITEMS){const hay=`${i.code} ${i.title}\n${i.ev}\n${i.logic}\n${i.triage}`;if(!re.test(hay))continue;const ex=(i.ev.split("\n").filter(l=>re.test(l)).slice(0,3).join("\n"))||(i.title);hits.push({i,ex});for(const m of (i.title+" "+i.ev).match(IOC_RE)||[])if(m.toLowerCase()!==q.toLowerCase()&&!/^\d+\.\d+$/.test(m))rel.add(m)}
 hits.sort((a,b)=>SW[b.i.sev]-SW[a.i.sev]);const max=hits[0]?.i.sev;
 const verdict=t(!hits.length?"tool.5.v.none":max==="critical"||max==="high"?"tool.5.v.high":max==="medium"?"tool.5.v.medium":"tool.5.v.low");
 logAct("enrichment",t("tool.5.act",{q,n:hits.length}));
 const mods=[...new Set(hits.map(h=>h.i.num))];
 const box=$("#tout");if(!box)return;box.innerHTML=`<div class="ui-tool-stack">${panel({body:`<div class="ui-hit-head"><h2 class="ui-mono" lang="en">${esc(q)}</h2>${max?sevBadge(max):pill("open",t("tool.5.noHits"))}</div><p>${esc(verdict)}</p>${hits.length?`<p class="ui-caption">${esc(tn("tool.5.seen",hits.length,{names:mods.map(n=>MODSHORT[n]).join(", ")}))}</p>`:""}${rel.size?`<div class="ui-field"><span class="ui-label" id="eqal">${esc(t("tool.5.alongside"))}</span><div class="ui-wrap" role="group" aria-labelledby="eqal">${[...rel].slice(0,12).map(x=>`<button type="button" class="ui-ioc" lang="en" data-enrich="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`:""}`})}
  ${hits.length?panel({cls:"ui-panel-rows",body:`<div class="ui-rows">${hits.map(h=>resultRow({sev:h.i.sev,open:h.i.k,title:h.i.title.slice(0,80),facts:[`<span class="ui-mono">${esc(h.i.code)}</span>`,`<span>${esc(MODSHORT[h.i.num])}</span>`,`<span class="ui-mono" lang="en">${esc(h.i.tech)}</span>`],extra:`<span class="ui-hit-line ui-mono" lang="en">${esc(h.ex.slice(0,400))}</span>`,right:pill(statusOf(h.i.k))})).join("")}</div>`}):""}</div>`}
