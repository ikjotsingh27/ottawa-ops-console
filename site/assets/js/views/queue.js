/* Triage queue view. */
import {MODSHORT} from "../routes.js";
import {S, ctx, statusOf} from "../state.js";
import {SEVS, SW, esc, itemRow, sevTag} from "../ui.js";

export function vQueue(){
  const f=S.qfilter;const tx=f.text.toLowerCase();
  const list=ctx.ITEMS.filter(i=>(f.sev==="all"||i.sev===f.sev)&&(f.status==="all"||statusOf(i.k)===f.status)&&(f.mod==="all"||String(i.num)===f.mod)&&(!tx||(i.code+" "+i.title+" "+i.tech+" "+i.tactic).toLowerCase().includes(tx))).sort((a,b)=>SW[b.sev]-SW[a.sev]||a.num-b.num);
  return`<div class="head"><div><h1>Triage queue</h1><p>Every finding from all 13 modules in one queue, worst first. Filter it down, open one, and set its state as you work.</p></div><span class="tag">${list.length} shown</span></div>
  <div class="card" style="margin-bottom:14px"><div class="grid g3">
   <div><label class="f" for="qtx">Find in queue</label><input class="in" id="qtx" type="search" value="${esc(f.text)}" placeholder="Code, name, technique"></div>
   <div><label class="f" for="qmod">Module</label><select class="in" id="qmod"><option value="all">All modules</option>${ctx.D.soc.map(m=>`<option value="${m.num}" ${f.mod===String(m.num)?"selected":""}>${m.num}. ${esc(MODSHORT[m.num])}</option>`).join("")}</select></div>
   <div><label class="f">State</label><div class="chips">${["all","open","acknowledged","resolved"].map(s=>`<button class="chip" data-qst="${s}" aria-pressed="${f.status===s}">${s}</button>`).join("")}</div></div></div>
   <div class="chips" style="margin-top:12px">${["all",...SEVS].map(s=>`<button class="chip" data-qsev="${s}" aria-pressed="${f.sev===s}">${s==="all"?"All severities":sevTag(s)}</button>`).join("")}</div></div>
  <div class="list">${list.slice(0,f.n).map(itemRow).join("")||`<p class="dim">Nothing matches these filters.</p>`}</div>
  ${list.length>f.n?`<div class="row" style="margin-top:12px"><button class="btn ghost" data-act="more">Show ${Math.min(25,list.length-f.n)} more of ${list.length-f.n}</button></div>`:""}`;
}
