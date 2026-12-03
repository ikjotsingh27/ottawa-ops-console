/* Page chrome: clock, side rail, open and critical counts, live status pill. */
import {ageMin, ago} from "./format.js";
import {MODSHORT, PSV, deskOf} from "./routes.js";
import {S, ctx, statusOf} from "./state.js";
import {$, esc} from "./ui.js";

/* ---------- clock (fixed: 24h cycle never shows 24:00) ---------- */
export function tick(){const now=new Date();$("#clk").textContent=now.toLocaleTimeString("en-CA",{timeZone:"America/Toronto",hourCycle:"h23",hour:"2-digit",minute:"2-digit",second:"2-digit"});$("#clkd").textContent=now.toLocaleDateString("en-CA",{timeZone:"America/Toronto",weekday:"short",month:"short",day:"numeric"})+" · Toronto"}
export function openCount(num){return ctx.MOD[num].items.filter(i=>statusOf(i.k)==="open").length}
export function critOpen(num){return ctx.MOD[num].items.filter(i=>i.sev==="critical"&&statusOf(i.k)==="open").length}
export function renderRail(){
  const d=deskOf(S.view);let h="";
  const b=(v,label,n,c)=>`<button data-go="${v}" ${S.view===v?'aria-current="true"':""}>${esc(label)}${n!=null?`<span class="n ${c?"c":""}">${n}</span>`:""}</button>`;
  if(d==="home"){h=`<h5>Desks</h5><div class="nav">${b("home","Home")}${b("ps-live","Live conditions")}${b("ps-brief","Public safety briefing")}${b("soc-feed","Threat feed")}${b("soc-overview","SOC overview")}${b("soc-queue","Triage queue",ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length)}</div>`}
  else if(d==="ps"){h=`<h5>Ottawa public safety</h5><div class="nav">${PSV.map(([v,l])=>b(v,l)).join("")}</div>`}
  else{
    h=`<div class="navwrap"><h5>Cyber defence</h5><div class="nav">${b("soc-overview","Overview")}${b("soc-feed","Threat feed")}${b("soc-queue","Triage queue",ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length)}</div>`;
    const cats=[...new Set(ctx.D.soc.map(m=>m.cat))];
    for(const c of cats){h+=`<h5>${esc(c)}</h5><div class="nav">${ctx.D.soc.filter(m=>m.cat===c).map(m=>{const co=critOpen(m.num);return b("soc-m"+m.num,m.num+". "+MODSHORT[m.num],co||openCount(m.num),co>0)}).join("")}</div>`}
    h+="</div>";
  }
  $("#rail").innerHTML=h;
  document.querySelectorAll(".desks button").forEach(x=>x.setAttribute("aria-current",String(x.dataset.desk===d)));
}
export function updatePill(){const el=$("#livep");if(!el)return;const g=ctx.LIVE?.generatedAt;const srcs=Object.values(ctx.LIVE?.sources||{});const ok=srcs.filter(s=>s.ok).length;const m=ageMin(g);const cls=!g?"":m<=150&&ok===srcs.length?"ok":m<=300?"warn":"bad";el.querySelector("i").className=cls;el.querySelector("span").textContent=g?`Live · ${ok}/${srcs.length} feeds · ${ago(g)}`:"Live feeds offline"}
