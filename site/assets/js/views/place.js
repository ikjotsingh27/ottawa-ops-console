/* Place and context view: three scales, two cautions and the national comparison. */
import {day, dec, num, ratio} from "../format.js";
import {infoBtn} from "../info.js";
import {lang, t} from "../i18n/index.js";
import {ctx} from "../state.js";
import {L, chartFrame, columns, esc, pageHeader, panel, rankedBars, table} from "../ui.js";
import {O} from "./shared.js";
import {cmp, link, note, stack, wrap} from "./ps-parts.js";

function wards(){
  const d=L("ops")?.data;if(!d?.wards||!ctx.WARDS)return"";
  const row=(name,x)=>[esc(name),num(x.ytd),num(x.prior),x.prior>=20?cmp(ratio(x.ytd,x.prior),"lower-better"):esc(t("police.few"))],w=ctx.WARDS,prev=d.year-1;
  const title=t("place.wards.title",{year:d.year,date:day(d.asOf+"T17:00:00Z")});
  return panel({title,body:`<p class="ui-caption ps-lead">${esc(t("place.wards.sub"))}</p>`+table([{label:t("place.wards.col")},{label:t("police.ytd.colYtd",{year:d.year}),num:true},{label:t("police.ytd.colSame",{year:prev}),num:true},{label:t("police.col.change"),num:true}],[...d.wards].sort((a,b)=>b.ytd-a.ytd).map(x=>row(lang==="fr"?w[x.ward].nameFr:w[x.ward].name,x)).concat([row(t("place.wards.none"),d.noWard)]),{label:title})+note(t("police.caution"))});
}
export function vPlace(){
  const s=O().Y2025.statcan,fx=n=>dec(n,1);
  const scale=(n,name,text,url,label)=>panel({body:`<p class="ui-caption">${esc(t("place.scale",{n}))}</p><h2>${esc(name)}</h2><p>${esc(text)}</p>${url?`<p>${link(url,label)}</p>`:""}`});
  const rows=[[t("place.csi.ottawa"),s.ottawaCsi],[t("place.csi.canada"),s.canadaCsi]];
  const title=t("place.csi.title",{a:fx(s.ottawaCsi),b:fx(s.canadaCsi)});
  const chart=chartFrame({title,sub:t("place.csi.sub"),label:title,chart:rankedBars(rows.map(([label,v],i)=>({label,v,accent:i===0,txt:fx(v)})),{sort:false}),
    table:table([{label:t("place.csi.col")},{label:t("place.csi.index"),num:true}],rows.map(([l,v])=>[esc(l),fx(v)])),source:t("place.csi.source")});
  return wrap(pageHeader({title:t("view.ps-place.title"),bottom:t("view.ps-place.bottom"),source:t("place.source"),info:infoBtn("ps-place")})
   +stack(columns([[4,scale(1,t("place.city"),t("place.cityText"))],[4,scale(2,t("place.ward"),t("place.wardText"),"https://data.ottawapolice.ca","data.ottawapolice.ca")],[4,scale(3,t("place.hood"),t("place.hoodText"),"https://ons-sqo.ca","ons-sqo.ca")]])
   +columns([[6,panel({title:t("place.geo.title"),body:`<p>${esc(t("place.geo.text"))}</p>`})],[6,panel({title:t("place.rank.title"),body:`<p>${esc(t("place.rank.text"))}</p>`})]])
   +wards()+panel({title:t("place.csi.panel"),info:infoBtn("csi"),body:chart})));
}
