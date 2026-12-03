/* Small UI helpers: DOM and escaping, toast and copy, tabs, chart bars and columns, KPI tiles, finding rows, cross reference links, freshness tags, source lines, sparkline, mobile table labels. */
import {ageMin, ago, fmt} from "./format.js";
import {MODSHORT} from "./routes.js";
import {S, ctx, statusOf} from "./state.js";

export function labelStackCells(root=document){for(const c of root.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}
/* ---------- helpers ---------- */
export const $=s=>document.querySelector(s);
export const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
export const SEVS=["critical","high","medium","low"];export const SW={critical:4,high:3,medium:2,low:1};
export const sevTag=s=>`<span class="sev ${s}">${s}</span>`;
let toastT;export const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)};
export async function copy(text,label){try{await navigator.clipboard.writeText(text);toast(label||"Copied")}catch{toast("Copy was blocked here. Select the text and copy it.")}}
export function tabs(view,list){const cur=S.tab[view]||list[0][0];return{cur,html:`<div class="tabs" role="tablist">${list.map(([id,l])=>`<button role="tab" data-tab="${id}" aria-selected="${id===cur}">${esc(l)}</button>`).join("")}</div>`}}
/* ---------- shared chart pieces ---------- */
export const bars=(rows,color)=>{const max=Math.max(...rows.map(r=>r.v))||1;return`<div class="bars">${rows.map(r=>`<div class="bar"><span>${esc(r.label)}</span><span class="t"><i style="width:${Math.max(r.v/max*100,1.5)}%;background:${r.color||color||"var(--dusk)"}"></i></span><span class="num">${r.txt??fmt(r.v)}</span></div>`).join("")}</div>`};
export const cols=(rows,max)=>{max=max||Math.max(...rows.map(r=>r.v));return`<div class="cols" role="img" aria-label="${esc(rows.map(r=>r.label+": "+fmt(r.v)).join(", "))}">${rows.map(r=>`<div class="c"><b>${fmt(r.v)}</b><i style="height:${Math.max(r.v/max*100,1.2)}%;background:${r.color||"var(--dusk)"}"></i></div>`).join("")}</div><div class="colx">${rows.map(r=>`<span>${esc(r.label)}</span>`).join("")}</div>`};
export const kpi=(v,k,d,cls="")=>`<div class="card kpi"><div class="v ${cls}">${v}</div><div class="k">${k}</div>${d?`<div class="d">${d}</div>`:""}</div>`;
/* ============ CYBER DEFENCE ============ */
export function itemRow(i){const st=statusOf(i.k);return`<button class="it" data-open="${i.k}"><span class="dot ${i.sev}" aria-hidden="true"></span><span><span class="nm">${esc(i.code)} · ${esc(i.title)}</span><span class="meta" style="display:block">${esc(MODSHORT[i.num])} · ${esc(i.tech)} · ${esc(i.tactic)} · <span class="${i.sev}">${i.sev}</span></span></span><span class="st ${st}">${st}</span></button>`}
export function linkify(s){return esc(s).replace(ctx.CODE_RE,c=>ctx.BYCODE[c]?`<button class="ref" data-open="${ctx.BYCODE[c].k}">${c}</button>`:c)}
export const IOC_RE=/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\b|\b[0-9a-f]{4}…[0-9a-f]{4}\b|\b[\w-]+\.(?:docm|exe|dat|dll|ps1)\b|\b(?:[a-z0-9-]+\.)+(?:example|onion)\b/gi;
export function iocsOf(i){const set=new Set();for(const m of (i.title+"\n"+i.ev).match(IOC_RE)||[])if(!/^\d+\.\d+$/.test(m))set.add(m);return[...set].slice(0,10)}
const freshCls=src=>{if(!src||!src.fetchedAt)return"";const m=ageMin(src.fetchedAt);return !src.ok&&m>180?"bad":m<=150?"ok":m<=360?"warn":"bad"};
export const L=id=>ctx.LIVE?.sources?.[id]||null;
export function freshTag(id){const s=L(id);if(!s)return`<span class="fresh"><i></i>Not connected</span>`;return`<span class="fresh" title="${esc(s.error||"")}"><i class="${freshCls(s)}"></i>${s.ok?"Updated "+ago(s.fetchedAt):s.fetchedAt?"Feed down, showing data from "+ago(s.fetchedAt):"Feed down"} · <a href="${esc(s.page)}" target="_blank" rel="noopener">source</a></span>`}
export const srcLine=o=>o&&o.src?`<p class="faint" style="font-size:12.5px;margin-top:10px">Source: ${esc(o.src)}. <a href="${esc(o.url)}" target="_blank" rel="noopener">Read it</a></p>`:"";
export function spark(name){const pts=(ctx.HIST?.border||[]).slice(-24).map(s=>s.w?.[name]).map(v=>typeof v==="number"?v:null);if(pts.filter(v=>v!=null).length<2)return`<span class="faint" style="font-size:12px">building history</span>`;const max=Math.max(5,...pts.filter(v=>v!=null));const W=120,H=28;const xy=pts.map((v,i)=>v==null?null:`${(i/(pts.length-1)*W).toFixed(1)},${(H-2-(v/max)*(H-4)).toFixed(1)}`).filter(Boolean).join(" ");return`<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Wait time trend, last ${pts.length} checks, max ${max} minutes"><polyline points="${xy}" fill="none" stroke="var(--acc)" stroke-width="1.6"/></svg>`}
