/* Public safety briefing view. */
import {S} from "../state.js";
import {esc, legacyTabs} from "../ui.js";
import {O} from "./shared.js";

export function vBrief(){
  const o=O();const T=S.tab["ps-brief"]||"beats";const t=legacyTabs("ps-brief",[["beats","Three points"],["watch","Watchlist"],["findings","Findings"],["sitrep","Situation report"]]);
  let body="";
  if(t.cur==="beats")body=`<div class="grid g3">${o.BEATS.map(b=>`<article class="card"><span class="pill ${b.tone==="watch"?"watchp":b.tone}">${b.tone==="signal"?"Police":b.tone==="watch"?"Fire":"Paramedics"}</span><h3 style="margin-top:10px">${esc(b.title)}</h3><p class="dim" style="margin-top:6px">${esc(b.text)}</p></article>`).join("")}</div>
   <div class="sec"><h2>Coverage on this desk</h2><div class="card"><table class="stack"><thead><tr><th>Service</th><th>Year</th><th>Source</th></tr></thead><tbody>${o.COVERAGE.map(c=>`<tr><td><b>${esc(c.service)}</b></td><td>${esc(c.year)}</td><td class="dim">${esc(c.what)}</td></tr>`).join("")}</tbody></table></div></div>`;
  else if(t.cur==="watch")body=`<div class="list">${o.WATCH.map(w=>`<button class="watch" data-go="${w.view==="paramedics"?"ps-para":"ps-"+w.view}"><span class="pill ${w.tone==="watch"?"watchp":w.tone}">${esc(w.tag)}</span><span><b>${esc(w.title)}</b><br><span class="dim" style="font-size:14px">${esc(w.text)}</span></span><span class="fig">${esc(w.figure)}</span></button>`).join("")}</div>`;
  else if(t.cur==="findings")body=`<div class="grid g2">${o.FINDINGS.map(f=>`<article class="card"><p class="faint" style="font-size:13px">${esc(f.kicker)}</p><h3 style="margin-top:4px">${esc(f.title)}</h3><p class="dim" style="margin-top:6px">${esc(f.text)}</p></article>`).join("")}</div>`;
  else body=`<div class="card"><div class="row" style="justify-content:space-between"><h3>Ready to read out or paste into a memo</h3><button class="btn" data-act="copy-sitrep">Copy situation report</button></div><p style="margin-top:12px;max-width:75ch">${esc(o.SITREP)}</p></div>`;
  return`<div class="head"><div><h1>Ottawa public safety briefing</h1><p>Police volume is almost flat, fire demand keeps climbing on medical calls, and paramedics nearly eliminated Level Zero. Each service keeps its own year and units, so compare direction within a service, never across services.</p></div><span class="tag">Snapshot · 20 Nov 2026</span></div>${t.html}${body}`;
}
