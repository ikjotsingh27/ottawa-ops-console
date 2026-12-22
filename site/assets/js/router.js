/* Navigation and the render cycle. The link holds the page, tab, open item and filters. Hooks are registered by app.js so the router never imports the event layer. */
import {t} from "./i18n/index.js";
import {makeLink, parseLink} from "./link.js";
import {deskOf, needsLab, validView, viewLabel} from "./routes.js";
import {renderNav, updateLang} from "./shell.js";
import {S, ctx} from "./state.js";
import {$, applyVars, esc, labelStackCells} from "./ui.js";
import {Idiomorph} from "./vendor/idiomorph.js";
import {vAbout} from "./views/about.js";
import {vBrief} from "./views/brief.js";
import {vBylaw} from "./views/bylaw.js";
import {vLive} from "./views/conditions.js";
import {vFeed} from "./views/feed.js";
import {vFire} from "./views/fire.js";
import {vHome} from "./views/home.js";
import {vModule} from "./views/module.js";
import {vModules, vSocOverview} from "./views/soc-overview.js";
import {vPara} from "./views/para.js";
import {vPolice} from "./views/police.js";
import {vQueue} from "./views/queue.js";
import {vSources} from "./views/sources.js";

const VIEWS={home:vHome,about:vAbout,"ps-live":vLive,"ps-police":vPolice,"ps-fire":vFire,"ps-para":vPara,"ps-bylaw":vBylaw,"ps-brief":vBrief,"ps-sources":vSources,"soc-overview":vSocOverview,"soc-queue":vQueue,"soc-feed":vFeed,"soc-modules":vModules};
export const hooks={afterRender(){},closeSearch(){},openItem(){},closeItem(){},ensureLab(){}};
export const calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;

/* Focus lands on the page h1 after a route change (tabindex -1 so it takes focus but is not a tab stop). */
export function focusH1(){const h=$("#main h1");if(h)h.focus({preventScroll:true})}
const itemId=()=>S.drawer?ctx.ITEMS.find(i=>i.k===S.drawer)?.code:S.panel||(S.view==="soc-queue"&&S.sel.finding?ctx.ITEMS.find(i=>i.k===S.sel.finding)?.code:"")||"";
export const here=()=>makeLink({view:S.view,tab:S.tab[S.view],item:itemId(),query:S.q[S.view]});
/* Writes the state to the address bar. push adds a history step, otherwise the current one is replaced. */
export function sync(push=false){
  const url=here(),old=location.hash||"#home";
  if(url!==old)try{history[push?"pushState":"replaceState"]({step:push||!!history.state?.step},"",url)}catch{}
  updateLang();
}
function apply(l){
  S.view=l.view;
  if(l.tab)S.tab[l.view]=l.tab;else delete S.tab[l.view];
  S.q[l.view]={...l.query};
}
/* Call once at start-up. Returns the item named in the link, if any. */
export function initRoute(){const l=parseLink(location.hash);apply(l);try{history.replaceState({},"",makeLink(l))}catch{}return l.item}
/* o: {tab, query, keepScroll}. */
export function go(v,o={}){
  if(!validView(v))v="home";
  const same=S.view===v;
  apply({view:v,tab:o.tab||"",query:o.query||{}});S.sel.finding=null;sync(true);
  const show=()=>{render();focusH1();if(!o.keepScroll)window.scrollTo({top:0})};
  if(!same&&document.startViewTransition&&!calm())document.startViewTransition(show);else show();
  hooks.closeSearch();
}
/* Back, forward and typed links. */
function onNav(e){
  const l=parseLink(location.hash),was=S.view;
  if(here()===makeLink(l))return;
  hooks.closeItem();
  const item=l.item;apply(l);render();
  if(was!==S.view){focusH1();if(!(e.type==="popstate"&&e.state))window.scrollTo({top:0})}
  if(item)hooks.openItem(item);
  hooks.closeSearch();
}
window.addEventListener("popstate",onNav);window.addEventListener("hashchange",onNav);

let shown="";
export function render(){
  renderNav();
  const v=S.view,m=v.match(/^soc-m(\d+)$/),wait=needsLab(v)&&!ctx.labReady;
  if(wait)hooks.ensureLab();
  let h=wait?`<header class="ui-page-head"><h1 tabindex="-1">${esc(viewLabel(v))}</h1><p class="ui-small" role="status">${esc(t("nav.loadingLab"))}</p></header>`:m?vModule(+m[1]):VIEWS[v]();
  h=`<div class="view${v==="home"?" is-full":""}">${h}</div>`;
  const main=$("#main");
  /* Same page: change only what differs, so focus, scroll and open menus stay put. */
  if(shown===v)Idiomorph.morph(main,h,{morphStyle:"innerHTML",ignoreActiveValue:true,callbacks:{beforeAttributeUpdated:(name,node)=>!(name==="open"&&node.tagName==="DETAILS")}});
  else main.innerHTML=h;
  shown=v;
  main.querySelector("h1")?.setAttribute("tabindex","-1");
  document.body.dataset.desk=deskOf(v);
  document.title=t("title.suffix",{view:viewLabel(v)});
  updateLang();hooks.afterRender();
  labelStackCells(main);applyVars(main);
}
export {validView, viewLabel};
