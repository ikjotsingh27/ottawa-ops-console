/* Paramedics view: Level Zero, hospital offload delay, response targets, volumes and programs. */
import {num, pct, ratio} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {change, chartFrame, columnChart, columns, esc, figureRow, meterList, pageHeader, panel, pill, table} from "../ui.js";
import {O} from "./shared.js";
import {srcCaption, stack, wrap} from "./ps-parts.js";

const pc=v=>pct(v/100);
export function vPara(){
  const p=O().PARA,lz=p.levelZero,y=O().Y2025.para,off=O().Y2025.offload;
  const lzTitle=t("para.lz.title",{n:num(y.levelZero)});
  const lzChart=chartFrame({title:lzTitle,sub:t("para.lz.sub"),label:lzTitle+": "+lz.map(r=>r.year+" "+num(r.minutes)).join(", "),chart:columnChart(lz.map(r=>({label:r.year,v:r.minutes}))),
    table:table([{label:t("police.col.year")},{label:t("para.lz.col"),num:true}],lz.map(r=>[esc(r.year),num(r.minutes)])),source:t("para.lz.source")});
  const hi=off.rows.reduce((b,r)=>r.hours>b.hours?r:b,off.rows[0]);
  const offTitle=t("para.off.title",{year:hi.year});
  const offChart=chartFrame({title:offTitle,sub:t("para.off.sub"),label:offTitle+": "+off.rows.map(r=>r.year+" "+num(r.hours)).join(", "),chart:columnChart(off.rows.map(r=>({label:r.year,v:r.hours}))),
    table:table([{label:t("police.col.year")},{label:t("para.off.col"),num:true}],off.rows.map(r=>[esc(r.year),num(r.hours)])),source:t("para.off.source")});
  const targets=[{label:t("para.t.ctas1"),win:t("para.t.win8"),v:y.ctas1,prior:y.ctas1Prior,target:y.ctas1Target},{label:t("para.t.ctas2"),win:t("para.t.winCouncil"),v:y.ctas2},{label:t("para.t.ctas3"),win:t("para.t.winCouncil"),v:y.ctas3}];
  const meters=meterList(targets.map(x=>({label:`${x.label}`,v:x.v/100,tick:x.target!=null?x.target/100:null,right:x.target!=null?pill(x.v>=x.target?"met":"missed")+`<span class="ps-fig">${esc(pc(x.v))}</span>`:`<span class="ps-fig">${esc(pc(x.v))}</span>`})));
  const tNote=`<ul class="ps-list">${targets.map(x=>`<li><b>${esc(x.label)}</b>: ${esc(x.win)}${x.target!=null?`, ${esc(t("para.t.target",{n:pc(x.target)}))}`:""}${x.prior?`. ${esc(t("para.t.was",{n:pc(x.prior)}))}`:""}</li>`).join("")}</ul>`;
  const figs=figureRow([
    {label:t("para.fig.calls"),value:num(p.calls),ctx:t("para.fig.callsCtx",{n:num(p.calls2023)}),change:change(ratio(p.calls,p.calls2023),{year:2023})},
    {label:t("para.fig.responses"),value:num(p.responses),ctx:t("para.fig.responsesCtx")},
    {label:t("para.fig.community"),value:num(p.patients),ctx:t("para.fig.visits",{n:num(p.visits)})},
    {label:t("para.fig.lz"),value:t("para.minutes",{n:num(y.levelZero)}),ctx:t("para.fig.lzCtx",{n:num(lz[1].minutes)})}]);
  const prog=columns([[4,panel({title:t("para.prog.mwrt"),body:`<p>${esc(t("para.prog.mwrtText"))}</p>`})],[4,panel({title:t("para.prog.market"),body:`<p>${esc(t("para.prog.marketText"))}</p>`})],[4,panel({title:t("para.prog.rural"),body:`<p>${esc(t("para.prog.ruralText"))}</p>`})]]);
  return wrap(pageHeader({title:t("view.ps-para.title"),agency:t("agency.ops2"),bottom:t("view.ps-para.bottom"),source:y.src,asOf:t("para.asOf"),info:infoBtn("ps-para")})
   +stack(columns([[6,panel({title:t("para.lz.panel"),info:infoBtn("levelzero"),body:lzChart+`<p class="ps-note">${esc(t("para.lz.note"))}</p>`})],[6,panel({title:t("para.off.panel"),info:infoBtn("offload"),body:offChart+`<p class="ps-note">${esc(t("para.off.note",{n:off.targetMin}))}</p>`})]])
   +panel({title:t("para.t.panel"),info:infoBtn("para-targets"),body:`<p class="ui-caption">${esc(t("para.t.sub"))}</p>`+meters+tNote})
   +figs+prog+srcCaption(y)+srcCaption(off)));
}
