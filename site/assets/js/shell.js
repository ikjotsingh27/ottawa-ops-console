/* Page chrome: skip link, top bar, section menu, phone tab bar, footer, day and night. All words come from the dictionary. */
import {freshness} from "./freshness.js";
import {lang, t} from "./i18n/index.js";
import {glyph} from "./icons.js";
import {SECTIONS, deskOf} from "./routes.js";
import {S, ctx, statusOf} from "./state.js";
import {$, esc, icon} from "./ui.js";

const SITE_URL="https://ikjotsingh.ca",REPO_URL="https://github.com/ikjotsingh27/ottawa-ops-console";
const DESKS=[["home","home","home"],["ps","ps-live","shield"],["soc","soc-overview","monitor"]];
export const openCount=num=>ctx.MOD[num].items.filter(i=>statusOf(i.k)==="open").length;
export const critOpen=num=>ctx.MOD[num].items.filter(i=>i.sev==="critical"&&statusOf(i.k)==="open").length;
const out=(href,txt)=>`<a href="${href}" rel="noopener">${esc(txt)}</a>`;

/* ---------- day and night ---------- */
const THEME="ops-theme",root=()=>document.documentElement;
export const isDark=()=>root().dataset.theme?root().dataset.theme==="dark":matchMedia("(prefers-color-scheme:dark)").matches;
export function toggleTheme(){const next=isDark()?"light":"dark";root().dataset.theme=next;try{localStorage.setItem(THEME,next)}catch{}themeLabel()}
function themeLabel(){for(const b of document.querySelectorAll('[data-act="theme"]')){const l=t(isDark()?"nav.day":"nav.night");b.setAttribute("aria-label",l);b.title=l;const s=b.querySelector("[data-l]");if(s)s.textContent=l}}

/* ---------- static parts, built once ---------- */
const footerHtml=()=>{
  const built=esc(t("footer.built",{portfolio:"{P}",code:"{C}"})).replace("{P}",out(SITE_URL,t("footer.portfolioLink"))).replace("{C}",out(REPO_URL,t("footer.codeLink")));
  return`<div class="ui-footer"><p>${esc(t("footer.independent"))}</p><p>${built} <a href="#about" data-go="about">${esc(t("nav.about"))}</a></p><p>${esc(t("footer.scope"))}</p>${lang==="fr"?`<p>${esc(t("footer.translation"))}</p>`:""}</div>`;
};
export function mountShell(){
  document.body.classList.add("ui-root");
  $("#skip").textContent=t("nav.skip");
  $("#top").innerHTML=`<div class="ui-top-in">
    <a class="ui-brand" href="#home" data-go="home" aria-label="${esc(t("brand.home"))}">${glyph()}<span>${esc(t("brand.name"))}</span></a>
    <nav class="ui-desks" aria-label="${esc(t("nav.desks"))}">${DESKS.map(([d,v])=>`<a href="#${v}" data-go="${v}" data-desk="${d}">${esc(t("desk."+d))}</a>`).join("")}</nav>
    <div class="ui-search" role="search"><span class="ui-search-ic">${icon("search")}</span><input id="q" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="results" placeholder="${esc(t("nav.search"))}" aria-label="${esc(t("nav.search"))}"><kbd class="ui-keycap" aria-hidden="true">/</kbd><div class="ui-results" id="results" role="listbox" aria-label="${esc(t("nav.search"))}"></div></div>
    <button type="button" class="ui-status-btn" id="livep" data-panel="feeds" aria-haspopup="dialog"></button>
    <button type="button" class="ui-iconbtn ui-wide" data-act="theme">${icon("half")}</button>
    <a class="ui-lang" id="lang"></a>
  </div>`;
  $("#sub").setAttribute("aria-label",t("nav.sections"));
  $("#tabbar").setAttribute("aria-label",t("nav.desks"));
  $("#tabbar").innerHTML=DESKS.map(([d,v,ic])=>`<a href="#${v}" data-go="${v}" data-desk="${d}">${icon(ic)}<span>${esc(t("tab."+d))}</span></a>`).join("")
    +`<button type="button" id="qbtn" data-act="search-open" aria-haspopup="dialog">${icon("search")}<span>${esc(t("nav.searchOpen"))}</span></button><button type="button" data-panel="more" data-desk="about" aria-haspopup="dialog">${icon("more")}<span>${esc(t("tab.more"))}</span></button>`;
  $("#foot").innerHTML=footerHtml();
  $("#main").innerHTML=`<p class="ui-small ui-loading">${esc(t("nav.loading"))}</p>`;
  $("#sheet").setAttribute("aria-label",t("nav.search"));
  $("#sheet").innerHTML=`<div class="ui-sheet-bar"><input id="qs" class="ui-input" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="results-s" placeholder="${esc(t("nav.search"))}" aria-label="${esc(t("nav.search"))}"><button type="button" class="ui-btn is-quiet" data-act="search-close">${esc(t("drawer.close"))}</button></div><div class="ui-results is-sheet" id="results-s" role="listbox" aria-label="${esc(t("nav.search"))}"></div>`;
  updateStatus();updateLang();themeLabel();
}

/* ---------- language link: same page and state in the other language ---------- */
const langHref=()=>(lang==="fr"?"../":"fr/")+location.hash;
export function updateLang(){
  const a=$("#lang");if(!a)return;const other=lang==="fr"?"en":"fr";
  a.href=langHref();a.lang=other;a.hreflang=other;a.setAttribute("aria-label",t("nav.langName"));a.textContent=t("nav.langShort");
}

/* ---------- live badge: green only when every feed is fresh ---------- */
export function updateStatus(){
  const el=$("#livep");if(!el)return;
  const srcs=Object.values(ctx.LIVE?.sources||{}),fs=srcs.map(s=>freshness(s)),late=fs.filter(f=>f.state!=="fresh").length;
  const state=!srcs.length||fs.every(f=>f.state==="stale")?"stale":late?"ageing":"fresh";
  const label=!srcs.length?t("nav.liveOffline"):late?t("nav.liveLate",{ok:srcs.length-late,total:srcs.length}):t("nav.live");
  el.className="ui-status-btn is-"+state;el.innerHTML=`<i aria-hidden="true"></i><span>${esc(label)}</span>`;
  el.setAttribute("aria-label",t("nav.liveAria",{label}));
}

/* ---------- which section and page is current ---------- */
export function renderNav(){
  const d=deskOf(S.view),sub=$("#sub"),cur=/^soc-m\d/.test(S.view)?"soc-modules":S.view;
  for(const a of document.querySelectorAll("[data-desk]:not(body)"))a.dataset.desk===d?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");
  const pages=SECTIONS[d];sub.hidden=!pages;if(!pages)return;
  if(sub.dataset.d!==d){sub.dataset.d=d;sub.innerHTML=`<div class="ui-sub-in">${pages.map(v=>`<a href="#${v}" data-go="${v}">${esc(t("nav."+v))}</a>`).join("")}</div>`}
  for(const a of sub.querySelectorAll("a"))a.dataset.go===cur?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");
  const on=sub.querySelector("[aria-current]"),box=sub.firstElementChild;
  if(on&&box.scrollWidth>box.clientWidth+1)box.scrollLeft=Math.max(0,on.offsetLeft-(box.clientWidth-on.offsetWidth)/2);
}
/* The phone "More" panel. */
export const moreHtml=()=>`<div class="ui-more-list"><button type="button" data-panel="feeds">${icon("dot")}<span>${esc(t("panel.feeds"))}</span></button><button type="button" data-act="theme">${icon("half")}<span data-l>${esc(t(isDark()?"nav.day":"nav.night"))}</span></button><a href="${esc(langHref())}" lang="${lang==="fr"?"en":"fr"}">${icon("globe")}<span>${esc(t("nav.langName"))}</span></a><a href="#ps-sources" data-go="ps-sources">${icon("check")}<span>${esc(t("nav.ps-sources"))}</span></a><a href="#about" data-go="about">${icon("info")}<span>${esc(t("nav.about"))}</span></a></div>`;
