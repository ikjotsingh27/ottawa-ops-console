/* The one sentence at the top of Home. Order: weather warnings, border waits, roads. Pure apart from the dictionary. */
import {liveWarnings} from "../feeds/weather.js";
import {t, tn} from "../i18n/index.js";
import {wait} from "../format.js";

export const LONG_WAIT=20;
const calmCase=s=>{const x=String(s).trim();return x===x.toUpperCase()?x.charAt(0)+x.slice(1).toLowerCase():x};
/* o: {warnings, border: [{name, travellers}], roads: [event]}, each null when that feed is missing. Returns {level: "calm"|"watch"|"none", alerts: [text], calm: text}. */
export function statusLine({warnings,border,roads},now=new Date()){
  const alerts=[],calm=[];
  /* Two of the same kind are named once. The weather panel lists each. */
  if(warnings){
    const w=liveWarnings(warnings,now);
    if(w.length)alerts.push(...[...new Set(w.map(x=>t("status.warning",{title:calmCase(x.title)})))].slice(0,2));else calm.push(t("status.noWarning"));
  }
  if(border){
    const long=border.filter(c=>c.travellers>=LONG_WAIT).sort((a,b)=>b.travellers-a.travellers);
    if(long.length)alerts.push(t("status.wait",{wait:wait(long[0].travellers),name:long[0].name}));else calm.push(t("status.noWait"));
  }
  /* Construction is often marked high priority for weeks, so only incidents count as news. */
  if(roads){
    const high=roads.filter(e=>e.kind==="incident"&&e.priority==="HIGH");
    if(high.length===1)alerts.push(t("status.road",{title:high[0].headline.replace(/\.$/,"")}));
    else if(high.length)alerts.push(tn("status.roads",high.length));else calm.push(t("status.noRoad"));
  }
  if(!alerts.length&&!calm.length)return{level:"none",alerts,calm:t("status.none")};
  if(!alerts.length&&calm.length===3)return{level:"calm",alerts,calm:t("status.calm")};
  return{level:alerts.length?"watch":"calm",alerts,calm:calm.join(" ")};
}
