/* Lab tool 2: SIEM log search. */
import {fmt} from "../format.js";
import {MODSHORT} from "../routes.js";
import {S, ctx, logAct} from "../state.js";
import {$, esc, toast} from "../ui.js";

/* 2 SIEM log search */
const srcClass=s=>{s=s.toLowerCase();if(s.includes("firewall"))return"firewall";if(s.includes("linux")||s.includes("auth.log"))return"linux";if(/windows|sysmon|event log|directory/.test(s))return"windows";return"other"};
export const tool2=()=>`<div class="card"><div class="grid" style="grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end" id="tgrid"><div><label class="f" for="lq">Search terms (all must match)</label><input class="in mono" id="lq" placeholder="203.0.113.87 4625" value="${esc(S.sel.lq||"")}"></div><div><label class="f" for="lsrc">Source</label><select class="in" id="lsrc">${["all","windows","linux","firewall","other"].map(s=>`<option ${S.sel.lsrc===s?"selected":""}>${s}</option>`).join("")}</select></div><button class="btn" data-act="run-logs">Search</button></div>
 <div class="chips" style="margin-top:10px">${["203.0.113.87","198.51.100.23","4625","sudo","upd.exe","8443"].map(x=>`<button class="chip" data-lqs="${x}">${x}</button>`).join("")}</div></div><div id="tout" class="sec"></div>`;
export function runLogs(){const q=$("#lq").value.trim(),src=$("#lsrc").value;S.sel.lq=q;S.sel.lsrc=src;if(!q){toast("Type a search term");return}const terms=q.toLowerCase().split(/\s+/);const hits=[];let total=0;
 for(const i of ctx.ITEMS){if(src!=="all"&&srcClass(i.src)!==src)continue;for(const l of i.ev.split("\n")){total++;const ll=l.toLowerCase();if(l.trim()&&terms.every(x=>ll.includes(x))){hits.push({i,l:l.trim()});}}}
 logAct("log-search",`Log search "${q}": ${hits.length} lines`);
 const mark=s=>{let h=esc(s);for(const x of terms){if(!x)continue;h=h.replace(new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/&/g,"&amp;").replace(/</g,"&lt;"),"gi"),mm=>`<mark>${mm}</mark>`)}return h};
 $("#tout").innerHTML=`<p class="dim" style="margin-bottom:10px">${hits.length} matching lines out of ${fmt(total)} searched${hits.length>80?" (first 80 shown)":""}.</p><div class="list">${hits.slice(0,80).map(h=>`<button class="it" data-open="${h.i.k}" style="grid-template-columns:auto minmax(0,1fr)"><span class="dot ${h.i.sev}"></span><span><span class="meta">${esc(h.i.code)} · ${esc(MODSHORT[h.i.num])} · ${esc(srcClass(h.i.src))}</span><span class="mono" style="display:block;font-size:13px;word-break:break-word">${mark(h.l.slice(0,500))}</span></span></button>`).join("")}</div>`}
