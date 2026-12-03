/* By-law view: four figures and the request mix. */
import {num, pct, ratio, share} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {change, chartFrame, esc, figureRow, pageHeader, panel, rankedBars, table} from "../ui.js";
import {O} from "./shared.js";
import {srcCaption, stack, wrap} from "./ps-parts.js";

export function vBylaw(){
  const b=O().BYLAW,y=O().Y2025.bylaw,other=100-b.parkingShare-b.noiseShare;
  const figs=figureRow([
    {label:t("bylaw.fig.requests"),value:t("bylaw.plus",{n:num(y.requests)}),ctx:t("bylaw.vs"),change:change(y.requestsChange/100,{year:2024})},
    {label:t("bylaw.fig.parking"),value:num(y.parkingRequests),ctx:t("bylaw.record",{n:num(y.parkingRequestsPrior)}),change:change(ratio(y.parkingRequests,y.parkingRequestsPrior),{year:2024})},
    {label:t("bylaw.fig.tickets"),value:num(y.tickets),ctx:t("bylaw.ticketsCtx",{n:num(y.ticketsPrior)}),change:change(ratio(y.tickets,y.ticketsPrior),{year:2024})},
    {label:t("bylaw.fig.taxi"),value:t("bylaw.plus",{n:num(y.taxiTrips)}),ctx:t("bylaw.taxiCtx")}]);
  const rows=[[t("bylaw.mix.parking"),b.parkingShare],[t("bylaw.mix.noise"),b.noiseShare],[t("bylaw.mix.other"),other]];
  const title=t("bylaw.mix.title",{share:share(b.parkingShare/100)});
  const chart=chartFrame({title,sub:t("bylaw.mix.sub",{n:num(b.requests)}),label:title+": "+rows.map(r=>r[0]+" "+share(r[1]/100)).join(", "),
    chart:rankedBars(rows.map(([label,v],i)=>({label,v,accent:i===0,txt:share(v/100)}))),
    table:table([{label:t("bylaw.mix.col")},{label:t("police.col.share"),num:true}],rows.map(([l,v])=>[esc(l),share(v/100)])),source:t("bylaw.mix.source")});
  return wrap(pageHeader({title:t("view.ps-bylaw.title"),agency:t("agency.bylaw"),bottom:t("view.ps-bylaw.bottom"),source:y.src,asOf:t("bylaw.asOf"),info:infoBtn("ps-bylaw")})
   +stack(figs+panel({title:t("bylaw.mix.panel"),info:infoBtn("bylaw-mix"),body:chart+`<p class="ps-note">${esc(t("bylaw.mix.note"))}</p>`})+srcCaption(y)));
}
