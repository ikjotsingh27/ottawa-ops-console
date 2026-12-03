/* Timeline of timed evidence lines for the SOC overview. The time parsing is copied from shared.js (timeline), the markup is new. */
import {t} from "../i18n/index.js";
import {esc, icon, linkify} from "../ui.js";

const lineTime=l=>{const iso=l.match(/(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);if(iso)return{key:Date.parse(`${iso[1]}T${iso[2]}:${iso[3]}:${iso[4]||"00"}Z`),label:`${iso[1]} ${iso[2]}:${iso[3]}${iso[4]?":"+iso[4]:""}`};
  const tp=l.match(/\bT\+(\d+)\s*(s|m|h|min)\b/i);if(tp){const n=+tp[1],u=tp[2].toLowerCase();return{key:1e15+n*(u==="s"?1:u==="h"?3600:60),label:tp[0]}}
  const hm=l.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/);if(hm)return{key:Date.UTC(2026,10,20,+hm[1],+hm[2],+(hm[3]||0)),label:hm[0]};return null};
const SEVICON={critical:"diamond",high:"tri",medium:"dot",low:"hollow"};
export function incidentTimeline(items){
  const out=[];for(const i of items)for(const raw of i.ev.split("\n")){const l=raw.trim(),tm=l&&lineTime(l);if(tm)out.push({...tm,l,i})}
  out.sort((a,b)=>a.key-b.key);
  if(!out.length)return`<p class="ui-small">${esc(t("so.inc.none"))}</p>`;
  return`<ol class="so-tl">${out.map(e=>`<li><span class="ui-sev is-${esc(e.i.sev)}">${icon(SEVICON[e.i.sev]||"hollow")}<span class="ui-sr">${esc(t("sev."+e.i.sev))}</span></span><div><div class="so-tl-when"><span class="ui-mono" lang="en">${esc(e.label)}</span>${linkify(e.i.code)}</div><div class="ui-mono so-tl-what" lang="en">${esc(e.l)}</div></div></li>`).join("")}</ol>`;
}
