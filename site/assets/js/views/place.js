/* Place and context view: three scales, two cautions and the national comparison. */
import {dec} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {chartFrame, columns, esc, pageHeader, panel, rankedBars, table} from "../ui.js";
import {O} from "./shared.js";
import {link, stack, wrap} from "./ps-parts.js";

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
   +panel({title:t("place.csi.panel"),info:infoBtn("csi"),body:chart})));
}
