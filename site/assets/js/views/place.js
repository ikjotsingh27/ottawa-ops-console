/* Place and context view. */
import {infoBtn} from "../info.js";
import {bars} from "../ui.js";
import {O} from "./shared.js";

export function vPlace(){
  return`<div class="head"><div><h1>Place and context</h1><p>City totals are the wrong scale for most safety questions. Move down a scale with the sources that publish it, and never treat a map dot as an address.</p></div><span class="tag">ONS · OPS by ward</span></div>
  <div class="grid g3"><div class="card"><p class="faint">Scale 1</p><h3>City</h3><p class="dim">This console's service sections. Direction within each service.</p></div><div class="card"><p class="faint">Scale 2</p><h3>Ward</h3><p class="dim">OPS portal crime by ward. Good for ward comparisons and trend direction.</p><a href="https://data.ottawapolice.ca" target="_blank" rel="noopener">data.ottawapolice.ca</a></div><div class="card"><p class="faint">Scale 3</p><h3>Neighbourhood</h3><p class="dim">Ottawa Neighbourhood Study: offence mix, multi-year trends, day versus night.</p><a href="https://ons-sqo.ca" target="_blank" rel="noopener">ons-sqo.ca</a></div></div>
  <div class="grid g2 sec"><div class="card"><h3>Geomasking is a privacy feature</h3><p class="dim" style="margin-top:6px">OPS shifts or aggregates locations so incidents cannot be tied to a victim's home. Use it for hotspots and trends. Do not use it to pinpoint a house, rank a single street, or call a preliminary count final.</p></div><div class="card"><h3>No invented rankings</h3><p class="dim" style="margin-top:6px">No verified table ranks every Ottawa neighbourhood on one score, so this console shows none. Follow the links for the real place views.</p></div></div>
  <div class="card sec"><h3>National context, 2025${infoBtn("csi")}</h3><div style="margin-top:12px">${bars([{label:"Ottawa CSI",v:O().Y2025.statcan.ottawaCsi,txt:O().Y2025.statcan.ottawaCsi.toFixed(1)},{label:"Canada CSI",v:O().Y2025.statcan.canadaCsi,txt:O().Y2025.statcan.canadaCsi.toFixed(1),color:"var(--faint)"}])}</div></div>`;
}
