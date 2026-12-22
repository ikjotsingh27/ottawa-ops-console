/* Global search: results overlay under the top bar field (desktop) or a full-screen sheet (phones). Grouped results, 44 px rows, arrow keys and Enter, Escape returns focus. */
import {drawerOpen, openItem, openPanel, setInert} from "./drawer.js";
import {buildIndex, find} from "./find.js";
import {lang, t} from "./i18n/index.js";
import {go, sync} from "./router.js";
import {S, ctx} from "./state.js";
import {$, esc} from "./ui.js";
import {feed, localCrossings} from "./views/shared.js";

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

/* The index follows the live data and the lab, so it is rebuilt for each search. It takes a few milliseconds. */
const index=()=>buildIndex({city:ctx.D?.ott,police:ctx.POLICE,wards:ctx.WARDS,places:ctx.BASE?.places,lab:ctx.labReady?ctx.D.soc:null,lang,names:localCrossings(),live:Object.fromEntries(["weather","traffic","kev","cyber"].map(k=>[k,feed(k)?.data]))});
const GROUPS=["page","place","ward","number","offence","live","finding"];
const TRY=["ps-police","ps-live","soc-queue"];
export function doSearch(){
  const {input,box}=els(),q=input.value.trim();
  if(q.length<2){closeSearch();return}
  const hits=find(q,index(),400),best=[...new Set(hits.map(h=>h.kind))].sort((a,b)=>a===hits[0].kind?-1:b===hits[0].kind?1:GROUPS.indexOf(a)-GROUPS.indexOf(b));
  sch.res=[];
  box.innerHTML=best.map((k,gi)=>{
    const id=`sg-${box.id}-${gi}`,l=hits.filter(h=>h.kind===k).slice(0,k==="finding"?8:5);
    return`<div role="group" aria-labelledby="${id}"><div class="ui-results-group" id="${id}">${esc(t("search.g."+k))}</div>${l.map(r=>{const ix=sch.res.push(r)-1;return`<button type="button" role="option" id="${box.id}-o${ix}" data-ri="${ix}" aria-selected="false" tabindex="-1"><b${k==="finding"?' lang="en"':""}>${esc(r.title)}</b><span class="ui-results-sub">${esc(r.sub)}</span></button>`}).join("")}</div>`;
  }).join("")||`<div role="group"><p class="ui-results-none">${esc(t("nav.searchNone"))}</p>${TRY.map(v=>{const ix=sch.res.push({to:{view:v}})-1;return`<button type="button" role="option" id="${box.id}-o${ix}" data-ri="${ix}" aria-selected="false" tabindex="-1"><b>${esc(t("nav."+v))}</b></button>`}).join("")}</div>`;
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
  const o=r.to;
  if(o.open||o.panel){o.open?openItem(o.open,from):openPanel(o.panel,from);sync(true);return}
  if(o.ind)S.sel.ind=o.ind;
  go(o.view,{tab:o.tab,query:o.query});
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
