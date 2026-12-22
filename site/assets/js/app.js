/* Entry point: delegated event listeners and start-up. */
import {loadBase, loadCity, loadLab, loadPolice, loadStreets, loadWards} from "./data.js";
import {refreshDirect} from "./direct.js";
import {PANELS, closeDrawer, drawerOpen, findingText, openItem, openPanel} from "./drawer.js";
import {closeInfo, infoOpen, openInfo} from "./info.js";
import {loadLive} from "./live.js";
import {csvOf} from "./charts.js";
import {moveWard, placeOf} from "./map.js";
import {flyBox, flyPreset, onStreets, paint, setView, step, viewFor} from "./map-view.js";
import {go, hooks, initRoute, render, sync} from "./router.js";
import {closeSearch, closeSheet, doSearch, focusSearch, openSheet, pickResult, sch, searchKey} from "./search.js";
import {mountShell, toggleTheme, updateStatus} from "./shell.js";
import {lang, t as t_} from "./i18n/index.js";
import {P, Q, S, ctx, save, setStatus} from "./state.js";
import {$, copy, notice, tabKeys, toggleChart, trapTab} from "./ui.js";
import {runDet} from "./tools/detection.js";
import {runEnrich} from "./tools/enrich.js";
import {runHunt} from "./tools/hunts.js";
import {runLogs} from "./tools/logs.js";
import {vulnOrder} from "./tools/patch.js";
import {PHS, runPhish} from "./tools/phishing.js";
import {runYara} from "./tools/yara.js";
import {sitrep} from "./views/home.js";
import {reportText} from "./views/module.js";
import "./views/panels.js";
import {queueList, queueWide} from "./views/queue.js";
import {feed} from "./views/shared.js";

const ROOT=new URL("../../",import.meta.url);
mountShell();
hooks.closeSearch=closeSearch;
hooks.closeItem=()=>{closeInfo({restore:false});closeDrawer()};
hooks.openItem=openLinked;
hooks.afterRender=()=>{showPlace();paint();if(S.sel.eqAuto&&$("#eq")){S.sel.eqAuto=false;runEnrich(S.sel.eq)}};

/* ============ LAB DATA ============ */
/* Loads the lab once, then draws the page that was waiting for it. */
export async function ensureLab(){
  if(ctx.labReady)return;
  let d;try{d=await loadLab(ROOT,lang)}catch{$("#main").innerHTML=notice({text:t_("err.labNotLoaded")});return}
  if(ctx.labReady)return;
  ctx.D.soc=d.soc;d.soc.forEach(m=>{ctx.MOD[m.num]=m;m.items.forEach((i,ix)=>{i.k=m.num+":"+ix;i.num=m.num;ctx.ITEMS.push(i);ctx.BYCODE[i.code]=i})});
  ctx.CODE_RE=new RegExp(`\\b(?:${[...new Set(ctx.ITEMS.map(i=>i.code.split("-")[0]))].join("|")})-\\d{2}\\b`,"g");
  ctx.labReady=true;
  if(/^(home$|soc-)/.test(S.view))render();
  if(waiting){const w=waiting;waiting=null;openLinked(w)}
}
hooks.ensureLab=ensureLab;
/* An item named in a link: a panel, or a finding by its code. */
let waiting=null;
function openLinked(id){
  if(PANELS[id]){openPanel(id);return}
  if(!/^[A-Z]+-\d+$/.test(id))return;
  if(!ctx.labReady){waiting=id;ensureLab();return}
  const i=ctx.BYCODE[id];if(!i)return;
  if(queueWide()){S.sel.finding=i.k;render()}else openItem(i.k);
}
/* Opens a finding from a row or a code. The queue shows it beside the list on wide screens. */
async function showFinding(k,from){
  await ensureLab();S.dtab="ev";
  if(queueWide()&&!drawerOpen()){S.sel.finding=k;sync();render();return}
  const push=!drawerOpen();openItem(k,from);sync(push);
}
/* Closing takes back the history step that opening added, so Back never lands on the same page twice. */
function closeAll(){const pushed=history.state?.step;closeDrawer();if(pushed)history.back();else sync()}

/* ============ EVENTS ============ */
const ACTS="[data-info],[data-role],[data-tpri],[data-go],[data-act],[data-tab],[data-panel],[data-open],[data-ind],[data-srcg],[data-set],[data-zoom],[data-mz],[data-ev],[data-ward],[data-qsev],[data-qst],[data-msev],[data-setst],[data-dtab],[data-enrich],[data-lqs],[data-hunt],[data-sbx],[data-vmove],[data-phs],[data-ri],[data-item]";
/* Sets one filter. "" clears it. Kept in the link. */
function setQ(key,value){const q=Q();if(value===""||value==null)delete q[key];else q[key]=String(value);sync();render()}
document.addEventListener("click",e=>{
 if(e.target.closest("#skip")){e.preventDefault();$("#main").focus();return}
 const ct=e.target.closest("[data-chart-toggle]");if(ct){toggleChart(ct);return}
 const cs=e.target.closest("[data-csv]");if(cs){saveCsv(cs);return}
 const t=e.target.closest(ACTS);if(!t)return;const d=t.dataset;
 if(d.info){e.stopPropagation();if(S.infoBtn===t){closeInfo();return}openInfo(d.info,t);return}
 if(d.role!=null){P.role=d.role||null;save();render();return}
 if(d.tpri){S.sel.tpri=d.tpri;render();if(S.panel)openPanel(S.panel);return}
 if(d.ri!=null){pickResult(sch.res[+d.ri]);return}
 if(d.item){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();ensureLab().then(()=>{const i=ctx.BYCODE[d.item];if(i)showFinding(i.k,t)});return}
 if(d.go){if(t.tagName==="A"){if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;e.preventDefault()}closeDrawer({restore:false});closeInfo({restore:false});if(d.ind)S.sel.ind=d.ind;go(d.go,{tab:d.gotab,query:Object.fromEntries(new URLSearchParams(d.q||""))});return}
 if(d.panel){const push=!drawerOpen();openPanel(d.panel,t);sync(push);return}
 if(d.tab){S.tab[S.view]=d.tab;sync(true);render();return}
 if(d.open){showFinding(d.open,t);return}
 if(d.dtab){S.dtab=d.dtab;if(drawerOpen())openItem(S.drawer);else render();return}
 if(d.setst){triage(d.k,d.setst);return}
 if(d.ind){S.sel.ind=d.ind;render();if(innerWidth<1100)$(".ps-side")?.scrollIntoView({block:"start"});return}
 if(d.srcg){S.sel.srcGroup=d.srcg;render();return}
 if(d.zoom){setQ("zoom",d.zoom==="city"?"":d.zoom);flyPreset(d.zoom);return}
 if(d.mz){if(d.mz==="close"){const w=S.sel.mw;S.sel.ev=S.sel.mw=null;render();(w&&$("#w-"+w)||$("#main .map .w[tabindex='0']"))?.focus({preventScroll:true})}else step(d.mz);return}
 if(d.ev){const e=feed("traffic")?.data?.events?.[+d.ev];S.sel.mw=null;S.sel.ev=S.sel.ev===e?.headline?null:e?.headline;render();return}
 if(d.ward){pickWard(d.ward);return}
 if(d.set){const [k,v=""]=d.set.split(":");setQ(k,v);return}
 if(d.qst){S.tab["soc-queue"]=d.qst==="all"?"":d.qst;S.qfilter.n=25;S.sel.finding=null;sync(true);render();return}
 if(d.qsev){S.qfilter.n=25;setQ("sev",d.qsev==="all"?"":d.qsev);return}
 if(d.msev){S.sel["msev"+S.view.slice(5)]=d.msev;render();return}
 if(d.enrich){closeDrawer({restore:false});S.sel.eq=d.enrich;S.sel.eqAuto=true;if(S.view==="soc-m5"&&S.tab["soc-m5"]==="tool"){$("#eq").value=d.enrich;runEnrich(d.enrich);S.sel.eqAuto=false}else go("soc-m5",{tab:"tool"});return}
 if(d.lqs){$("#lq").value=d.lqs;runLogs();return}
 if(d.hunt){S.sel.hunt=+d.hunt;render();return}
 if(d.sbx){S.sel.sbx=+d.sbx;render();return}
 if(d.vmove){const[ix,dir]=d.vmove.split(":").map(Number);const o=[...vulnOrder()];const j=ix+dir;if(j<0||j>=o.length)return;[o[ix],o[j]]=[o[j],o[ix]];P.vulnOrder=o;save();render();return}
 if(d.phs){const p=PHS[+d.phs];$("#pf").value=p.from;$("#ps").value=p.subject;$("#ph").value=p.headers;$("#pb").value=p.body;return}
 const a=d.act;
 if(a==="close")closeAll();
 else if(a==="info-close")closeInfo();
 else if(a==="search-open")openSheet(t);
 else if(a==="search-close")closeSheet();
 else if(a==="theme")toggleTheme();
 else if(a==="print")print();
 else if(a==="copy-finding"){const i=ctx.ITEMS.find(x=>x.k===(d.k||S.drawer));if(i)copy(findingText(i),t_("toast.findingCopied"))}
 else if(a==="copy-sitrep")copy(sitrep(),t_("home.toast.sitrep"));
 else if(a==="copy-report")copy(reportText(ctx.MOD[+d.num]),t_("toast.reportCopied"));
 else if(a==="more"){S.qfilter.n+=25;render()}
 else if(a==="clear-act"){P.activity=[];save();render()}
 else if(a==="vreset"){P.vulnOrder=null;save();render()}
 else if(a==="run-det")runDet();else if(a==="run-logs")runLogs();else if(a==="run-yara")runYara();else if(a==="run-hunt")runHunt();else if(a==="run-enrich")runEnrich();else if(a==="run-phish")runPhish();
});
/* A ward on Home shows its numbers under the map. On the Police page it filters, and a second tap clears it. */
function pickWard(w){if(S.view==="home"){S.sel.ev=null;S.sel.mw=S.sel.mw===w?null:w;render();return}if(S.view==="ps-police")delete Q().at;setQ("ward",Q().ward===w?"":w)}
/* A ward or place named in the link is brought into view once, then the map stays where the visitor leaves it. */
let placed="";
function showPlace(){
 if(S.view!=="ps-police"||!ctx.WARDS)return;const q=Q(),p=placeOf(q.at||""),ids=q.ward?[q.ward]:p?.w||[],id=ids.join();
 if(id===placed)return;const first=!placed;placed=id;if(!ids.length)return;
 const b=ids.map(n=>ctx.WARDS[n]?.box).filter(Boolean);if(!b.length)return;
 const all=[0,1].map(i=>Math.min(...b.map(x=>x[i]))).concat([2,3].map(i=>Math.max(...b.map(x=>x[i]))));
 if(first)setView("ps-police",viewFor(all));else setTimeout(()=>flyBox(all));
}
onStreets(async()=>{ctx.STREETS=await loadStreets(ROOT);if(ctx.STREETS)render()});
function triage(k,s){setStatus(k,s);if(drawerOpen())openItem(k);if(!/^soc-m/.test(S.view)||S.tab[S.view]!=="tool")render()}
function saveCsv(btn){
  const f=btn.closest("[data-chart]"),a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff"+csvOf(f.querySelector("table"))],{type:"text/csv"}));
  a.download=(f.querySelector(".ui-chart-title,h2")?.textContent||"data").normalize("NFD").replace(/[^\w ]+/g,"").trim().replace(/ +/g,"-").toLowerCase().slice(0,60)+".csv";
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* Typing in a filter or a lab tool. One listener each, because the fields stay on the page between renders. */
const later=fn=>{clearTimeout(sch.sT);sch.sT=setTimeout(fn,200)};
document.addEventListener("input",e=>{
 const v=e.target.value;
 if(e.target.id==="q"||e.target.id==="qs")later(async()=>{doSearch();if(!ctx.labReady){await ensureLab();doSearch()}});
 else if(e.target.id==="srcq"){S.sel.srcQ=v;later(render)}
 else if(e.target.id==="qtx"){S.qfilter.text=v;S.qfilter.n=25;later(render)}
});
const NOTE="YOUR FILES HAVE BEEN ENCRYPTED\nAll your documents, photos and databases are locked.\nTo restore your files you must pay in Bitcoin. Contact us via our TOR site.\nDo not rename encrypted files. Do not try to decrypt with third party software.\nYour personal ID: 7F3A-91C2";
document.addEventListener("change",e=>{
 const el=e.target,v=el.value,k=el.dataset?.fix;
 if(k){setStatus(k,el.checked?"resolved":"open");render()}
 else if(el.dataset?.q)setQ(el.dataset.q,v);
 else if(el.id==="qmod"){S.qfilter.mod=v;S.qfilter.n=25;render()}
 else if(el.id==="dsamp")$("#dtext").value=v==="benign"?"2026-11-21T09:02:11Z WIN-LAB01 EventID=4624 Logon Type: 2 Account Name: jsmith\n2026-11-21T09:05:40Z WIN-LAB01 Sysmon EventID=1 Image: C:\\Program Files\\Microsoft Office\\EXCEL.EXE\nSource port 4720 to 443, PID 4698":v===""?"":ctx.MOD[1].items[+v].ev;
 else if(el.id==="ysamp"){
  if(v==="note"){$("#yfn").value="README_RESTORE.txt";$("#ytx").value=NOTE}
  else if(v==="benign"){$("#yfn").value="meeting-notes.txt";$("#ytx").value="Team sync notes. Restore the staging database from Friday's backup and review the encryption settings for the new laptops."}
  else if(v!==""){const i=ctx.MOD[3].items[+v];$("#yfn").value=(i.ev.match(/[\w-]+\.(?:txt|hta|html|lockbit|locked|encrypted|exe|dll|ps1|bat)\b/i)||["sample.bin"])[0];$("#ytx").value=i.ev}
 }
});
document.addEventListener("keydown",e=>{
 if(e.key==="Tab"){const sheet=$("#sheet");if(infoOpen()&&trapTab(e,$("#pop")))return;if(drawerOpen()&&trapTab(e,$("#pane")))return;if(sheet.classList.contains("is-open")&&trapTab(e,sheet))return}
 if(tabKeys(e)||searchKey(e)||moveWard(e))return;
 if(e.key==="Enter"&&e.target.id==="lq"){runLogs();return}
 if(e.key==="Enter"&&e.target.id==="eq"){runEnrich();return}
 if(e.key==="Escape"){if(infoOpen()){closeInfo();return}if(drawerOpen()){closeAll();return}if($("#sheet").classList.contains("is-open")){closeSheet();return}closeSearch();return}
 const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
 if(typing||e.metaKey||e.ctrlKey||e.altKey)return; /* shortcuts never hijack typing or Ctrl/Cmd combos */
 if(e.key==="/"){e.preventDefault();focusSearch();return}
 if(S.view==="soc-queue"&&!drawerOpen()&&queueKeys(e))e.preventDefault();
});
/* Queue keys: up and down move along the list, A acknowledges, R resolves. Enter opens the row as any button does. */
function queueKeys(e){
 const row=e.target.closest?.(".q-list [data-open]"),k=row?.dataset.open||(e.target.closest?.(".q-pane")&&S.sel.finding);
 if(row&&(e.key==="ArrowDown"||e.key==="ArrowUp")){const all=[...document.querySelectorAll(".q-list [data-open]")],n=all[all.indexOf(row)+(e.key==="ArrowDown"?1:-1)];if(n){n.focus();if(queueWide()){S.sel.finding=n.dataset.open;sync();render()}}return true}
 const s={a:"acknowledged",r:"resolved"}[e.key.toLowerCase()];
 if(!s||!k)return false;
 /* When the row leaves a filtered list, focus moves to the next one. */
 const list=queueList().map(i=>i.k),next=list[list.indexOf(k)+1]||list[list.indexOf(k)-1];
 triage(k,s);if(row)(document.querySelector(`.q-list [data-open="${k}"]`)||document.querySelector(`.q-list [data-open="${next}"]`)||$("#main h1"))?.focus();
 return true;
}
$("#q").addEventListener("focus",()=>{ensureLab();if($("#q").value.trim().length>=2)doSearch()});
document.addEventListener("click",e=>{if(!e.target.closest(".ui-search,#sheet"))closeSearch();if(!e.target.closest("#pop")&&!e.target.closest("[data-info]"))closeInfo({restore:false})},true);
let wide=innerWidth;window.addEventListener("resize",()=>{closeInfo({restore:false});if((wide<720)!==(innerWidth<720)||(wide<1100)!==(innerWidth<1100)){wide=innerWidth;if(ctx.D)render()}else paint()});

/* Chart tips: any element with data-tip. The same numbers are in the chart's table. */
const tip=$("#tip");
document.addEventListener("pointermove",e=>{const el=e.target.closest?.("[data-tip]");if(!el||(e.pointerType==="touch"&&el.closest(".map"))){tip.classList.remove("is-on");return}tip.textContent=el.dataset.tip;tip.classList.add("is-on");const r=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,e.clientX+14))+"px";tip.style.top=Math.max(8,e.clientY-r.height-14)+"px"},{passive:true});
document.addEventListener("scroll",()=>tip.classList.remove("is-on"),{passive:true});

/* ============ BOOT ============ */
const LIVE_VIEWS=new Set(["home","ps-live","ps-police","ps-brief","ps-sources","soc-feed"]);
let last=0;
function redraw(){updateStatus();if(!ctx.D)return;if(LIVE_VIEWS.has(S.view))render();if(S.panel)openPanel(S.panel)}
async function refresh(){last=Date.now();const direct=refreshDirect();await loadLive(ROOT);redraw();if(await direct)redraw()}
(async()=>{
 const police=loadPolice(ROOT),wards=loadWards(ROOT),live=refresh();
 try{ctx.D=await loadCity(ROOT,lang)}catch{$("#main").innerHTML=notice({text:t_("err.dataNotLoaded")});return}
 const item=initRoute();await Promise.race([live,new Promise(r=>setTimeout(r,1500))]);
 [ctx.WARDS,ctx.POLICE]=await Promise.all([wards,police]);
 render();if(item)openLinked(item);
 loadBase(ROOT).then(b=>{ctx.BASE=b;if(b)render()});
 setInterval(refresh,600000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-last>600000)refresh()});
})();
