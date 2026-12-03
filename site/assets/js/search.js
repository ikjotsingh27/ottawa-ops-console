/* Global search: results overlay under the top bar field (desktop) or a full-screen sheet (phones). Grouped results, 44 px rows, arrow keys and Enter, Escape returns focus. */
import {drawerOpen, openItem, setInert} from "./drawer.js";
import {num} from "./format.js";
import {t} from "./i18n/index.js";
import {go} from "./router.js";
import {MODSHORT, PSV} from "./routes.js";
import {S, ctx} from "./state.js";
import {$, SW, esc} from "./ui.js";
import {O} from "./views/shared.js";

export const sch={sT:null,sel:-1,res:[],from:null};
const sheetOpen=()=>$("#sheet").classList.contains("is-open");
/* The input and result box in use: the sheet on phones, the top bar field otherwise. */
const els=()=>sheetOpen()?{input:$("#qs"),box:$("#results-s")}:{input:$("#q"),box:$("#results")};
const fieldVisible=()=>$("#q").getClientRects().length>0;

export function closeSearch(){
  for(const [i,b] of [[$("#q"),$("#results")],[$("#qs"),$("#results-s")]]){b.classList.remove("is-open");if(b.id==="results")b.innerHTML="";i.setAttribute("aria-expanded","false");i.removeAttribute("aria-activedescendant")}
  sch.sel=-1;sch.res=[];
}
export function openSheet(from){
  sch.from=from||document.activeElement;const s=$("#sheet"),q=$("#qs");
  s.classList.add("is-open");setInert(true);document.body.style.overflow="hidden";q.value="";$("#results-s").innerHTML="";q.focus();
}
export function closeSheet({restore=true}={}){
  if(!sheetOpen())return;
  closeSearch();$("#sheet").classList.remove("is-open");setInert(false);if(!drawerOpen())document.body.style.overflow="";
  const f=sch.from&&sch.from.isConnected?sch.from:$("#qbtn");sch.from=null;if(restore)f.focus({preventScroll:true});
}
/* "/" key: focus the field, or open the sheet where the field is hidden. */
export function focusSearch(){if(fieldVisible()){sch.from=document.activeElement;$("#q").focus()}else openSheet($("#qbtn"))}

export function doSearch(){
  const {input,box}=els(),q=input.value.trim().toLowerCase();
  if(q.length<2){closeSearch();return}
  const o=O();
  const views=[["home",t("nav.home")],...PSV,["about",t("nav.about")],["soc-overview",t("nav.soc-overview")],["soc-feed",t("nav.soc-feed")],["soc-queue",t("nav.soc-queue")],...ctx.D.soc.map(m=>["soc-m"+m.num,m.title])].filter(([,l])=>l.toLowerCase().includes(q)).slice(0,5).map(([v,l])=>({go:v,t:l,s:t("search.kindSection")}));
  const inds=o.INDICATORS.filter(x=>(x.name+" "+x.note).toLowerCase().includes(q)).slice(0,5).map(x=>({ind:x.id,t:x.name,s:t("search.kindIndicator",{n:num(x.cy)})}));
  const srcs=o.SOURCES.filter(x=>(x.title+" "+x.kw).toLowerCase().includes(q)).slice(0,3).map(x=>({go:"ps-sources",t:x.title,s:t("search.kindSource")}));
  const its=ctx.ITEMS.filter(i=>(i.code+" "+i.title+" "+i.tech+" "+i.tactic+" "+i.src+" "+i.logic+" "+i.ev).toLowerCase().includes(q)).sort((a,b)=>SW[b.sev]-SW[a.sev]).slice(0,8).map(i=>({open:i.k,code:i.code,t:i.title,s:t("search.kindFinding",{module:MODSHORT[i.num],tech:i.tech,sev:t("sev."+i.sev)})}));
  const groups=[];
  if(views.length)groups.push(["search.sections",views]);if(inds.length)groups.push(["search.indicators",inds]);if(srcs.length)groups.push(["search.sources",srcs]);if(its.length)groups.push(["search.findings",its]);
  sch.res=groups.flatMap(g=>g[1]);let ix=0,gi=0;
  box.innerHTML=groups.length?groups.map(([h,l])=>{const id=`sg-${box.id}-${gi++}`;return`<div role="group" aria-labelledby="${id}"><div class="ui-results-group" id="${id}">${esc(t(h))}</div>${l.map(r=>`<button type="button" role="option" id="${box.id}-o${ix}" data-ri="${ix++}" aria-selected="false" tabindex="-1"><b>${r.code?`<span class="ui-mono" lang="en">${esc(r.code)}</span> `:""}${esc(r.t)}</b><span class="ui-results-sub">${esc(r.s)}</span></button>`).join("")}</div>`}).join(""):`<p class="ui-results-none">${esc(t("nav.searchNone"))}</p>`;
  box.classList.add("is-open");input.setAttribute("aria-expanded","true");input.removeAttribute("aria-activedescendant");sch.sel=-1;
}
function select(i){
  const {input,box}=els(),opts=[...box.querySelectorAll('[role="option"]')];if(!opts.length)return;
  sch.sel=Math.max(0,Math.min(opts.length-1,i));
  opts.forEach((b,j)=>b.setAttribute("aria-selected",String(j===sch.sel)));
  input.setAttribute("aria-activedescendant",opts[sch.sel].id);opts[sch.sel].scrollIntoView({block:"nearest"});
}
export function pickResult(r){
  if(!r)return;const sheet=sheetOpen(),from=sheet?$("#qbtn"):$("#q");
  if(sheet)closeSheet({restore:false});else{$("#q").value=""}
  closeSearch();
  if(r.open)openItem(r.open,from);else if(r.ind){S.sel.ind=r.ind;go("ps-police",{tab:"explore"})}else go(r.go);
}
/* Keys typed in either search input. Returns true when handled. */
export function searchKey(e){
  const id=e.target.id;if(id!=="q"&&id!=="qs")return false;
  const open=(id==="q"?$("#results"):$("#results-s")).classList.contains("is-open"),n=sch.res.length;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){if(!open)return false;e.preventDefault();select(sch.sel<0?(e.key==="ArrowDown"?0:n-1):sch.sel+(e.key==="ArrowDown"?1:-1));return true}
  if(e.key==="Enter"){if(open&&n){e.preventDefault();pickResult(sch.res[sch.sel<0?0:sch.sel])}return true}
  if(e.key==="Escape"){
    e.preventDefault();
    if(id==="qs")closeSheet();
    else{closeSearch();const f=sch.from;sch.from=null;if(f&&f.isConnected&&f!==e.target)f.focus({preventScroll:true})}
    return true;
  }
  return false;
}
