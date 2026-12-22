/* The side panel: a right pane on wide screens, a full screen sheet for findings and a bottom sheet for the rest on phones. It shows either a lab finding (openItem) or a named panel (openPanel). Focus moves in, stays in, Escape and Back close it, and focus returns to what opened it. */
import {t} from "./i18n/index.js";
import {MODSHORT} from "./routes.js";
import {S, ctx, markSeen, statusOf} from "./state.js";
import {$, applyVars, esc, icon, iocsOf, linkify, sevBadge} from "./ui.js";

/* Named panels, filled in by views/panels.js: id to () => ({title, html}). */
export const PANELS={};
/* Makes everything behind an overlay unreachable (keyboard and screen reader). The overlays themselves sit outside #page. */
export function setInert(on){const p=$("#page");if(p)p.inert=on}
export const drawerOpen=()=>$("#drawer").classList.contains("is-open");
export const findingText=i=>t("drawer.copyText",{code:i.code,title:i.title,sev:t("sev."+i.sev),tech:i.tech,tactic:i.tactic,state:t("state."+statusOf(i.k)),src:i.src});
const TABS=[["ev","drawer.tabEv"],["triage","drawer.tabTriage"],["logic","drawer.tabLogic"],["fp","drawer.tabFp"]];

/* One finding: what it is, its state, the evidence and what to do. Used by the panel and by the queue's reading pane. pre keeps element ids apart. */
export function findingHtml(i,pre="d"){
  const st=statusOf(i.k),tabs=TABS.filter(([id])=>i[id]),cur=tabs.some(([id])=>id===S.dtab)?S.dtab:"ev",iocs=iocsOf(i);
  return`<div class="ui-facts">${sevBadge(i.sev)}<span class="ui-mono" lang="en">${esc(i.tech)}</span><span lang="en">${esc(i.tactic)}</span></div>
   <div class="ui-seg" role="group" aria-label="${esc(t("drawer.triageState"))}">${["open","acknowledged","resolved"].map(s=>`<button type="button" id="${pre}st-${s}" data-setst="${s}" data-k="${i.k}" aria-pressed="${st===s}">${esc(t("state."+s))}</button>`).join("")}</div>
   <div class="ui-tabs" role="tablist">${tabs.map(([id,key])=>`<button type="button" class="ui-tab" role="tab" id="${pre}tab-${id}" data-dtab="${id}" aria-selected="${id===cur}" aria-controls="${pre}panel" tabindex="${id===cur?0:-1}">${esc(t(key))}</button>`).join("")}</div>
   <div role="tabpanel" id="${pre}panel" aria-labelledby="${pre}tab-${cur}"><pre class="ui-code"${cur==="logic"||cur==="ev"?' lang="en"':""}>${linkify(i[cur])}</pre></div>
   ${iocs.length?`<div class="ui-field"><span class="ui-label">${esc(t("drawer.indicators"))}</span><div class="ui-wrap">${iocs.map(x=>`<button type="button" class="ui-ioc" lang="en" data-enrich="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`:""}
   <p class="ui-caption">${esc(t("drawer.source",{src:i.src}))}</p>
   <div class="ui-actions"><button type="button" class="ui-btn" data-go="soc-m${i.num}">${esc(t("drawer.openModule",{n:i.num}))}</button><button type="button" class="ui-btn is-quiet" data-act="copy-finding" data-k="${i.k}">${esc(t("drawer.copy"))}</button></div>`;
}
const closeBtn=()=>`<button type="button" class="ui-btn is-quiet ui-drawer-close" id="dclose" data-act="close" aria-label="${esc(t("drawer.closeAria"))}">${icon("close")}${esc(t("drawer.close"))}</button>`;

function show(html,from,same,sheet){
  const pane=$("#pane"),was=drawerOpen(),a=was?document.activeElement:null,keep=a&&pane.contains(a)&&a.id?"#"+a.id:null,sy=pane.scrollTop;
  if(!was)S.drawerFrom=from||document.activeElement;
  pane.innerHTML=html;applyVars(pane);
  $("#drawer").classList.add("is-open");$("#drawer").classList.toggle("is-low",!!sheet);document.body.style.overflow="hidden";setInert(true);pane.scrollTop=same?sy:0;
  (keep&&pane.querySelector(keep)||$("#dclose")).focus({preventScroll:true});
}
/* from: the element that asked for the panel (focus goes back to it). Ignored when the panel is already open. */
export function openItem(k,from){
  const i=ctx.ITEMS.find(x=>x.k===k);if(!i)return;markSeen(k);
  const same=S.drawer===k;if(!drawerOpen())S.drawerKey=k;S.drawer=k;S.panel=null;
  show(`<div class="ui-drawer-head"><span class="ui-mono ui-drawer-code" lang="en">${esc(i.code)}</span><span class="ui-caption">${esc(t("drawer.module",{n:i.num}))} ${esc(MODSHORT[i.num])}</span>${closeBtn()}</div><h2 id="dh">${esc(i.title)}</h2>${findingHtml(i)}`,from,same);
}
export function openPanel(id,from){
  const p=PANELS[id]?.();if(!p)return;const same=S.panel===id;S.panel=id;S.drawer=null;
  show(`<div class="ui-drawer-head"><h2 id="dh">${esc(p.title)}</h2>${closeBtn()}</div>${p.html}`,from,same,true);
}
export function closeDrawer({restore=true}={}){
  if(!drawerOpen())return;
  $("#drawer").classList.remove("is-open");document.body.style.overflow="";setInert(false);
  const from=S.drawerFrom,k=S.drawerKey;S.drawer=null;S.panel=null;S.drawerFrom=null;S.drawerKey=null;
  if(!restore)return;
  const target=from&&from.isConnected&&from!==document.body?from:(k&&document.querySelector(`#main [data-open="${k}"]`))||$("#main h1")||$("#main");
  target.focus({preventScroll:true});
}
