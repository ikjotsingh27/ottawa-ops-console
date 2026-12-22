/* Threat feed view: Cyber Centre alerts and advisories, and CISA known exploited vulnerabilities. */
import {day, num} from "../format.js";
import {lang, t, tn} from "../i18n/index.js";
import {infoBtn} from "../info.js";
import {ctx} from "../state.js";
import {L, columns, esc, figureRow, gauge, pageHeader, panel, pill} from "../ui.js";
import {feed} from "./shared.js";
import {asOfText, feedNotice, isoDay, liveBanner, srcLine} from "./conditions-parts.js";

/* Alert or advisory: lowercase kind from the parser, "Alert" or "" from older live.json files, else derived from the AL or AV number in the title. */
const ID_RE=/\b(AL|AV)\d{2}-\d{3,4}\b/;
export function cccsKind(x){
  const k=String(x.kind||"").toLowerCase();if(k==="alert"||k==="advisory")return k;
  const m=String(x.id||"").match(ID_RE)||String(x.title||"").match(ID_RE);
  return m?(m[1]==="AL"?"alert":"advisory"):"";
}
/* Software the lab really runs or attacks. Vendor and product must both match, so "Drupal Core" is not a hit for the word "core". */
const LAB=new Set(["microsoft|windows","microsoft|office","microsoft|word","linux|kernel","sudo|sudo","apache|log4j2","aquasecurity|trivy"]);
export const inLab=x=>LAB.has(`${x.vendor||""}|${x.product||""}`.toLowerCase().trim());
/* Some product names repeat the vendor ("Acronis", "Acronis Backup"). */
export const fullName=x=>{const v=(x.vendor||"").trim(),p=(x.product||"").trim();return p.toLowerCase().startsWith(v.toLowerCase())?p:`${v} ${p}`.trim()};
const ext=()=>`<span class="ui-sr"> ${esc(t("tf.newTab"))}</span>`;

/* ---------- text pulled from the feeds, one place per section ---------- */
function cccsText(x){
  const idm=String(x.id||"").match(ID_RE)||String(x.title||"").match(ID_RE),id=idm?idm[0]:"";
  const title=String(x.title||"").replace(/\s*\(?\b(?:AL|AV)\d{2}-\d{3,4}\b\)?\s*$/,"").trim()||String(x.title||"");
  return{id,title,summary:x.summary?String(x.summary).slice(0,160):"",date:x.iso?day(x.iso):String(x.date||"")};
}
function kevText(x){return{cve:x.cve,vendor:x.vendor||"",product:x.product||"",name:x.name||"",added:isoDay(x.added),due:x.due?isoDay(x.due):""}}

function cccsPanel(){
  const f=feed("cyber"),s=f?.source,en=!f||f.en||lang==="en",items=(f?.data?.items||[]).slice(0,10),tag=en?' lang="en"':"";
  const rows=items.map(x=>{const k=cccsKind(x),c=cccsText(x);
    return`<a class="ui-row tf-item" href="${esc(x.link)}" target="_blank" rel="noopener"><span class="tf-kind">${k?pill(k):""}</span><span><span class="ui-row-title"${tag}>${esc(c.title)}${ext()}</span>${c.summary?`<span class="ui-caption"${tag}>${esc(c.summary)}</span>`:""}<span class="ui-row-facts">${c.id?`<span class="ui-mono">${esc(c.id)}</span>`:""}<span>${esc(c.date)}</span></span></span></a>`}).join("");
  return panel({title:t("tf.cccs.title"),info:infoBtn("live-cccs"),gauge:gauge(s,{compact:true}),body:`<div class="tf-body">${feedNotice("cyber")}${rows?`<div class="tf-list">${rows}</div>`:`<p class="ui-small">${esc(t("tf.cccs.none"))}</p>`}${srcLine("cyber")}</div>`});
}
/* One group per product, in the order the newest entry of each appears. */
export function groupByProduct(items){
  const m=new Map();
  for(const x of items||[]){const k=fullName(x).toLowerCase();if(!m.has(k))m.set(k,{vendor:x.vendor,product:x.product,items:[]});m.get(k).items.push(x)}
  return[...m.values()];
}
function kevPanel(k){
  const s=L("kev"),groups=groupByProduct(k?.latest);
  const flaw=x=>{const c=kevText(x);return`<li><a class="ui-mono" href="https://nvd.nist.gov/vuln/detail/${esc(c.cve)}" target="_blank" rel="noopener" hreflang="en">${esc(c.cve)}${ext()}</a>${c.name?`<span class="ui-caption" lang="en">${esc(c.name)}</span>`:""}<span class="ui-row-facts"><span>${esc(t("tf.kev.added",{date:c.added}))}</span><span>${esc(c.due?t("tf.kev.due",{date:c.due}):t("tf.kev.dueNone"))}</span>${x.ransomware==="Known"?pill("failed",t("tf.kev.ransom")):""}</span></li>`};
  const rows=groups.map(g=>`<div class="tf-group"><h3><span lang="en">${esc(fullName(g))}</span>${g.items.length>1?` <span class="ui-chip-n">${num(g.items.length)}</span>`:""}${inLab(g)?pill("inLab"):""}</h3><ul>${g.items.map(flaw).join("")}</ul></div>`).join("");
  return panel({title:t("tf.kev.title"),info:infoBtn("live-kev"),gauge:gauge(s,{compact:true}),body:`<div class="tf-body">${lang==="fr"?`<p class="ui-caption">${esc(t("tf.kev.enOnly"))}</p>`:""}${feedNotice("kev")}${rows||`<p class="ui-small">${esc(t("tf.kev.none"))}</p>`}${srcLine("kev")}</div>`});
}

export function vFeed(){
  const head=(bottom,asOf)=>pageHeader({title:t("nav.soc-feed"),bottom,source:t("tf.source"),asOf,info:infoBtn("soc-feed")});
  if(!ctx.LIVE)return`<div class="tf-stack">${head(t("tf.b.noData"))}${liveBanner()}</div>`;
  const k=L("kev")?.data,labN=k?(k.latest||[]).filter(inLab).length:0,total=k?(k.latest||[]).length:0;
  const bottom=k?`${tn("tf.b.added",k.added7)} ${tn("tf.b.lab",labN,{total:num(total)})}`:t("tf.b.noData");
  const figs=k?figureRow([
    {label:t("tf.kev.total"),value:num(k.total),ctx:t("tf.kev.catalog",{v:k.catalogVersion||""})},
    {label:t("tf.added7"),value:num(k.added7),ctx:t("tf.added7Ctx")},
    {label:t("tf.added30"),value:num(k.added30)},
    {label:t("tf.lab",{n:num(total)}),value:num(labN),ctx:t("tf.labCtx")},
  ]):"";
  return`<div class="tf-stack">${head(bottom,asOfText())}${liveBanner()}${figs}${columns([[6,cccsPanel()],[6,kevPanel(k)]])}</div>`;
}
