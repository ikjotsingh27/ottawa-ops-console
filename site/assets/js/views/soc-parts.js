/* Small pieces shared by the triage queue, the module pages and the lab tools: severity chips, result rows, labelled fields, the lab timeline. */
import {t} from "../i18n/index.js";
import {esc, icon, linkify, sevBadge} from "../ui.js";

const SEVICON={critical:"diamond",high:"tri",medium:"dot",low:"hollow"};
/* Severity as icon plus hidden word (used where the row also shows the word elsewhere). */
export const sevIcon=(sev,quiet)=>`<span class="ui-sev ${quiet?"is-quiet":"is-"+esc(sev)}">${icon(quiet?"hollow":SEVICON[sev]||"hollow")}<span class="ui-sr">${esc(quiet?t("tool.quiet"):t("sev."+sev))}</span></span>`;
/* Filter chip for a severity: icon and word, optional count, check mark when pressed. attr: ["data-qsev", value]. */
export function sevChip(sev,{pressed=false,attr,count}={}){
  return`<button type="button" class="ui-chip" aria-pressed="${!!pressed}"${attr?` ${attr[0]}="${esc(attr[1])}"`:""}>${pressed?icon("check"):""}${sevBadge(sev)}${count!=null?`<span class="ui-chip-n">${esc(count)}</span>`:""}</button>`;
}
/* Label above a control. control is trusted html. */
export const field=(label,id,control,cls="")=>`<div class="ui-field ${cls}"><label class="ui-label" for="${esc(id)}">${esc(label)}</label>${control}</div>`;
/* Result row: a finding row look for tool output. o: {sev, quiet, title, facts: [trusted html], extra (trusted html), right (trusted html), open (finding key)}. */
export function resultRow(o){
  const tag=o.open?"button":"div",a=o.open?` type="button" data-open="${esc(o.open)}"`:"";
  return`<${tag} class="ui-row${o.open?"":" is-static"}"${a}>${sevIcon(o.sev,o.quiet)}<span><span class="ui-row-title">${esc(o.title)}</span>${o.facts?.length?`<span class="ui-row-facts">${o.facts.join("")}</span>`:""}${o.extra||""}</span><span>${o.right||""}</span></${tag}>`;
}
/* ---- lab timeline (merged, time ordered evidence lines) ---- */
const lineTime=l=>{const iso=l.match(/(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);if(iso)return{key:Date.parse(`${iso[1]}T${iso[2]}:${iso[3]}:${iso[4]||"00"}Z`),label:`${iso[1]} ${iso[2]}:${iso[3]}${iso[4]?":"+iso[4]:""}`};
  const tp=l.match(/\bT\+(\d+)\s*(s|m|h|min)\b/i);if(tp){const n=+tp[1],u=tp[2].toLowerCase();return{key:1e15+n*(u==="s"?1:u==="h"?3600:60),label:tp[0]}}
  const hm=l.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/);if(hm)return{key:Date.UTC(2026,10,20,+hm[1],+hm[2],+(hm[3]||0)),label:hm[0]};return null};
export function labTimeline(items,max){const out=[];for(const i of items)for(const raw of i.ev.split("\n")){const l=raw.trim(),tm=l&&lineTime(l);if(tm)out.push({...tm,l,i})}
  out.sort((a,b)=>a.key-b.key);const shown=max?out.slice(0,max):out;
  return shown.length?`<ol class="ui-tl">${shown.map(e=>`<li class="ui-tl-item is-${esc(e.i.sev)}"><div class="ui-tl-when"><span class="ui-mono">${esc(e.label)}</span>${linkify(e.i.code)}${sevBadge(e.i.sev)}</div><div class="ui-tl-what ui-mono" lang="en">${esc(e.l)}</div></li>`).join("")}</ol>`:`<p class="ui-caption">${esc(t("tool.noTimed"))}</p>`}
/* Chip whose text is a code (finding code, indicator): mono, with a check mark when pressed. attr: ["data-hunt", value]. */
export const codeChip=(code,{pressed=false,attr})=>`<button type="button" class="ui-chip ui-mono" lang="en" aria-pressed="${!!pressed}" ${attr[0]}="${esc(attr[1])}">${pressed?icon("check"):""}${esc(code)}</button>`;
/* Plain progress bar. o: {label (accessible name), now, max, tone: ""|"ok"|"caution"|"warn"}. Call applyVars on the container after inserting it. */
export const progress=o=>`<span class="ui-meter-track ui-progress-track" role="progressbar" aria-label="${esc(o.label)}" aria-valuemin="0" aria-valuemax="${o.max}" aria-valuenow="${o.now}"><span class="ui-meter-fill${o.tone?" is-"+o.tone:""}" data-w="${(o.max?Math.min(1,o.now/o.max)*100:0).toFixed(1)}"></span></span>`;
