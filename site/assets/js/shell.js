/* Page chrome: skip link, top bar (brand, desk switch, search, live status, language link), section rail or chip row, footer. All words come from the dictionary. */
import {age} from "./format.js";
import {freshness} from "./freshness.js";
import {t, tn, lang} from "./i18n/index.js";
import {glyph} from "./icons.js";
import {MODSHORT, PSV, deskOf} from "./routes.js";
import {S, ctx, statusOf} from "./state.js";
import {$, applyVars, esc, icon} from "./ui.js";

const SITE_URL="https://ikjotsingh.ca",REPO_URL="https://github.com/ikjotsingh27/ottawa-ops-console";
const DESKS=[["home","home"],["ps","ps-live"],["soc","soc-overview"]];
export function openCount(num){return ctx.MOD[num].items.filter(i=>statusOf(i.k)==="open").length}
export function critOpen(num){return ctx.MOD[num].items.filter(i=>i.sev==="critical"&&statusOf(i.k)==="open").length}

/* ---------- static parts, built once ---------- */
const desksHtml=cls=>`<nav class="ui-desks ${cls}" aria-label="${esc(t("nav.desks"))}">${DESKS.map(([d,v])=>`<button type="button" data-go="${v}" data-desk="${d}">${esc(t("desk."+d))}</button>`).join("")}</nav>`;
const footerHtml=()=>{
  const link=(href,txt)=>`<a href="${href}" rel="noopener">${esc(txt)}</a>`;
  const built=esc(t("footer.built",{portfolio:"{P}",code:"{C}"})).replace("{P}",link(SITE_URL,t("footer.portfolioLink"))).replace("{C}",link(REPO_URL,t("footer.codeLink")));
  return`<div class="ui-footer"><p>${esc(t("footer.independent"))}</p><p>${built}</p><p>${esc(t("footer.scope"))}</p>${lang==="fr"?`<p>${esc(t("footer.translation"))}</p>`:""}</div>`;
};
export function mountShell(){
  document.documentElement.classList.add("ui-root");document.body.classList.add("ui-root");
  $("#skip").textContent=t("nav.skip");
  $("#top").innerHTML=`<div class="ui-top-in">
    <a class="ui-brand" href="#home" data-go="home" aria-label="${esc(t("brand.name"))}">${glyph()}<span class="ui-brand-text"><span class="ui-brand-name">${esc(t("brand.name"))}</span><span class="ui-brand-sub">${esc(t("brand.sub"))}</span></span></a>
    <span class="ui-desk-name" id="deskname"></span>
    ${desksHtml("ui-desks-top")}
    <div class="ui-search" role="search"><input id="q" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="results" placeholder="${esc(t("nav.search"))}" aria-label="${esc(t("nav.search"))}"><kbd class="ui-keycap" aria-hidden="true">/</kbd><div class="ui-results" id="results" role="listbox" aria-label="${esc(t("nav.search"))}"></div></div>
    <button type="button" class="ui-search-btn" id="qbtn" data-act="search-open" aria-haspopup="dialog" aria-label="${esc(t("nav.searchOpen"))}">${icon("search")}</button>
    <button type="button" class="ui-status-btn" id="livep" data-go="ps-live"></button>
    <a class="ui-lang" id="lang"></a>
  </div>`;
  $("#deskrow").innerHTML=desksHtml("ui-desks-row");
  $("#rail").setAttribute("aria-label",t("nav.sections"));
  $("#foot").innerHTML=footerHtml();
  $("#main").innerHTML=`<p class="ui-small">${esc(t("nav.loading"))}…</p>`;
  $("#sheet").setAttribute("aria-label",t("nav.search"));
  $("#sheet").innerHTML=`<div class="ui-sheet-bar"><input id="qs" class="ui-input" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="results-s" placeholder="${esc(t("nav.search"))}" aria-label="${esc(t("nav.search"))}"><button type="button" class="ui-btn is-quiet" data-act="search-close">${esc(t("drawer.close"))}</button></div><div class="ui-results is-sheet" id="results-s" role="listbox" aria-label="${esc(t("nav.search"))}"></div>`;
  updateStatus();updateLang();
}

/* ---------- language link: same view in the other language, refreshed on every route change ---------- */
export function updateLang(){
  const a=$("#lang");if(!a)return;const other=lang==="fr"?"en":"fr";
  a.href=(lang==="fr"?"../":"fr/")+location.hash;a.setAttribute("lang",other);a.setAttribute("hreflang",other);a.setAttribute("aria-label",t("nav.langName"));
  a.innerHTML=`<span class="ui-lang-full">${esc(t("nav.langName"))}</span><span class="ui-lang-short" aria-hidden="true">${esc(t("nav.langShort"))}</span>`;
}

/* ---------- live status button: worst feed state, working feeds, oldest reading ---------- */
export function updateStatus(){
  const el=$("#livep");if(!el)return;
  const srcs=Object.values(ctx.LIVE?.sources||{}),now=Date.now();
  if(!srcs.length){
    el.setAttribute("aria-label",t("nav.liveAriaOffline"));
    el.innerHTML=`<span class="ui-status-icon is-stale">${icon("alert")}</span><span class="ui-status-gauge ui-gauge is-compact is-stale"><span class="ui-gauge-track"><span class="ui-gauge-fill" data-fill="0"></span></span></span><span class="ui-status-text"><b>${esc(t("nav.liveOffline"))}</b></span>`;applyVars(el);return;
  }
  const fs=srcs.map(s=>freshness(s,now)),ok=srcs.filter(s=>s.ok).length;
  const rank={fresh:0,ageing:1,stale:2},state=fs.reduce((w,f)=>rank[f.state]>rank[w]?f.state:w,"fresh");
  const oldest=fs.reduce((m,f)=>f.ageMin==null?m:Math.max(m,f.ageMin),0),oldestIso=new Date(now-oldest*60000).toISOString();
  const ageTxt=age(oldestIso,now),fill=Math.max(0,1-oldest/360)*100,ic={fresh:"check",ageing:"half",stale:"alert"}[state];
  el.setAttribute("aria-label",t("nav.liveAria",{ok,total:srcs.length,age:ageTxt}));
  el.innerHTML=`<span class="ui-status-icon is-${state}">${icon(ic)}</span><span class="ui-status-gauge ui-gauge is-compact is-${state}"><span class="ui-gauge-track"><span class="ui-gauge-fill" data-fill="${fill.toFixed(1)}"></span></span></span><span class="ui-status-text"><b>${esc(t("nav.liveStatus",{ok,total:srcs.length}))}</b><small>${esc(t("nav.liveOldest",{age:ageTxt}))}</small></span>`;
  applyVars(el);
}
export const updatePill=updateStatus;

/* ---------- desk switch, section rail and phone chip row ---------- */
const cnt=(n,crit)=>n==null?"":crit
  ?`<span class="ui-count is-critical">${icon("diamond")}<span aria-hidden="true">${n}</span><span class="ui-sr">${esc(tn("findings.critOpen",n))}</span></span>`
  :`<span class="ui-count"><span aria-hidden="true">${n}</span><span class="ui-sr">${esc(tn("findings.open",n))}</span></span>`;
const item=(v,label,n,crit)=>`<button type="button" class="ui-rail-item" data-go="${v}"${S.view===v?' aria-current="page"':""}><span class="ui-rail-label">${esc(label)}</span>${cnt(n,crit)}</button>`;
const group=(head,items)=>`<div class="ui-rail-group"><p class="ui-rail-head">${esc(head)}</p>${items}</div>`;
let lastRailView=null,lastScroll=0;
export function renderRail(){
  const d=deskOf(S.view),openAll=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length;let h="";
  if(d==="home")h=group(t("nav.desks"),[item("home",t("nav.home")),item("about",t("nav.about")),item("ps-live",t("nav.ps-live")),item("ps-brief",t("nav.ps-brief")),item("soc-feed",t("nav.soc-feed")),item("soc-overview",t("nav.soc-overview")),item("soc-queue",t("nav.soc-queue"),openAll)].join(""));
  else if(d==="ps")h=group(t("rail.ps"),PSV.map(([v,l])=>item(v,l)).join(""));
  else{
    h=group(t("rail.soc"),item("soc-overview",t("nav.overview"))+item("soc-feed",t("nav.soc-feed"))+item("soc-queue",t("nav.soc-queue"),openAll));
    for(const c of [...new Set(ctx.D.soc.map(m=>m.cat))])h+=group(c,ctx.D.soc.filter(m=>m.cat===c).map(m=>{const co=critOpen(m.num);return item("soc-m"+m.num,m.num+". "+MODSHORT[m.num],co||openCount(m.num),co>0)}).join(""));
  }
  const rail=$("#rail"),keep=rail.scrollLeft;rail.innerHTML=h;
  document.querySelectorAll(".ui-desks button").forEach(x=>{if(x.dataset.desk===d)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});
  $("#deskname").textContent=t("desk."+d);
  /* Chip row (under 1100 px): keep the user's scroll within a view, centre the current chip on a new view. */
  if(rail.scrollWidth>rail.clientWidth+1){
    if(lastRailView===S.view)rail.scrollLeft=keep;
    else{const cur=rail.querySelector('[aria-current="page"]');if(cur)rail.scrollLeft=Math.max(0,cur.offsetLeft-(rail.clientWidth-cur.offsetWidth)/2)}
  }
  lastRailView=S.view;
}
