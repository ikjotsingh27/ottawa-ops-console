/* Fire view: four figures, incident trend, what the incidents were, and two notes on how to count. */
import {num, pct, ratio, share} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {change, chartFrame, esc, columnChart, columns, figureRow, pageHeader, panel, rankedBars, table} from "../ui.js";
import {O} from "./shared.js";
import {note, srcCaption, stack, wrap} from "./ps-parts.js";

export function vFire(){
  const f=O().FIRE,y=O().Y2025.fire,other=f.incidents-f.falseAlarms-f.medical-f.fires;
  const trend=[...O().FIRE_TREND,{year:"2025",value:y.incidents}];
  const figs=figureRow([
    {label:t("fire.fig.incidents"),value:num(y.incidents),ctx:t("fire.was",{n:num(y.incidentsPrior)}),change:change(ratio(y.incidents,y.incidentsPrior),{year:2024})},
    {label:t("fire.fig.calls"),value:num(y.calls),ctx:t("fire.was",{n:num(y.callsPrior)}),change:change(ratio(y.calls,y.callsPrior),{year:2024})},
    {label:t("fire.fig.false"),value:num(y.falseAlarms),ctx:t("fire.falseCtx",{n:num(y.falseAlarmsPrior)}),change:change(ratio(y.falseAlarms,y.falseAlarmsPrior),{polarity:"lower-better",year:2024})},
    {label:t("fire.fig.responses"),value:t("fire.respValue",{n:y.fireResponsesChange}),ctx:t("fire.respCtx",{n:Math.abs(y.medicalChange)})}]);
  const tTitle=t("fire.trend.title",{pct:pct(ratio(y.incidents,y.incidentsPrior))});
  const trendChart=chartFrame({title:tTitle,sub:t("fire.trend.sub"),label:tTitle+": "+trend.map(r=>r.year+" "+num(r.value)).join(", "),chart:columnChart(trend.map(r=>({label:r.year,v:r.value}))),
    table:table([{label:t("police.col.year")},{label:t("fire.fig.incidents"),num:true}],trend.map(r=>[esc(r.year),num(r.value)])),source:t("fire.trend.source")});
  const mixRows=[[t("fire.mix.false"),f.falseAlarms],[t("fire.mix.medical"),f.medical],[t("fire.mix.fires"),f.fires],[t("fire.mix.other"),other]];
  const mTitle=t("fire.mix.title",{share:share(f.falseAlarms/f.incidents)});
  const mixChart=chartFrame({title:mTitle,sub:t("fire.mix.sub"),label:mTitle+": "+mixRows.map(r=>r[0]+" "+num(r[1])).join(", "),
    chart:rankedBars(mixRows.map(([label,v],i)=>({label,v,accent:i===0,txt:`${num(v)}, ${share(v/f.incidents)}`}))),
    table:table([{label:t("fire.mix.col")},{label:t("police.col.count"),num:true},{label:t("police.col.share"),num:true}],mixRows.map(([l,v])=>[esc(l),num(v),share(v/f.incidents)])),source:t("fire.mix.source")});
  return wrap(pageHeader({title:t("view.ps-fire.title"),agency:t("agency.ofs"),bottom:t("view.ps-fire.bottom"),source:y.src,asOf:t("fire.asOf"),info:infoBtn("ps-fire")})
   +stack(figs+columns([[6,panel({title:t("fire.trend.panel"),info:infoBtn("fire-trend"),body:trendChart+`<p class="ps-note">${esc(t("fire.trend.note"))}</p>`})],[6,panel({title:t("fire.mix.panel"),info:infoBtn("fire-mix"),body:mixChart+`<p class="ps-note">${esc(t("fire.mix.note",{risk:f.maxRisk,base:f.maxRiskBase}))}</p>`})]])
   +columns([[6,note(t("fire.count.three",{calls:num(y.calls),incidents:num(y.incidents),apparatus:num(f.apparatus)}))],[6,note(t("fire.count.revised",{prior:num(y.callsPrior),old:num(f.calls)}))]])
   +srcCaption(y)));
}
