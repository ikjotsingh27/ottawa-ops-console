/* Pieces shared by the Live conditions, SOC overview and Threat feed views: live banner, per feed notice, source line, dates. */
import {clock, day} from "../format.js";
import {t} from "../i18n/index.js";
import {ctx} from "../state.js";
import {L, esc, notice} from "../ui.js";

/* When the last run was, as {date, time}. null without live data. */
export function runTimes(){
  const g=ctx.LIVE?.generatedAt;if(!g)return null;
  return{date:day(g),time:clock(g)};
}
/* Provenance value for the "As of" line. */
export function asOfText(){const r=runTimes();return r?t("cond.asOf",{date:r.date,time:r.time}):undefined}
/* Notice for the whole page: live.json missing, failed to load, or a reload that failed while old data is kept. "" when all is well. */
export function liveBanner(){
  if(!ctx.LIVE)return notice({text:ctx.LIVE_ERR?t("cond.notice.loadFail"):t("err.liveNotConnected")});
  if(ctx.LIVE_ERR){const r=runTimes();return notice({text:t("err.liveNotLoaded",{time:r.time})})}
  return"";
}
/* Notice for one feed that is missing from live.json or failing. The last good data stays visible below it with a stale gauge. */
export function feedNotice(id){
  const s=L(id),feed=t("cond.src."+id);
  if(!s)return notice({text:t("cond.notice.missing",{feed})});
  if(!s.ok)return notice({text:t("cond.notice.down",{feed})});
  return"";
}
/* "Source: name" with a link to the publisher's page when live.json has one. */
export function srcLine(id){
  const s=L(id),name=esc(t("cond.src."+id));
  return`<p class="ui-caption cv-src">${esc(t("ui.source"))}: ${s?.page?`<a href="${esc(s.page)}" target="_blank" rel="noopener">${name}</a>`:name}</p>`;
}
/* "2026-11-30" to a short date in the page language. Anything else is returned as is. */
export const isoDay=s=>/^\d{4}-\d{2}-\d{2}/.test(String(s||""))?day(new Date(String(s).slice(0,10)+"T12:00:00Z")):String(s||"");
