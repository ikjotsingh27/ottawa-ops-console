/* Fire view. */
import {fmt, pctTxt, ratio} from "../format.js";
import {infoBtn} from "../info.js";
import {bars, cols, kpi, srcLine} from "../ui.js";
import {O} from "./shared.js";

export function vFire(){
  const f=O().FIRE,y=O().Y2025.fire,other=f.incidents-f.falseAlarms-f.medical-f.fires;
  const trend=[...O().FIRE_TREND,{year:"2025",value:y.incidents}];
  return`<div class="head"><div><h1>Fire · Ottawa Fire Services</h1><p>Calls to the fire communications centre jumped 9% in 2025 while incidents rose 1%. Actual fire responses climbed 8%, and fire medical calls fell 12% as dispatch with paramedics improved.</p></div><span class="tag">OFS · 2025 annual (May 2026)</span></div>
  <div class="grid g4">${kpi(fmt(y.incidents),"Incidents · 2025",`<span class="chg bad">${pctTxt(ratio(y.incidents,y.incidentsPrior))}</span> on ${fmt(y.incidentsPrior)}`)}${kpi(fmt(y.calls),"Communications calls · 2025",`<span class="chg neutral">${pctTxt(ratio(y.calls,y.callsPrior))}</span> on ${fmt(y.callsPrior)}`)}${kpi(fmt(y.falseAlarms),"False alarms · 2025",`<span class="chg bad">${pctTxt(ratio(y.falseAlarms,y.falseAlarmsPrior))}</span> on ${fmt(y.falseAlarmsPrior)}. About 33 a day.`)}${kpi("+"+y.fireResponsesChange+"%","Fire responses · 2025",`Medical calls ${y.medicalChange}% as tiered dispatch improved.`)}</div>
  <div class="grid g2 sec"><div class="card"><h3>Incidents, 2022 to 2025${infoBtn("fire-trend")}</h3>${cols(trend.map((r,i)=>({label:r.year,v:r.value,color:i===3?"var(--acc)":"var(--high)"})))}<p class="dim" style="margin-top:10px;font-size:14px">Growth slowed to 1% in 2025 after the false alarm strategy launched in July 2024.</p></div>
   <div class="card"><h3>What the incidents were · 2024 breakdown${infoBtn("fire-mix")}</h3><div style="margin-top:14px">${bars([{label:"False alarms",v:f.falseAlarms,txt:`${fmt(f.falseAlarms)} · ${(f.falseAlarms/f.incidents*100).toFixed(0)}%`,color:"var(--med)"},{label:"Medical responses",v:f.medical,txt:`${fmt(f.medical)} · ${(f.medical/f.incidents*100).toFixed(0)}%`,color:"var(--good)"},{label:"Actual fires",v:f.fires,txt:`${fmt(f.fires)} · ${(f.fires/f.incidents*100).toFixed(1)}%`,color:"var(--crit)"},{label:"Other (rescues, hazards…)",v:other,txt:`${fmt(other)} · ${(other/f.incidents*100).toFixed(0)}%`}])}</div><p class="dim" style="margin-top:10px;font-size:13px">The full 2025 category breakdown was not in the public coverage; 2024 is the latest complete split. Maximum risk response 2024: ${f.maxRisk} against a ${f.maxRiskBase} baseline.</p></div></div>
  <div class="grid g2 sec"><p class="note">Three numbers, never added together: ${fmt(y.calls)} calls received, ${fmt(y.incidents)} incidents, and apparatus responses (${fmt(f.apparatus)} in 2024). One incident can send several trucks.</p><p class="note">The 2025 report revises 2024 calls to ${fmt(y.callsPrior)} (the 2024 report said ${fmt(f.calls)}). Cite the newer figure.</p></div>
  ${srcLine(y)}`;
}
