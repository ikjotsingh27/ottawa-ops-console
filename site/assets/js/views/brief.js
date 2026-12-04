/* Public safety briefing view: three points, watchlist, findings, situation report. */
import {day} from "../format.js";
import {infoBtn} from "../info.js";
import {t} from "../i18n/index.js";
import {button, columns, curTab, esc, pageHeader, panel, pill, table, tabPanel, tabs} from "../ui.js";
import {O} from "./shared.js";
import {enList, stack, wrap} from "./ps-parts.js";

const SVC={signal:"police",watch:"fire",relief:"para"};
const VIEW={police:["ps-police","police"],fire:["ps-fire","fire"],paramedics:["ps-para","para"]};
export function vBrief(){
  const o=O(),list=[["beats",t("brief.tab.beats")],["watch",t("brief.tab.watch")],["findings",t("brief.tab.findings")],["sitrep",t("brief.tab.sitrep")]],cur=curTab("ps-brief",list);
  let body;
  if(cur==="beats"){
    body=panel({title:t("brief.beats.title"),body:`<ol class="ps-points">${o.BEATS.map(b=>`<li><span class="ui-caption">${esc(t("brief.svc."+(SVC[b.tone]||"para")))}</span><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></li>`).join("")}</ol><p class="ps-note">${esc(t("brief.beats.note"))}</p>`})
     +panel({title:t("brief.coverage.title"),body:table([{label:t("brief.coverage.service")},{label:t("brief.coverage.year")},{label:t("brief.coverage.source")}],o.COVERAGE.map(c=>[`<b>${esc(c.service)}</b>`,esc(c.year),esc(c.what)]))});
  }else if(cur==="watch"){
    body=panel({title:t("brief.watch.title"),body:`<div class="ps-rows">${o.WATCH.map(w=>{const [view,svc]=VIEW[w.view]||["ps-"+w.view,w.view],tone=["signal","watch","relief"].includes(w.tone)?w.tone:"signal";
      return`<button type="button" class="ui-row" data-go="${esc(view)}">${pill(tone)}<span><span class="ui-row-title">${esc(w.title)}</span><span class="ui-row-facts"><span>${esc(t("brief.svc."+svc))}</span></span><span class="ps-row-text">${esc(w.text)}</span></span><span class="ps-fig">${esc(w.figure)}</span></button>`}).join("")}</div>`});
  }else if(cur==="findings"){
    body=`<h2 class="ui-sr">${esc(t("brief.tab.findings"))}</h2>`+columns(o.FINDINGS.map(f=>[6,panel({body:`<p class="ui-caption">${esc(String(f.kicker).replace(/ · /g,", "))}</p><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>`})]));
  }else{
    body=panel({title:t("brief.sitrep.title"),actions:button({label:t("brief.sitrep.copy"),kind:"primary",attrs:{"data-ps":"sitrep"}}),body:`<p class="ui-caption">${esc(t("brief.sitrep.hint"))}</p><p class="ps-sitrep">${esc(o.SITREP)}</p>`});
  }
  body=enList(o,{beats:"BEATS",watch:"WATCH",findings:"FINDINGS"}[cur],enList(o,cur==="beats"?"COVERAGE":"",body));
  return wrap(pageHeader({title:t("view.ps-brief.title"),bottom:t("view.ps-brief.bottom"),source:t("brief.source"),asOf:t("brief.asOf",{date:day("2026-11-20T17:00:00Z")}),info:infoBtn("ps-brief")})+tabs("ps-brief",list)+tabPanel("ps-brief",list,stack(body)));
}
