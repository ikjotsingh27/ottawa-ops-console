/* Sources and caveats view and the live sources table. */
import {liveMissing} from "../live.js";
import {S, ctx} from "../state.js";
import {esc, freshTag, legacyTabs} from "../ui.js";
import {O} from "./shared.js";

export function vSources(){
  const o=O();const t=legacyTabs("ps-sources",[["lib","Library"],["live","Live feeds"],["cav","Before you cite"]]);const g=S.sel.srcGroup||"all",q=(S.sel.srcQ||"").toLowerCase();
  const groups=[["all","All"],["police","Police portal"],["city","Open Ottawa"],["ons","Neighbourhood Study"],["reports","Annual reports"]];
  let body="";
  if(t.cur==="lib"){const list=o.SOURCES.filter(s=>(g==="all"||s.group===g)&&(!q||(s.title+" "+s.desc+" "+s.kw).toLowerCase().includes(q)));
    body=`<div class="row" style="margin-bottom:12px"><input class="in" id="srcq" type="search" placeholder="Filter: overdose, fire, ward, 311…" value="${esc(S.sel.srcQ||"")}" style="max-width:360px" aria-label="Filter sources"><div class="chips">${groups.map(([id,l])=>`<button class="chip" data-srcg="${id}" aria-pressed="${g===id}">${l}</button>`).join("")}</div></div>
     <div class="grid g2">${list.map(s=>`<article class="card"><h3>${esc(s.title)}</h3><div class="chips" style="margin:8px 0">${s.meta.map(m=>`<span class="tag">${esc(m)}</span>`).join("")}</div><p class="dim">${esc(s.desc)}</p><p style="margin-top:10px"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.btn)} ↗</a></p></article>`).join("")||`<p class="dim">No source matches. Try a broader word like crime or calls.</p>`}</div>`}
  else if(t.cur==="live")body=liveSourcesTable();
  else body=`<div class="grid g2">${o.CAVEATS.map(c=>`<article class="card"><h3>${esc(c.title)}</h3><p class="dim" style="margin-top:6px">${esc(c.text)}</p></article>`).join("")}</div>`;
  return`<div class="head"><div><h1>Sources and caveats</h1><p>No single website holds all Ottawa public safety data. These ${o.SOURCES.length} sources in four groups are the public set behind every number here.</p></div></div>${t.html}${body}`;
}
function liveSourcesTable(){
  const srcs=Object.entries(ctx.LIVE?.sources||{});
  if(!srcs.length)return liveMissing();
  return`<div class="card" style="padding:6px 8px"><table class="stack"><thead><tr><th>Feed</th><th>Publisher updates</th><th>Status</th></tr></thead><tbody>${srcs.map(([id,s])=>`<tr><td><b>${esc(s.name)}</b><br><a href="${esc(s.page)}" target="_blank" rel="noopener" style="font-size:13px">Open source</a></td><td class="dim">${esc(s.cadence)}</td><td>${freshTag(id)}${s.ok?"":`<br><span class="faint" style="font-size:12px">${esc((s.error||"").slice(0,140))}</span>`}</td></tr>`).join("")}</tbody></table></div><p class="note sec">This console checks every feed every two hours. A feed is only as fresh as its publisher: border waits change hourly, the police crime map daily, annual reports once a year.</p>`;
}
