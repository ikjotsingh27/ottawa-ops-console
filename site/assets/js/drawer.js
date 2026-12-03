/* Finding detail drawer. */
import {MODSHORT} from "./routes.js";
import {S, ctx, markSeen, statusOf} from "./state.js";
import {$, esc, iocsOf, linkify, sevTag} from "./ui.js";

/* ---------- detail drawer ---------- */
export function openItem(k){const i=ctx.ITEMS.find(x=>x.k===k);if(!i)return;markSeen(k);S.drawer=k;const st=statusOf(k);const tab=S.dtab||"ev";
  const sec={logic:["Rule / query",i.logic],ev:["Evidence",i.ev],triage:["Triage / remediation",i.triage],fp:["False positives",i.fp]};
  const iocs=iocsOf(i);
  $("#pane").innerHTML=`<div class="row" style="justify-content:space-between"><span class="faint mono" style="font-size:13px">${esc(i.code)} · Module ${i.num} ${esc(MODSHORT[i.num])}</span><button class="btn ghost" data-act="close" aria-label="Close details">Close</button></div>
   <h2 id="dh" style="margin-top:10px;font-size:24px">${esc(i.title)}</h2>
   <p class="dim" style="margin-top:6px">${sevTag(i.sev)} · ${esc(i.tech)} · ${esc(i.tactic)}</p><p class="faint" style="font-size:13px;margin-top:4px">Source: ${esc(i.src)}</p>
   <div class="card" style="margin-top:14px"><label class="f">Triage state</label><div class="chips">${["open","acknowledged","resolved"].map(s=>`<button class="chip" data-setst="${s}" aria-pressed="${st===s}">${s}</button>`).join("")}</div></div>
   ${iocs.length?`<div style="margin-top:14px"><label class="f">Indicators in this finding (tap to enrich)</label><div class="chips">${iocs.map(x=>`<button class="ioc" data-enrich="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`:""}
   <div class="tabs" role="tablist" style="margin-top:14px">${Object.entries(sec).filter(([,v])=>v[1]).map(([id,v])=>`<button role="tab" data-dtab="${id}" aria-selected="${id===tab}">${v[0]}</button>`).join("")}</div>
   <pre>${linkify(sec[tab]?.[1]||i.ev)}</pre>
   <div class="row" style="margin-top:12px"><button class="btn ghost" data-go="soc-m${i.num}">Open module ${i.num}</button></div>`;
  $("#drawer").classList.add("on");document.body.style.overflow="hidden";$("#pane").scrollTop=0;$("#pane [data-act=close]").focus()}
export function closeDrawer(){$("#drawer").classList.remove("on");document.body.style.overflow="";S.drawer=null}
