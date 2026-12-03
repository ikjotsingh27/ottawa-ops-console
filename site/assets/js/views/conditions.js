/* Live conditions view. */
import {ago, nextRun, waitTxt} from "../format.js";
import {infoBtn} from "../info.js";
import {liveMissing} from "../live.js";
import {S, ctx} from "../state.js";
import {L, bars, esc, freshTag, kpi, spark} from "../ui.js";

export function vLive(){
  if(!ctx.LIVE)return`<div class="head"><div><h1>Live conditions</h1><p>What is happening in and around Ottawa right now: weather alerts, border crossings and road incidents, checked every two hours.</p></div></div>${liveMissing()}`;
  const w=L("weather"),b=L("border"),t=L("traffic");const wd=w?.data,bd=b?.data,td=t?.data;
  const tp=S.sel.tpri||"all";
  const local=(bd?.crossings||[]).filter(c=>c.local);
  const busiest=(bd?.crossings||[]).filter(c=>typeof c.travellers==="number").sort((x,y)=>y.travellers-x.travellers).slice(0,5);
  const inc=(td?.incidents||[]).filter(e=>tp==="all"||e.priority===tp);
  return`<div class="head"><div><h1>Live conditions</h1><p>What is happening in and around Ottawa right now. Each feed shows when it last updated, so you never mistake an old reading for a current one.</p></div><span class="tag">Checked every 2 hours · last run ${ago(ctx.LIVE.generatedAt)} · next ${nextRun(ctx.LIVE.generatedAt)}</span></div>
  <div class="grid g2">
   <section class="card"><div class="row" style="justify-content:space-between"><h3>Weather and alerts · Ottawa${infoBtn("live-weather")}</h3>${freshTag("weather")}</div>
    ${wd?`${wd.alerts.length?wd.alerts.map(a=>`<div class="note" style="margin-top:12px;border-color:var(--crit)"><b style="color:var(--ink)">${esc(a.title)}</b><br>${esc(a.summary.slice(0,260))}${a.link?` <a href="${esc(a.link)}" target="_blank" rel="noopener">Full alert</a>`:""}</div>`).join(""):`<p class="good" style="margin-top:10px;font-weight:600">No watches or warnings in effect.</p>`}
    ${wd.current?`<div class="row" style="margin-top:14px;gap:18px;align-items:baseline"><span class="kpi"><span class="v">${esc(wd.current.temperature||"")}</span></span><span><b>${esc(wd.current.title)}</b><br><span class="dim" style="font-size:14px">${[wd.current.humidity&&"Humidity "+wd.current.humidity,wd.current.wind&&"Wind "+wd.current.wind,wd.current.aqhi&&"AQHI "+wd.current.aqhi].filter(Boolean).map(esc).join(" · ")}</span></span></div>`:""}
    ${wd.forecast?.length?`<ul style="margin:12px 0 0;padding-left:18px;font-size:14px" class="dim">${wd.forecast.slice(0,3).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}`:`<p class="dim" style="margin-top:10px">No weather data yet.</p>`}
   </section>
   <section class="card"><div class="row" style="justify-content:space-between"><h3>Border crossings near Ottawa, entering Canada${infoBtn("live-border")}</h3>${freshTag("border")}</div>
    ${local.length?`<div class="tw"><table class="stack" style="margin-top:8px"><thead><tr><th>Crossing</th><th class="r">Travellers</th><th class="r">Commercial</th><th class="sp">Last 24 checks</th></tr></thead><tbody>${local.map(c=>`<tr><td><b>${esc(c.name)}</b>${c.updated?`<br><span class="faint" style="font-size:12px">${esc(c.updated)}</span>`:""}</td><td class="r">${waitTxt(c.travellers)}</td><td class="r">${waitTxt(c.commercial)}</td><td class="sp">${spark(c.name)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="dim" style="margin-top:10px">No border data yet.</p>`}
    ${busiest.length?`<h3 style="margin-top:16px;font-size:14px">Longest traveller waits in Canada right now</h3><div style="margin-top:8px">${bars(busiest.map(c=>({label:c.name,v:Math.max(c.travellers,0.5),txt:waitTxt(c.travellers)})),"var(--acc)")}</div>`:""}
   </section></div>
  <section class="card sec"><div class="row" style="justify-content:space-between"><h3>City of Ottawa road incidents${infoBtn("live-traffic")}</h3>${freshTag("traffic")}</div>
   ${td?`<div class="grid g4" style="margin-top:12px">${kpi(td.counts.incidents,"Active incidents","Collisions, emergency closures, hazards")}${kpi(td.counts.highPriority,"High priority","City rates impact as high",td.counts.highPriority?"bad":"")}${kpi(td.counts.construction,"Construction events","Active right now")}${kpi(td.counts.special,"Special events","Planned closures")}</div>
   <div class="chips" style="margin:14px 0 10px">${["all","HIGH","MEDIUM","LOW"].map(x=>`<button class="chip" data-tpri="${x}" aria-pressed="${tp===x}">${x==="all"?"All priorities":x[0]+x.slice(1).toLowerCase()}</button>`).join("")}</div>
   <div class="list">${inc.slice(0,15).map(e=>`<div class="it" style="cursor:default;grid-template-columns:auto minmax(0,1fr) auto"><span class="dot ${e.priority==="HIGH"?"critical":e.priority==="MEDIUM"?"medium":"low"}"></span><span><span class="nm">${esc(e.headline||e.sub||"Incident")}</span><span class="meta" style="display:block">${esc([e.main,e.cross1&&"at "+e.cross1,e.area].filter(Boolean).join(" · "))}${e.closure?" · "+esc(e.closure):""}</span>${e.message?`<span class="meta" style="display:block;margin-top:2px">${esc(e.message.slice(0,180))}</span>`:""}</span><span class="st">${esc(e.priority.toLowerCase())}</span></div>`).join("")||`<p class="dim">No active incidents at this priority.</p>`}</div>`:`<p class="dim" style="margin-top:10px">No traffic data yet.</p>`}
  </section>`;
}
