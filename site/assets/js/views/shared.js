/* Helpers shared by several views: the Ottawa data accessor, indicator tone, and the timeline builder. */
import {ratio} from "../format.js";
import {ctx} from "../state.js";
import {esc, linkify} from "../ui.js";

/* ============ PUBLIC SAFETY ============ */
export const O=()=>ctx.D.ott;
export function toneOf(ind){const r=ratio(ind.cy,ind.py);if(Math.abs(r)<0.02)return"flat";if(ind.polarity==="context")return"neutral";return r>0?"bad":"good"}
export const ind=id=>O().INDICATORS.find(x=>x.id===id);
const lineTime=l=>{const iso=l.match(/(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);if(iso)return{key:Date.parse(`${iso[1]}T${iso[2]}:${iso[3]}:${iso[4]||"00"}Z`),label:`${iso[1]} ${iso[2]}:${iso[3]}${iso[4]?":"+iso[4]:""}`};
  const tp=l.match(/\bT\+(\d+)\s*(s|m|h|min)\b/i);if(tp){const n=+tp[1],u=tp[2].toLowerCase();return{key:1e15+n*(u==="s"?1:u==="h"?3600:60),label:tp[0]}}
  const hm=l.match(/\b([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b/);if(hm)return{key:Date.UTC(2026,10,20,+hm[1],+hm[2],+(hm[3]||0)),label:hm[0]};return null};
export function timeline(items,max){const out=[];for(const i of items)for(const raw of i.ev.split("\n")){const l=raw.trim(),t=l&&lineTime(l);if(t)out.push({...t,l,i})}
  out.sort((a,b)=>a.key-b.key);const shown=max?out.slice(0,max):out;
  return shown.length?`<ol class="tl">${shown.map(e=>`<li class="${e.i.sev}"><div class="when">${esc(e.label)} · ${linkify(e.i.code)}</div><div class="what">${hl(esc(e.l))}</div></li>`).join("")}</ol>`:`<p class="dim">No timed events in this evidence.</p>`}
const hl=s=>s;
