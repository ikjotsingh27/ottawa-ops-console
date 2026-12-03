/* SOC overview view and triage metrics. */
import {infoBtn} from "../info.js";
import {critOpen, openCount} from "../shell.js";
import {P, ctx, statusOf} from "../state.js";
import {bars, esc, kpi, linkify} from "../ui.js";
import {timeline} from "./shared.js";

export function vSocOverview(){
  const tactics={};ctx.ITEMS.forEach(i=>tactics[i.tactic]=(tactics[i.tactic]||0)+1);
  const tr=Object.entries(tactics).sort((a,b)=>b[1]-a[1]).slice(0,10);
  const inv=ctx.BYCODE["INV-07"];const openN=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length,ack=ctx.ITEMS.filter(i=>statusOf(i.k)==="acknowledged").length,res=ctx.ITEMS.length-openN-ack;
  const cats=[...new Set(ctx.D.soc.map(m=>m.cat))];
  return`<div class="head"><div><h1>One intrusion, thirteen modules</h1><p>A brute forced RDP login led to a macro lure, PowerShell, a dropped upd.exe, C2 beaconing and a ransomware precursor. Each module looks at the same incident through a different tool.</p></div><span class="tag">Lab events · 20 Nov 2026 UTC</span></div>
  ${triageMetrics()}<div class="grid g4">${kpi(ctx.ITEMS.length,"Findings","Rules, investigations, checks and classifications.")}${kpi(ctx.ITEMS.filter(i=>i.sev==="critical").length,"Critical","Highest severity across all modules.","critical")}${kpi(openN,"Open","Not yet acknowledged or resolved.")}${kpi(res,"Resolved",`${ack} acknowledged. Saved in this browser.`,"good")}</div>
  <div class="sec"><h2>Modules</h2>${cats.map(c=>`<h3 class="faint" style="margin:14px 0 8px;font-size:13px">${esc(c)}</h3><div class="grid g3">${ctx.D.soc.filter(m=>m.cat===c).map(m=>{const n=m.items.length,o=openCount(m.num),cr=critOpen(m.num);return`<button class="card it" style="display:flex;flex-direction:column;justify-content:flex-start;text-align:left" data-go="soc-m${m.num}"><span class="faint mono" style="font-size:12px">${String(m.num).padStart(2,"0")}</span><span class="nm" style="display:block;font-size:15px">${esc(m.title)}</span><span class="meta" style="display:block;margin-top:4px">${esc(m.desc)}</span><span class="row" style="margin-top:10px;gap:12px"><span class="mono" style="font-size:12.5px">${n} findings</span><span class="mono ${cr?"critical":""}" style="font-size:12.5px">${cr} critical open</span><span class="mono faint" style="font-size:12.5px">${o} open</span></span><span class="meter" style="margin-top:8px;display:block"><i style="width:${(n-o)/n*100}%"></i></span></button>`}).join("")}</div>`).join("")}</div>
  <div class="grid g2 sec"><div class="card"><h3>ATT&amp;CK tactics covered</h3><p class="dim" style="font-size:14px">Top ten tactics by number of findings.</p><div style="margin-top:12px">${bars(tr.map(([k,v])=>({label:k,v})))}</div></div>
   <div class="card"><h3>The merged incident (${inv?linkify("INV-07"):"INV-07"})</h3><p class="dim" style="font-size:14px">Firewall, Windows and Linux evidence on one clock.</p><div style="margin-top:12px;max-height:420px;overflow:auto">${inv?timeline([inv]):""}</div></div></div>
  <div class="card sec"><div class="row" style="justify-content:space-between"><h3>Console activity</h3>${P.activity.length?`<button class="chip" data-act="clear-act">Clear history</button>`:""}</div><div style="margin-top:8px">${P.activity.slice(0,8).map(a=>`<p style="font-size:14px;padding:6px 0;border-bottom:1px solid var(--line)"><span class="mono faint" style="font-size:12px">${esc(new Date(a.t).toLocaleString("en-CA",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}))}</span> · ${esc(a.summary)}</p>`).join("")||`<p class="dim">No tool runs yet. Run a detection test, log search, hunt or enrichment and it shows here.</p>`}</div></div>`;
}
function triageMetrics(){
  const st=Object.entries(P.states);const res=st.filter(([,v])=>v.status==="resolved"&&v.first&&v.ts?.resolved);
  const mins=res.map(([,v])=>(Date.parse(v.ts.resolved)-Date.parse(v.first))/60000).filter(x=>x>=0).sort((a,b)=>a-b);
  const med=mins.length?mins[Math.floor(mins.length/2)]:null;
  const acked=st.filter(([,v])=>v.ts?.acknowledged&&v.first).map(([,v])=>(Date.parse(v.ts.acknowledged)-Date.parse(v.first))/60000).filter(x=>x>=0).sort((a,b)=>a-b);
  const mta=acked.length?acked[Math.floor(acked.length/2)]:null;
  const closed=ctx.ITEMS.filter(i=>statusOf(i.k)==="resolved").length;
  const f=m=>m==null?"n/a":m<60?Math.max(1,Math.round(m))+" min":(m/60).toFixed(1)+" h";
  return`<div class="sec" style="margin-top:0;margin-bottom:14px"><h2>Your triage performance${infoBtn("triage-metrics")}</h2><div class="grid g3">${kpi((closed/ctx.ITEMS.length*100).toFixed(0)+"%","Closure rate",`${closed} of ${ctx.ITEMS.length} findings resolved`)}${kpi(f(mta),"Median time to acknowledge","From first opening a finding")}${kpi(f(med),"Median time to resolve","From first opening to resolved")}</div></div>`;
}
