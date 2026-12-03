/* Threat feed view. */
import {ago, fmt, nextRun} from "../format.js";
import {infoBtn} from "../info.js";
import {liveMissing} from "../live.js";
import {ctx} from "../state.js";
import {L, esc, freshTag, kpi} from "../ui.js";

export function vFeed(){
  if(!ctx.LIVE)return`<div class="head"><div><h1>Threat feed</h1><p>Today's Canadian cyber alerts and newly exploited vulnerabilities, matched against the software in the lab.</p></div></div>${liveMissing()}`;
  const c=L("cyber")?.data,k=L("kev")?.data;
  const inLab=x=>{const v=(x.vendor||"").toLowerCase(),p=(x.product||"").toLowerCase();return ctx.LABTEXT.includes(" "+v+" ")||(p.length>3&&ctx.LABTEXT.includes(" "+p.split(/\s+/)[0]+" "))};
  return`<div class="head"><div><h1>Threat feed</h1><p>What changed in the threat picture today: Canadian Cyber Centre alerts and the vulnerabilities CISA has confirmed are being exploited, flagged when they touch software in this lab.</p></div><span class="tag">Checked every 2 hours · last run ${ago(ctx.LIVE.generatedAt)} · next ${nextRun(ctx.LIVE.generatedAt)}</span></div>
  ${k?`<div class="grid g4">${kpi(fmt(k.total),"Known exploited vulnerabilities","CISA catalog "+esc(k.catalogVersion||""))}${kpi(k.added7,"Added in the last 7 days","Patch these first",k.added7?"bad":"")}${kpi(k.added30,"Added in the last 30 days","")}${kpi((k.latest||[]).filter(inLab).length,"Latest 15 touching lab software","Vendor or product appears in the lab")}</div>`:""}
  <div class="grid g2 sec">
   <section class="card"><div class="row" style="justify-content:space-between"><h3>Cyber Centre alerts and advisories${infoBtn("live-cccs")}</h3>${freshTag("cyber")}</div>
    <div class="list" style="margin-top:10px">${(c?.items||[]).slice(0,10).map(x=>`<a class="it" href="${esc(x.link)}" target="_blank" rel="noopener" style="grid-template-columns:auto minmax(0,1fr);text-decoration:none;color:inherit"><span class="pill ${x.kind==="Alert"?"signal":"watchp"}">${esc(x.kind||"Item")}</span><span><span class="nm">${esc(x.title)}</span><span class="meta" style="display:block">${x.iso?esc(new Date(x.iso).toLocaleDateString("en-CA",{month:"short",day:"numeric",year:"numeric"})):esc(x.date)}</span></span></a>`).join("")||`<p class="dim">No advisories loaded yet.</p>`}</div></section>
   <section class="card"><div class="row" style="justify-content:space-between"><h3>Newest known exploited vulnerabilities${infoBtn("live-kev")}</h3>${freshTag("kev")}</div>
    <div class="list" style="margin-top:10px">${(k?.latest||[]).map(x=>`<div class="it" style="cursor:default;grid-template-columns:minmax(0,1fr) auto"><span><span class="nm"><a href="https://nvd.nist.gov/vuln/detail/${esc(x.cve)}" target="_blank" rel="noopener">${esc(x.cve)}</a> · ${esc(x.vendor)} ${esc(x.product)}</span><span class="meta" style="display:block">${esc(x.name||"")}</span><span class="meta" style="display:block">Added ${esc(x.added)} · federal due date ${esc(x.due||"n/a")}${x.ransomware==="Known"?` · <b class="critical">used in ransomware</b>`:""}</span></span>${inLab(x)?`<span class="pill signal">In lab</span>`:""}</div>`).join("")||`<p class="dim">No vulnerabilities loaded yet.</p>`}</div></section></div>`;
}
