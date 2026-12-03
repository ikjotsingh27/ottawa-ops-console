/* Info panels: the "what am I looking at" popover (bottom sheet on phones). Handles the legacy .ibtn and the new .ui-info buttons: both carry data-info.
   Page text comes from the dictionary keys info.<key>.title|what|source|cadence|read when present. All page text lives in the dictionary. */
import {t} from "./i18n/index.js";
import {S, ctx} from "./state.js";
import {$, esc, icon, infoButton} from "./ui.js";

/* ============ INFO PANELS ============ */
const BTN="[data-info]";
const dictHas=key=>t("info."+key+".what")!=="info."+key+".what";
/* Returns {title, what, source, cadence, read} for a key, or null. */
function entry(key){
  let x=null;
  if(dictHas(key))x={title:t("info."+key+".title"),what:t("info."+key+".what"),source:t("info."+key+".source"),cadence:t("info."+key+".cadence"),read:t("info."+key+".read")};
  
  if(x&&key==="module"){const n=+S.view.slice(5);x.title=t("pop.moduleTitle",{n,title:ctx.MOD[n]?.title||""})}
  return x;
}
export const hasInfo=key=>dictHas(key);
export function infoBtn(key){const x=entry(key);return x?infoButton(key,x.title):""}
const phone=()=>matchMedia("(max-width:719px)").matches;
export function openInfo(key,btn){const x=entry(key);if(!x)return;const pop=$("#pop");
 const part=(k,v)=>`<dt>${esc(t("pop."+k))}</dt><dd>${esc(v)}</dd>`;
 pop.innerHTML=`<button type="button" class="ui-pop-close" data-act="info-close" aria-label="${esc(t("pop.close"))}">${icon("close")}</button><p class="ui-pop-title" id="poph">${esc(x.title)}</p><dl>${part("what",x.what)}${part("source",x.source)}${part("cadence",x.cadence)}${part("read",x.read)}</dl>`;
 document.querySelectorAll(BTN+"[aria-expanded=true]").forEach(b=>b.setAttribute("aria-expanded","false"));
 btn.setAttribute("aria-expanded","true");S.infoBtn=btn;pop.classList.add("is-open");placeInfo();pop.querySelector(".ui-pop-close").focus({preventScroll:true})}
/* Desktop: under its button, in page coordinates so it scrolls with the page. Phones: CSS bottom sheet. */
export function placeInfo(){const pop=$("#pop"),btn=S.infoBtn;if(!btn||!btn.isConnected){closeInfo();return}
 if(phone()){pop.style.left="";pop.style.top="";return}
 const r=btn.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
 const left=Math.min(Math.max(12,r.left-20),innerWidth-pw-12);let top=r.bottom+8;if(top+ph>innerHeight-12&&r.top-ph-8>=12)top=r.top-ph-8;
 pop.style.left=left+scrollX+"px";pop.style.top=top+scrollY+"px"}
export const infoOpen=()=>$("#pop").classList.contains("is-open");
export function closeInfo({restore=true}={}){const pop=$("#pop");if(!pop.classList.contains("is-open"))return;pop.classList.remove("is-open");const b=S.infoBtn;S.infoBtn=null;
 if(b){b.setAttribute("aria-expanded","false");if(restore&&b.isConnected&&(pop.contains(document.activeElement)||document.activeElement===document.body))b.focus({preventScroll:true})}}
