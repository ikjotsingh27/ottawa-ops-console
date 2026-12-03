/* Lab tool 4: threat hunts. */
import {S, ctx, logAct} from "../state.js";
import {$, esc, linkify, sevTag} from "../ui.js";
import {timeline} from "../views/shared.js";

/* 4 Hunts */
export const tool4=m=>{const sel=m.items[S.sel.hunt||0];return`<div class="chips" style="margin-bottom:12px">${m.items.map((i,ix)=>`<button class="chip" data-hunt="${ix}" aria-pressed="${i===sel}">${esc(i.code)}</button>`).join("")}</div><div class="grid g2" style="align-items:start"><div class="card"><h3>${esc(sel.title)}</h3><p class="dim" style="font-size:14px">${sevTag(sel.sev)} · ${esc(sel.tech)} · ${esc(sel.tactic)}</p><label class="f" style="margin-top:12px">Hunt query</label><pre>${esc(sel.logic)}</pre><div class="row" style="margin-top:10px"><button class="btn" data-act="run-hunt">Run hunt</button><button class="btn ghost" data-open="${sel.k}">Full finding</button></div></div><div id="tout"><div class="card"><p class="dim">Run the hunt to replay its telemetry results on a timeline.</p></div></div></div>`};
export function runHunt(){const i=ctx.MOD[4].items[S.sel.hunt||0];logAct("hunt",`Hunt run: ${i.code} ${i.title.slice(0,50)}`);$("#tout").innerHTML=`<div class="card"><h3>Results</h3><div style="margin-top:10px">${timeline([i])}</div><label class="f" style="margin-top:10px">Raw result</label><pre>${linkify(i.ev)}</pre><label class="f" style="margin-top:10px">Next steps</label><pre>${linkify(i.triage)}</pre></div>`}
