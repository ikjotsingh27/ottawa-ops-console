/* By-law view. */
import {fmt, pctTxt, ratio} from "../format.js";
import {infoBtn} from "../info.js";
import {bars, kpi, srcLine} from "../ui.js";
import {O} from "./shared.js";

export function vBylaw(){
  const b=O().BYLAW,y=O().Y2025.bylaw;
  return`<div class="head"><div><h1>By-law and protective services</h1><p>Demand hit a record in 2025: more than ${fmt(y.requests)} service requests, up ${y.requestsChange}%, with parking enforcement requests at an all time high. Every priority response target was still met.</p></div><span class="tag">City · 2025 annual (April 2026)</span></div>
  <div class="grid g4">${kpi(fmt(y.requests)+"+","Service requests · 2025",`<span class="chg neutral">+${y.requestsChange}%</span> on 2024`)}${kpi(fmt(y.parkingRequests),"Parking enforcement requests",`Record. <span class="chg neutral">${pctTxt(ratio(y.parkingRequests,y.parkingRequestsPrior))}</span> on ${fmt(y.parkingRequestsPrior)}`)}${kpi(fmt(y.tickets),"Parking tickets issued",`<span class="chg neutral">${pctTxt(ratio(y.tickets,y.ticketsPrior))}</span> on ${fmt(y.ticketsPrior)}. About 1,300 a day.`)}${kpi(fmt(y.taxiTrips)+"+","Accessible taxi trips","On demand accessible taxicab pilot, 2025.")}</div>
  <div class="card sec"><h3>Where 2024 requests came from${infoBtn("bylaw-mix")}</h3><div style="margin-top:12px">${bars([{label:"Parking",v:b.parkingShare,txt:b.parkingShare+"%",color:"var(--dusk)"},{label:"Noise",v:b.noiseShare,txt:b.noiseShare+"%"},{label:"Everything else",v:100-b.parkingShare-b.noiseShare,txt:(100-b.parkingShare-b.noiseShare)+"%",color:"var(--faint)"}])}</div><p class="dim" style="margin-top:12px;font-size:14px">2024 shares of ~${fmt(b.requests)} requests; the 2025 split was not in the public coverage. Growth in 2025 came mostly from school zones, bus routes and residential parking. The City also launched Ottawa Alert, its emergency notification system, in 2025.</p></div>
  ${srcLine(y)}`;
}
