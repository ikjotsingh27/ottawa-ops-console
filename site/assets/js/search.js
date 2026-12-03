/* Global search. */
import {openItem} from "./drawer.js";
import {fmt} from "./format.js";
import {go} from "./router.js";
import {MODSHORT, PSV} from "./routes.js";
import {S, ctx} from "./state.js";
import {$, SW, esc} from "./ui.js";
import {O} from "./views/shared.js";

export const sch={sT:null,sel:-1,res:[]};
export function closeSearch(){$("#results").classList.remove("on");sch.sel=-1}
export function doSearch(){const q=$("#q").value.trim().toLowerCase();const box=$("#results");if(q.length<2){closeSearch();return}
 const o=O();const groups=[];
 const views=[["home","Home"],...PSV,["soc-overview","SOC overview"],["soc-queue","Triage queue"],...ctx.D.soc.map(m=>["soc-m"+m.num,m.title])].filter(([,l])=>l.toLowerCase().includes(q)).slice(0,5).map(([v,l])=>({go:v,t:l,s:"Section"}));
 const inds=o.INDICATORS.filter(x=>(x.name+" "+x.note).toLowerCase().includes(q)).slice(0,5).map(x=>({ind:x.id,t:x.name,s:`Police indicator · ${fmt(x.cy)} in 2025`}));
 const srcs=o.SOURCES.filter(x=>(x.title+" "+x.kw).toLowerCase().includes(q)).slice(0,3).map(x=>({go:"ps-sources",t:x.title,s:"Source library"}));
 const its=ctx.ITEMS.filter(i=>(i.code+" "+i.title+" "+i.tech+" "+i.tactic+" "+i.src+" "+i.logic+" "+i.ev).toLowerCase().includes(q)).sort((a,b)=>SW[b.sev]-SW[a.sev]).slice(0,8).map(i=>({open:i.k,t:`${i.code} · ${i.title}`,s:`${MODSHORT[i.num]} · ${i.tech} · ${i.sev}`}));
 if(views.length)groups.push(["Sections",views]);if(inds.length)groups.push(["Public safety",inds]);if(srcs.length)groups.push(["Sources",srcs]);if(its.length)groups.push(["SOC findings",its]);
 sch.res=groups.flatMap(g=>g[1]);let ix=0;
 box.innerHTML=groups.length?groups.map(([h,l])=>`<h4>${h}</h4>${l.map(r=>`<button role="option" data-ri="${ix++}"><b>${esc(r.t)}</b><span class="sub">${esc(r.s)}</span></button>`).join("")}`).join(""):`<p class="dim" style="padding:12px 14px">Nothing matches. Try an IP (203.0.113.87), a technique (T1490), or a word like overdose.</p>`;
 box.classList.add("on");sch.sel=-1}
export function pickResult(r){if(!r)return;$("#q").value="";closeSearch();if(r.open){openItem(r.open)}else if(r.ind){S.sel.ind=r.ind;go("ps-police",{tab:"explore"})}else go(r.go)}
