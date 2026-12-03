/* Shared pieces for the public safety views: page wrappers, section headings, source captions, EN-tagged links, compact change, and the copy actions (citation, situation report). */
import {pct} from "../format.js";
import {lang, t} from "../i18n/index.js";
import {copy, esc, icon} from "../ui.js";
import {O, ind} from "./shared.js";

export const wrap=html=>`<div class="ps-view">${html}</div>`;
export const stack=html=>`<div class="ps-stack">${html}</div>`;
/* A titled block without a panel border (h2 and optional info button, then content). */
export const section=(title,body,{info="",level=2}={})=>`<section class="ps-sec"><div class="ps-sec-head"><h${level}>${esc(title)}</h${level}>${info}</div>${body}</section>`;
export const note=text=>`<p class="ps-note">${esc(text)}</p>`;
export const enTag=()=>`<span class="ps-entag" aria-hidden="true">${esc(t("ui.enTag"))}</span><span class="ui-sr">${esc(t("ui.enHidden"))}</span>`;
/* External links to pages that exist in English only get hreflang="en" and the EN tag on the French site. */
const EN_URL=/ctvnews\.ca|cbc\.ca|cisa\.gov|\/en\/|-eng\.htm|data\.ottawapolice\.ca/i;
export const isEnUrl=u=>lang==="fr"&&EN_URL.test(String(u||""));
export function link(url,label){const en=isEnUrl(url);return`<a href="${esc(url)}" target="_blank" rel="noopener"${en?' hreflang="en"':""}>${esc(label)}</a>${en?enTag():""}`}
/* "Source: ..." caption with a plain link to the publication. o: {src, url}. */
export const srcCaption=(o,label=t("ps.openSource"))=>o&&o.src?`<p class="ui-caption ps-src">${esc(t("ps.sourceLine",{src:String(o.src).replace(/\.\s*$/,"")}))} ${o.url?link(o.url,label):""}</p>`:"";
/* Compact change for table cells: arrow and signed percent, coloured only when lower is better. */
export function cmp(r,polarity){
  if(r==null||Number.isNaN(r))return"";
  if(Math.abs(r)<0.0005)return`<span class="ui-change">${esc(pct(0))}</span>`;
  const up=r>0,tone=polarity==="lower-better"?(up?"is-bad":"is-good"):"";
  return`<span class="ui-change ${tone}">${icon(up?"up":"down")}<span class="ui-sr">${esc(t(up?"ps.up":"ps.down"))} </span>${esc(pct(r,{signed:true}))}</span>`;
}
export const plus=n=>t("ps.plus",{n});

/* Copy buttons (data-ps) show their toast in the page language. */
if(typeof document!=="undefined")document.addEventListener("click",e=>{
  const b=e.target.closest?.("[data-ps]");if(!b)return;
  if(b.dataset.ps==="cite"){const x=ind(b.dataset.id);if(x)copy(x.citation,t("police.toastCite"))}
  else if(b.dataset.ps==="sitrep")copy(O().SITREP,t("brief.toastSitrep"));
});

/* Wraps a block built from a list that has no French (see overlay: ott.enLists) in lang="en" with the EN tag. */
export const enList=(o,key,html)=>lang==="fr"&&(o.enLists||[]).includes(key)?`<div lang="en">${html}${enTag()}</div>`:html;
