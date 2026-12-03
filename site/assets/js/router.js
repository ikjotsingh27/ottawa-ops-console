/* Navigation (go, hash and popstate) and the render cycle. Hooks are registered by app.js so the router never imports the event layer. */
import {infoBtn} from "./info.js";
import {validView, viewLabel} from "./routes.js";
import {renderRail} from "./shell.js";
import {S} from "./state.js";
import {$, applyVars, labelStackCells} from "./ui.js";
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

export const hooks={afterRender(){},closeSearch(){}};
export function go(v,opts={}){if(!validView(v))v="home";S.view=v;if(opts.tab)S.tab[v]=opts.tab;if(location.hash.slice(1)!==v){try{history.pushState(null,"","#"+v)}catch{location.hash=v}}render();if(!opts.keepScroll)window.scrollTo({top:0});hooks.closeSearch()}
window.addEventListener("hashchange",()=>{const v=location.hash.slice(1)||"home";if(v!==S.view){S.view=validView(v)?v:"home";render()}});
window.addEventListener("popstate",()=>{const v=location.hash.slice(1)||"home";if(v!==S.view){S.view=validView(v)?v:"home";render()}});
export function render(){
  renderRail();
  const v=S.view;let h="";
  if(v==="home")h=vHome();else if(v==="ps-live")h=vLive();else if(v==="soc-feed")h=vFeed();else if(v==="ps-brief")h=vBrief();else if(v==="ps-police")h=vPolice();else if(v==="ps-fire")h=vFire();else if(v==="ps-para")h=vPara();else if(v==="ps-bylaw")h=vBylaw();else if(v==="ps-place")h=vPlace();else if(v==="ps-sources")h=vSources();
  else if(v==="soc-overview")h=vSocOverview();else if(v==="soc-queue")h=vQueue();else{const m=v.match(/^soc-m(\d+)$/);h=vModule(+m[1])}
  h=h.replace("</h1>",infoBtn(/^soc-m/.test(v)?"module":v)+"</h1>");
  $("#main").innerHTML=`<div class="view">${h}<p class="foot">Published figures and finished lab content only. Nothing here is a live dispatch or SIEM feed. Triage states and tool history are kept in this browser only.</p></div>`;
  document.title=viewLabel(v)+" · Operations Console";
  hooks.afterRender();
  const th=$("#top").offsetHeight;document.documentElement.style.setProperty("--toph",th+"px");
  labelStackCells($("#main"));applyVars($("#main"));
}
