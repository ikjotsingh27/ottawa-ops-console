/* Sources and caveats: the library of public sources, the live feed table, and the cautions before citing a number. */
import {liveMissing} from "../live.js";
import {t} from "../i18n/index.js";
import {S, ctx} from "../state.js";
import {chip, columns, curTab, esc, gauge, pageHeader, panel, table, tabPanel, tabs} from "../ui.js";
import {O} from "./shared.js";
import {enList, link, stack, wrap} from "./ps-parts.js";

const GROUPS=["all","police","city","ons","reports"];
const trk=(k,fallback)=>{const v=t(k);return v===k?fallback:v};
export const feedName=(id,s)=>trk("feed."+id+".name",s.name);
export function vSources(){
  const o=O(),list=[["lib",t("sources.tab.lib")],["live",t("sources.tab.live")],["cav",t("sources.tab.cav")]],cur=curTab("ps-sources",list);
  const g=S.sel.srcGroup||"all",q=(S.sel.srcQ||"").toLowerCase();
  let body;
  if(cur==="lib"){
    const hits=o.SOURCES.filter(s=>(g==="all"||s.group===g)&&(!q||(s.title+" "+s.desc+" "+s.kw).toLowerCase().includes(q)));
    const controls=`<div class="ps-filter"><label class="ui-label" for="srcq">${esc(t("sources.filter"))}</label><input class="ui-input" id="srcq" type="search" placeholder="${esc(t("sources.filterHint"))}" value="${esc(S.sel.srcQ||"")}"><div class="hm-chips" role="group" aria-label="${esc(t("sources.groups"))}">${GROUPS.map(id=>chip({label:t("sources.g."+id),pressed:g===id,attrs:{"data-srcg":id}})).join("")}</div></div>`;
    const cards=hits.length?columns(hits.map(s=>[6,panel({level:2,title:s.title,body:`<p class="ui-caption">${s.meta.map(esc).join(", ")}</p><p>${esc(s.desc)}</p><p>${link(s.url,s.btn)}</p>`})])):`<p class="ps-note">${esc(t("sources.none"))}</p>`;
    body=controls+cards;
  }else if(cur==="live")body=liveTable();
  else body=columns(o.CAVEATS.map(c=>[6,panel({level:2,title:c.title,body:`<p>${esc(c.text)}</p>`})]));
  body=enList(o,cur==="lib"?"SOURCES":cur==="live"?"":"CAVEATS",body);
  return wrap(pageHeader({title:t("view.ps-sources.title"),bottom:t("view.ps-sources.bottom",{n:o.SOURCES.length}),info:""})+tabs("ps-sources",list)+tabPanel("ps-sources",list,stack(body)));
}
function liveTable(){
  const srcs=Object.entries(ctx.LIVE?.sources||{});
  if(!srcs.length)return liveMissing();
  const rows=srcs.map(([id,s])=>[`<b>${esc(feedName(id,s))}</b><br>${link(s.page,t("sources.openFeed"))}`,esc(trk("feed."+id+".cadence",s.cadence)),gauge(s,{compact:true})+(s.ok?"":`<br><span class="ui-caption" lang="en">${esc((s.error||"").slice(0,140))}</span>`)]);
  return panel({body:table([{label:t("sources.col.feed")},{label:t("sources.col.cadence")},{label:t("sources.col.status")}],rows,{label:t("sources.tab.live"),stackAlways:true})})+`<p class="ps-note">${esc(t("sources.liveNote"))}</p>`;
}
