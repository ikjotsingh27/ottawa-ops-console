/* Finding detail drawer: right panel up to 720 px, full-screen sheet on phones. Focus moves in, stays in (app.js calls trapTab), Escape closes, focus returns to the row that opened it. */
import {t} from "./i18n/index.js";
import {MODSHORT} from "./routes.js";
import {S, ctx, markSeen, statusOf} from "./state.js";
import {$, esc, icon, iocsOf, linkify, sevBadge} from "./ui.js";

/* Makes everything behind an overlay unreachable (keyboard and screen reader). The overlays themselves sit outside #page. */
export function setInert(on){const p=$("#page");if(p)p.inert=on}
export const drawerOpen=()=>$("#drawer").classList.contains("is-open");
export const findingText=i=>t("drawer.copyText",{code:i.code,title:i.title,sev:t("sev."+i.sev),tech:i.tech,tactic:i.tactic,state:t("state."+statusOf(i.k)),src:i.src});
const TABS=[["logic","drawer.tabLogic"],["ev","drawer.tabEv"],["triage","drawer.tabTriage"],["fp","drawer.tabFp"]];

/* ---------- detail drawer ---------- */
/* from: the element that asked for the drawer (focus goes back to it). Ignored when the drawer is already open. */
export function openItem(k,from){const i=ctx.ITEMS.find(x=>x.k===k);if(!i)return;markSeen(k);
  const pane=$("#pane"),wasOpen=drawerOpen(),same=wasOpen&&S.drawer===k;
  if(!wasOpen){S.drawerFrom=from||document.activeElement;S.drawerKey=k}
  /* Remember what had focus inside the pane so a re-render (tab or state change) keeps it. */
  const a=wasOpen?document.activeElement:null,keep=a&&pane.contains(a)?(a.id?"#"+a.id:a.dataset.setst?`[data-setst="${a.dataset.setst}"]`:null):null,sy=pane.scrollTop;
  S.drawer=k;const st=statusOf(k),tab=S.dtab||"ev";
  const sec=Object.fromEntries(TABS.map(([id,key])=>[id,[t(key),i[id]]]));
  const tabs=TABS.filter(([id])=>sec[id][1]);const cur=sec[tab]?.[1]?tab:"ev";
  const iocs=iocsOf(i),enText=cur==="logic"||cur==="ev";
  pane.innerHTML=`<div class="ui-drawer-head"><span class="ui-mono ui-drawer-code" lang="en">${esc(i.code)}</span><span class="ui-caption">${esc(t("drawer.module",{n:i.num}))} ${esc(MODSHORT[i.num])}</span><button type="button" class="ui-btn is-quiet ui-drawer-close" id="dclose" data-act="close" aria-label="${esc(t("drawer.closeAria"))}">${icon("close")}${esc(t("drawer.close"))}</button></div>
   <h2 id="dh">${esc(i.title)}</h2>
   <div class="ui-facts">${sevBadge(i.sev)}<span class="ui-mono" lang="en">${esc(i.tech)}</span><span lang="en">${esc(i.tactic)}</span></div>
   <p class="ui-caption">${esc(t("drawer.source",{src:i.src}))}</p>
   <div class="ui-field"><span class="ui-label" id="dstl">${esc(t("drawer.triageState"))}</span><div class="ui-seg" role="group" aria-labelledby="dstl">${["open","acknowledged","resolved"].map(s=>`<button type="button" data-setst="${s}" aria-pressed="${st===s}">${esc(t("state."+s))}</button>`).join("")}</div></div>
   ${iocs.length?`<div class="ui-field"><span class="ui-label">${esc(t("drawer.indicators"))}</span><div class="ui-wrap">${iocs.map(x=>`<button type="button" class="ui-ioc" lang="en" data-enrich="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`:""}
   <div class="ui-tabs" role="tablist">${tabs.map(([id,key])=>`<button type="button" class="ui-tab" role="tab" id="dtab-${id}" data-dtab="${id}" aria-selected="${id===cur}" aria-controls="dpanel" tabindex="${id===cur?0:-1}">${esc(t(key))}</button>`).join("")}</div>
   <div role="tabpanel" id="dpanel" aria-labelledby="dtab-${cur}"><pre class="ui-code"${enText?' lang="en"':""}>${linkify(sec[cur]?.[1]||i.ev)}</pre></div>
   <div class="ui-actions"><button type="button" class="ui-btn" data-go="soc-m${i.num}">${esc(t("drawer.openModule",{n:i.num}))}</button><button type="button" class="ui-btn is-quiet" data-act="copy-finding">${esc(t("drawer.copy"))}</button></div>`;
  $("#drawer").classList.add("is-open");document.body.style.overflow="hidden";setInert(true);pane.scrollTop=same?sy:0;
  (keep&&pane.querySelector(keep)||$("#dclose")).focus({preventScroll:true})}
export function closeDrawer({restore=true}={}){if(!drawerOpen())return;
  $("#drawer").classList.remove("is-open");document.body.style.overflow="";setInert(false);
  const from=S.drawerFrom,k=S.drawerKey;S.drawer=null;S.drawerFrom=null;S.drawerKey=null;
  if(!restore)return;
  /* The row may have been re-rendered while the drawer was open (state change): find it again by its finding key. */
  const target=from&&from.isConnected?from:(k&&document.querySelector(`#main [data-open="${k}"]`))||$("#main h1")||$("#main");
  target.focus({preventScroll:true})}
