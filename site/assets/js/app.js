/* Entry point: delegated event listeners and start-up. */
import {loadData} from "./data.js";
import {closeDrawer, drawerOpen, findingText, openItem} from "./drawer.js";
import {closeInfo, infoOpen, openInfo} from "./info.js";
import {loadLive} from "./live.js";
import {go, hooks, initRoute, render} from "./router.js";
import {closeSearch, closeSheet, doSearch, focusSearch, openSheet, pickResult, sch, searchKey} from "./search.js";
import {mountShell, renderRail} from "./shell.js";
import {lang, t as t_} from "./i18n/index.js";
import {P, S, ctx, save, setStatus} from "./state.js";
import {$, copy, notice, tabKeys, toggleChart, trapTab} from "./ui.js";
import {runDet} from "./tools/detection.js";
import {runEnrich} from "./tools/enrich.js";
import {runHunt} from "./tools/hunts.js";
import {runLogs} from "./tools/logs.js";
import {vulnOrder} from "./tools/patch.js";
import {PHS, runPhish} from "./tools/phishing.js";
import {runYara} from "./tools/yara.js";
import {hourlySitrep} from "./views/home.js";
import {reportText} from "./views/module.js";
import {O, ind} from "./views/shared.js";

const ROOT=new URL("../../",import.meta.url);
mountShell();
hooks.afterRender=afterRender;hooks.closeSearch=closeSearch;
/* ============ EVENTS ============ */
function afterRender(){
 const srcq=$("#srcq");if(srcq)srcq.addEventListener("input",e=>{S.sel.srcQ=e.target.value;clearTimeout(sch.sT);sch.sT=setTimeout(()=>{render();const n=$("#srcq");n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)});
 const qtx=$("#qtx");if(qtx)qtx.addEventListener("input",e=>{S.qfilter.text=e.target.value;S.qfilter.n=25;clearTimeout(sch.sT);sch.sT=setTimeout(()=>{render();const n=$("#qtx");n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)});
 const qmod=$("#qmod");if(qmod)qmod.addEventListener("change",e=>{S.qfilter.mod=e.target.value;S.qfilter.n=25;render()});
 const ds=$("#dsamp");if(ds)ds.addEventListener("change",e=>{const v=e.target.value;$("#dtext").value=v==="benign"?"2026-11-21T09:02:11Z WIN-LAB01 EventID=4624 Logon Type: 2 Account Name: jsmith\n2026-11-21T09:05:40Z WIN-LAB01 Sysmon EventID=1 Image: C:\\Program Files\\Microsoft Office\\EXCEL.EXE\nSource port 4720 to 443, PID 4698":v===""?"":ctx.MOD[1].items[+v].ev});
 const ys=$("#ysamp");if(ys)ys.addEventListener("change",e=>{const v=e.target.value;if(v==="note"){$("#yfn").value="README_RESTORE.txt";$("#ytx").value="YOUR FILES HAVE BEEN ENCRYPTED\nAll your documents, photos and databases are locked.\nTo restore your files you must pay in Bitcoin. Contact us via our TOR site.\nDo not rename encrypted files. Do not try to decrypt with third party software.\nYour personal ID: 7F3A-91C2"}else if(v==="benign"){$("#yfn").value="meeting-notes.txt";$("#ytx").value="Team sync notes. Restore the staging database from Friday's backup and review the encryption settings for the new laptops."}else if(v!==""){const i=ctx.MOD[3].items[+v];$("#yfn").value=(i.ev.match(/[\w-]+\.(?:txt|hta|html|lockbit|locked|encrypted|exe|dll|ps1|bat)\b/i)||["sample.bin"])[0];$("#ytx").value=i.ev}});
 const lq=$("#lq");if(lq)lq.addEventListener("keydown",e=>{if(e.key==="Enter")runLogs()});
 const eq=$("#eq");if(eq){eq.addEventListener("keydown",e=>{if(e.key==="Enter")runEnrich()});if(S.sel.eqAuto){S.sel.eqAuto=false;runEnrich(S.sel.eq)}}
}
document.addEventListener("click",e=>{
 if(e.target.closest("#skip")){e.preventDefault();$("#main").focus();return}
 const ct=e.target.closest("[data-chart-toggle]");if(ct){toggleChart(ct);return}
 const t=e.target.closest("[data-info],[data-role],[data-tpri],[data-go],[data-act],[data-tab],[data-open],[data-ind],[data-srcg],[data-qst],[data-qsev],[data-msev],[data-setst],[data-dtab],[data-enrich],[data-lqs],[data-hunt],[data-sbx],[data-vmove],[data-phs],[data-ri]");if(!t)return;const d=t.dataset;
 if(d.info){e.stopPropagation();if(S.infoBtn===t){closeInfo();return}openInfo(d.info,t);return}
 if(d.role!=null){P.role=d.role||null;save();render();return}
 if(d.tpri){S.sel.tpri=d.tpri;render();return}
 if(d.ri!=null){pickResult(sch.res[+d.ri]);return}
 if(d.go){if(t.tagName==="A"&&!(e.metaKey||e.ctrlKey||e.shiftKey||e.button))e.preventDefault();if(S.drawer)closeDrawer({restore:false});closeInfo({restore:false});go(d.go,d.gotab?{tab:d.gotab}:{});return}
 if(d.tab){S.tab[S.view]=d.tab;render();return}
 if(d.open){S.dtab="ev";openItem(d.open,t);return}
 if(d.dtab){S.dtab=d.dtab;openItem(S.drawer);return}
 if(d.setst){setStatus(S.drawer,d.setst);openItem(S.drawer);rerenderLight();return}
 if(d.ind){S.sel.ind=d.ind;render();return}
 if(d.srcg){S.sel.srcGroup=d.srcg;render();return}
 if(d.qst){S.qfilter.status=d.qst;S.qfilter.n=25;render();return}
 if(d.qsev){S.qfilter.sev=d.qsev;S.qfilter.n=25;render();return}
 if(d.msev){S.sel["msev"+S.view.slice(5)]=d.msev;render();return}
 if(d.enrich){if(S.drawer)closeDrawer({restore:false});S.sel.eq=d.enrich;S.sel.eqAuto=true;if(S.view==="soc-m5"&&(S.tab["soc-m5"]==="tool")){$("#eq").value=d.enrich;runEnrich(d.enrich);S.sel.eqAuto=false}else go("soc-m5",{tab:"tool"});return}
 if(d.lqs){$("#lq").value=d.lqs;runLogs();return}
 if(d.hunt){S.sel.hunt=+d.hunt;render();return}
 if(d.sbx){S.sel.sbx=+d.sbx;render();return}
 if(d.vmove){const[ix,dir]=d.vmove.split(":").map(Number);const o=[...vulnOrder()];const j=ix+dir;if(j<0||j>=o.length)return;[o[ix],o[j]]=[o[j],o[ix]];P.vulnOrder=o;save();render();return}
 if(d.phs){const p=PHS[+d.phs];$("#pf").value=p.from;$("#ps").value=p.subject;$("#ph").value=p.headers;$("#pb").value=p.body;return}
 const a=d.act;
 if(a==="close"){closeDrawer();return}
 if(a==="info-close"){closeInfo();return}
 if(a==="search-open"){openSheet(t);return}
 if(a==="search-close"){closeSheet();return}
 if(a==="copy-finding"){const i=ctx.ITEMS.find(x=>x.k===S.drawer);if(i)copy(findingText(i),t_("toast.findingCopied"));return}
 if(a==="copy-hourly"){copy(hourlySitrep(),"Hourly sitrep copied");return}
 if(a==="copy-sitrep")copy(O().SITREP,"Situation report copied");
 else if(a==="cite")copy(ind(d.id).citation,"Citation copied");
 else if(a==="copy-report")copy(reportText(ctx.MOD[+d.num]),"Report copied");
 else if(a==="more"){S.qfilter.n+=25;render();window.scrollTo({top:document.body.scrollHeight})}
 else if(a==="clear-act"){P.activity=[];save();render()}
 else if(a==="vreset"){P.vulnOrder=null;save();render()}
 else if(a==="run-det")runDet();else if(a==="run-logs")runLogs();else if(a==="run-yara")runYara();else if(a==="run-hunt")runHunt();else if(a==="run-enrich")runEnrich();else if(a==="run-phish")runPhish();
});
document.addEventListener("change",e=>{const k=e.target.dataset?.fix;if(k){setStatus(k,e.target.checked?"resolved":"open");render()}});
document.addEventListener("keydown",e=>{
 if(e.key==="Tab"){const sheet=$("#sheet");if(infoOpen()&&trapTab(e,$("#pop")))return;if(drawerOpen()&&trapTab(e,$("#pane")))return;if(sheet.classList.contains("is-open")&&trapTab(e,sheet))return}
 if(tabKeys(e))return;
 if(searchKey(e))return;
 const tr=e.target.closest?.("tr.pick");if(tr&&(e.key==="Enter"||e.key===" ")){e.preventDefault();S.sel.ind=tr.dataset.ind;render();const n=document.querySelector(`tr[data-ind="${tr.dataset.ind}"]`);n&&n.focus();return}
 if(e.key==="Escape"){if(infoOpen()){closeInfo();return}if(drawerOpen()){closeDrawer();return}if($("#sheet").classList.contains("is-open")){closeSheet();return}closeSearch();return}
 const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.target.isContentEditable;
 if(typing||e.metaKey||e.ctrlKey||e.altKey)return; /* shortcuts never hijack Ctrl/Cmd combos */
 if(e.key==="/"){e.preventDefault();focusSearch()}});
$("#q").addEventListener("input",()=>{clearTimeout(sch.sT);sch.sT=setTimeout(doSearch,150)});
$("#qs").addEventListener("input",()=>{clearTimeout(sch.sT);sch.sT=setTimeout(doSearch,150)});
$("#q").addEventListener("focus",()=>{if($("#q").value.trim().length>=2)doSearch()});
document.addEventListener("click",e=>{if(!e.target.closest(".ui-search"))closeSearch();if(!e.target.closest("#pop")&&!e.target.closest("[data-info]"))closeInfo({restore:false})},true);
window.addEventListener("resize",()=>closeInfo({restore:false}));
function rerenderLight(){renderRail();const v=S.view;const tab=S.tab[v]||"findings";if(v==="home"||v==="soc-overview"||v==="soc-queue"||(/^soc-m/.test(v)&&tab!=="tool")||(/^soc-m(8|9|10|12)$/.test(v))){const y=window.scrollY;render();window.scrollTo({top:y})}}
/* ============ BOOT ============ */
function init(data){ctx.D=data;ctx.D.soc.forEach(m=>{ctx.MOD[m.num]=m;m.items.forEach((i,ix)=>{i.k=m.num+":"+ix;i.num=m.num;ctx.ITEMS.push(i);ctx.BYCODE[i.code]=i})});
 ctx.CODE_RE=new RegExp(`\\b(?:${[...new Set(ctx.ITEMS.map(i=>i.code.split("-")[0]))].join("|")})-\\d{2}\\b`,"g");
 ctx.LABTEXT=" "+ctx.ITEMS.map(i=>(i.title+" "+i.logic+" "+i.ev+" "+i.src).toLowerCase().replace(/[^a-z0-9]+/g," ")).join(" ")+" ";
 S.view=initRoute();render()}
(async()=>{let data;try{data=await loadData(ROOT,lang)}catch(err){$("#main").innerHTML=notice({text:t_("err.dataNotLoaded")});return}await loadLive(ROOT);init(data);setInterval(async()=>{await loadLive(ROOT);const v=S.view;if(!S.drawer&&!infoOpen()&&(v==="home"||v==="ps-live"||v==="soc-feed"||(v==="ps-police"&&S.tab[v]==="ytd")||(v==="ps-sources"&&S.tab[v]==="live"))){const y=scrollY;render();scrollTo({top:y})}},600000)})();
