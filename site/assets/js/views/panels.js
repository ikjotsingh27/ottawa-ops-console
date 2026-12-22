/* The side panels behind Home's four readings, the live badge and the phone More button. */
import {age, num} from "../format.js";
import {t, tn} from "../i18n/index.js";
import {PANELS} from "../drawer.js";
import {freshness} from "../freshness.js";
import {moreHtml} from "../shell.js";
import {ctx} from "../state.js";
import {L, button, esc, gauge, table} from "../ui.js";
import {borderBody, roadsBody, weatherBody} from "./conditions.js";
import {feedNotice, srcLine} from "./conditions-parts.js";
import {feedName} from "./sources.js";
import {fullName} from "./feed.js";
import {enIf, feed} from "./shared.js";

const more=v=>`<div class="ui-actions">${button({label:t("panel.open",{page:t("nav."+v)}),href:"#"+v,attrs:{"data-go":v}})}</div>`;
PANELS.weather=()=>({title:t("cond.weather.title"),html:weatherBody()+more("ps-live")});
PANELS.border=()=>({title:t("cond.border.title"),html:borderBody()+more("ps-live")});
PANELS.roads=()=>({title:t("cond.roads.title"),html:roadsBody()+more("ps-live")});
PANELS.cyber=()=>{
  const k=L("kev")?.data,c=feed("cyber");
  return{title:t("panel.cyber"),html:`<div class="cv-body">${feedNotice("kev")}${k?`<p>${esc(tn("tf.b.added",k.added7))}</p><ul class="pl-list">${k.latest.slice(0,5).map(x=>`<li><b lang="en">${esc(fullName(x))}</b><span class="ui-caption" lang="en">${esc(x.name)}</span></li>`).join("")}</ul>`:""}${c?.data?`<h3>${esc(t("tf.cccs.title"))}</h3><ul class="pl-list">${c.data.items.slice(0,5).map(x=>`<li><a href="${esc(x.link)}" target="_blank" rel="noopener">${enIf(esc(x.title),c.en)}</a></li>`).join("")}</ul>`:""}${srcLine("kev")}</div>${more("soc-feed")}`};
};
PANELS.feeds=()=>{
  const l=Object.entries(ctx.LIVE?.sources||{});
  return{title:t("panel.feeds"),html:l.length?`${table([{label:t("sources.col.feed")},{label:t("sources.col.status")}],l.map(([id,s])=>[`<b>${esc(feedName(id,s))}</b>`,gauge(s,{compact:true})]),{stack:false})}<p class="ui-caption">${esc(t("panel.feedsNote"))}</p>${more("ps-sources")}`:`<p>${esc(t("err.liveNotConnected"))}</p>`};
};
PANELS.more=()=>({title:t("tab.more"),html:moreHtml()});
