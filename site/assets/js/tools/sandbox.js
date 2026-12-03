/* Lab tool 6: sandbox replay. */
import {S} from "../state.js";
import {esc, linkify, sevTag} from "../ui.js";
import {timeline} from "../views/shared.js";

/* 6 Sandbox replay, 7 super-timeline */
export const tool6=m=>{const sel=m.items[S.sel.sbx||0];return`<div class="chips" style="margin-bottom:12px">${m.items.map((i,ix)=>`<button class="chip" data-sbx="${ix}" aria-pressed="${i===sel}">${esc(i.code)}</button>`).join("")}</div><div class="card"><h3>${esc(sel.title)}</h3><p class="dim" style="font-size:14px">${sevTag(sel.sev)} · ${esc(sel.tech)}</p><div style="margin-top:12px">${/T\+\d|\d{2}:\d{2}/.test(sel.ev)?timeline([sel]):`<pre>${linkify(sel.ev)}</pre>`}</div><div class="row" style="margin-top:8px"><button class="btn ghost" data-open="${sel.k}">Full finding</button></div></div>`};
