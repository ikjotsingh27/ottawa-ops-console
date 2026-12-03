/* Navigation (go, hash and popstate) and the render cycle. Hooks are registered by app.js so the router never imports the event layer. */
import {t} from "./i18n/index.js";
import {infoBtn} from "./info.js";
import {ROUTES, validView, viewLabel} from "./routes.js";
import {renderRail, updateLang} from "./shell.js";
import {S} from "./state.js";
import {$, applyVars, esc, labelStackCells} from "./ui.js";
import {vAbout} from "./views/about.js";
import {vBrief} from "./views/brief.js";
import {vBylaw} from "./views/bylaw.js";
import {vLive} from "./views/conditions.js";
import {vFeed} from "./views/feed.js";
import {vFire} from "./views/fire.js";
import {vHome} from "./views/home.js";
import {vModule} from "./views/module.js";
import {vPara} from "./views/para.js";
import {vPlace} from "./views/place.js";
import {vPolice} from "./views/police.js";
import {vQueue} from "./views/queue.js";
import {vSocOverview} from "./views/soc-overview.js";
import {vSources} from "./views/sources.js";

export {ROUTES, validView, viewLabel};
export const hooks={afterRender(){},closeSearch(){}};
/* Focus lands on the page h1 after a route change (tabindex -1 so it takes focus but is not a tab stop). */
export function focusH1(){const h=$("#main h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}}
let navIdx=0;
/* Call once at start-up: marks the first history entry (so back and forward can be told apart from a typed hash), sends nonsense hashes to Home and returns the view. */
export function initRoute(){
  const raw=location.hash.slice(1),v=validView(raw)?raw:"home";
  try{history.replaceState({i:0},"",raw&&v!==raw?"#home":location.href)}catch{}
  return v;
}
export function go(v,opts={}){
  if(!validView(v))v="home";S.view=v;if(opts.tab)S.tab[v]=opts.tab;
  if(location.hash.slice(1)!==v){try{history.pushState({i:++navIdx},"","#"+v)}catch{location.hash=v}}
  render();focusH1();if(!opts.keepScroll)window.scrollTo({top:0});hooks.closeSearch();
}
/* Back, forward and typed hashes. A history entry made by go() carries state: those (back and forward) keep the scroll position; a typed hash scrolls to the top. */
function onNav(e){
  const raw=location.hash.slice(1)||"home",ok=validView(raw),v=ok?raw:"home";
  if(!ok){try{history.replaceState(history.state,"","#home")}catch{}}
  if(ok&&v===S.view)return;
  S.view=v;render();focusH1();
  if(!(e.type==="popstate"&&e.state))window.scrollTo({top:0});
  hooks.closeSearch();
}
window.addEventListener("popstate",onNav);window.addEventListener("hashchange",onNav);
/* A view normally renders its own h1 (pageHeader does). If one does not, show the view name as the h1. */
function ensureH1(root,v){if(!root.querySelector("h1")){const view=root.querySelector(".view")||root;view.insertAdjacentHTML("afterbegin",`<h1 class="ui-h1-fallback" tabindex="-1">${esc(viewLabel(v))}</h1>`)}root.querySelector("h1").setAttribute("tabindex","-1")}
export function render(){
  renderRail();
  const v=S.view;let h="";
  if(v==="home")h=vHome();else if(v==="about")h=vAbout();else if(v==="ps-live")h=vLive();else if(v==="soc-feed")h=vFeed();else if(v==="ps-brief")h=vBrief();else if(v==="ps-police")h=vPolice();else if(v==="ps-fire")h=vFire();else if(v==="ps-para")h=vPara();else if(v==="ps-bylaw")h=vBylaw();else if(v==="ps-place")h=vPlace();else if(v==="ps-sources")h=vSources();
  else if(v==="soc-overview")h=vSocOverview();else if(v==="soc-queue")h=vQueue();else{const m=v.match(/^soc-m(\d+)$/);h=vModule(+m[1])}
  /* Legacy views get an info button on their h1; views built with pageHeader() place their own. */
  if(!h.includes("ui-page-head")){const e=h.indexOf("</h1>");if(e>=0&&!h.slice(0,e).includes("data-info="))h=h.slice(0,e)+infoBtn(/^soc-m/.test(v)?"module":v)+h.slice(e)}
  const main=$("#main");main.innerHTML=`<div class="view">${h}</div>`;ensureH1(main,v);
  document.title=t("title.suffix",{view:viewLabel(v)});
  updateLang();
  hooks.afterRender();
  labelStackCells(main);applyVars(main);
}
