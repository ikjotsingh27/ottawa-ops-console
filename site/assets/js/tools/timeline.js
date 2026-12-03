/* Lab tool 7: forensic super timeline. */
import {timeline} from "../views/shared.js";

export const tool7=m=>`<div class="card"><h3>Every artifact on one clock</h3><p class="dim" style="font-size:14px">Timed lines from all ${m.items.length} forensic records merged in order. Time-only lines are placed on the lab date, 20 Nov 2026 UTC.</p><div style="margin-top:14px">${timeline(m.items)}</div></div>`;
