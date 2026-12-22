/* Helpers shared by several views: the published figures, the indicator lookup and the live feeds in the page language. */
import {lang} from "../i18n/index.js";
import {ctx} from "../state.js";
import {L} from "../ui.js";

export const O=()=>ctx.D.ott;
export const ind=id=>O().INDICATORS.find(x=>x.id===id);
/* A live source and the data to show for it: the French copy when the page is French and it is good, otherwise English (flagged so the view can mark it lang="en"). null when the feed is missing. */
export function feed(id){
  const s=L(id);if(!s)return null;
  const fr=lang==="fr"&&s.fr?.ok&&s.fr.data?s.fr.data:null;
  return{source:s,data:fr?{...s.data,...fr}:s.data,en:lang==="fr"&&!fr};
}
export const enIf=(html,en)=>en?`<span lang="en">${html}</span>`:html;
/* Border names in French come as a list in the same order as the English rows. */
export function crossings(){
  const s=L("border"),list=s?.data?.crossings||[],names=lang==="fr"&&s?.fr?.data?.names;
  return list.map((c,i)=>names?.length===list.length?{...c,key:c.name,name:names[i].name||c.name}:{...c,key:c.name});
}
export const localCrossings=()=>crossings().filter(c=>c.local);
export const sentence=(s,l=lang)=>{s=String(s||"").trim();return s?s.charAt(0).toLocaleUpperCase(l)+s.slice(1).toLocaleLowerCase(l):""};
