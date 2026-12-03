/* Home view, situation tiles, hourly situation report and role picker. */
import {ago, fmt, pctTxt, ratio, waitTxt} from "../format.js";
import {infoBtn} from "../info.js";
import {liveMissing} from "../live.js";
import {P, ctx, statusOf} from "../state.js";
import {L, SEVS, bars, cols, esc, freshTag, itemRow, kpi} from "../ui.js";
import {O, ind} from "./shared.js";

export function vHome(){
  const o=O(),lz=o.PARA.levelZero,sh=ind("shootings"),rb=ind("robbery");
  const sevCounts=SEVS.map(s=>({s,n:ctx.ITEMS.filter(i=>i.sev===s).length,open:ctx.ITEMS.filter(i=>i.sev===s&&statusOf(i.k)==="open").length}));
  const openN=ctx.ITEMS.filter(i=>statusOf(i.k)==="open").length;
  const topCrit=ctx.ITEMS.filter(i=>i.sev==="critical"&&statusOf(i.k)==="open").slice(0,4);
  return`<div class="head"><div><h1>Two desks, one briefing</h1><p>Ottawa's emergency services, measured from published reports and live public feeds, beside a 13 module SOC console built around one lab intrusion. Start with what is happening now, then pick your role or a desk.</p></div></div>${situation()}${rolePicker()}
  <div class="grid g2">
   <section class="card"><div class="row" style="justify-content:space-between"><h2>Public safety · Ottawa</h2><button class="btn ghost" data-go="ps-brief">Open briefing</button></div>
    <p class="dim" style="margin-top:6px">Paramedic availability is the year's operational change: minutes with no ambulance available fell to ${fmt(lz[4].minutes)} in 2025.</p>
    <div style="margin-top:10px">${cols(lz.map((r,i)=>({label:r.year,v:r.minutes,color:i===4?"var(--good)":i===1?"var(--crit)":"var(--dusk)"})))}</div>
    <div class="grid g2" style="margin-top:14px">
     ${kpi(fmt(sh.cy),"Shootings · 2025 prelim",`<span class="chg good">${pctTxt(ratio(sh.cy,sh.py))}</span> from ${fmt(sh.py)}`)}
     ${kpi(fmt(rb.cy),"Robbery · 2025 prelim",`<span class="chg bad">${pctTxt(ratio(rb.cy,rb.py))}</span> from ${fmt(rb.py)}`)}
    </div></section>
   <section class="card"><div class="row" style="justify-content:space-between"><h2>Cyber defence · SOC</h2><button class="btn ghost" data-go="soc-overview">Open SOC</button></div>
    <p class="dim" style="margin-top:6px">${openN} of ${ctx.ITEMS.length} findings still open across 13 modules. One intrusion runs through them all: source 203.0.113.87, command and control 198.51.100.23:8443, lure Invoice_Q3.docm.</p>
    <div style="margin-top:14px">${bars(sevCounts.map(x=>({label:x.s[0].toUpperCase()+x.s.slice(1),v:x.n,txt:`${x.open} open / ${x.n}`,color:`var(--${x.s==="critical"?"crit":x.s==="high"?"high":x.s==="medium"?"med":"low"})`})))}</div>
    <h3 style="margin-top:18px">Critical and still open</h3>
    <div class="list" style="margin-top:8px">${topCrit.map(itemRow).join("")||`<p class="dim">No open critical findings. Nice work.</p>`}</div>
   </section>
  </div>`;
}
function situation(){
  if(!ctx.LIVE)return`<section class="sec" style="margin-top:0;margin-bottom:22px"><h2>Situation now${infoBtn("situation")}</h2>${liveMissing()}</section>`;
  const wd=L("weather")?.data,bd=L("border")?.data,td=L("traffic")?.data,cd=L("cyber")?.data,kd=L("kev")?.data;
  const local=(bd?.crossings||[]).filter(c=>c.local&&typeof c.travellers==="number");const mx=local.sort((a,b)=>b.travellers-a.travellers)[0];
  const tile=(go,label,big,sub,id)=>`<button class="tile" data-go="${go}"><span class="row" style="justify-content:space-between;width:100%"><b style="font-size:14px">${label}</b>${freshTag(id).replace(/ · <a[^>]*>source<\/a>/,"")}</span><span class="big">${big}</span><span class="dim" style="font-size:13.5px">${sub}</span></button>`;
  return`<section style="margin-bottom:22px"><div class="row" style="justify-content:space-between"><h2>Situation now${infoBtn("situation")}</h2><button class="btn ghost" data-act="copy-hourly">Copy hourly sitrep</button></div>
  <div class="grid g4" style="margin-top:12px">
   ${tile("ps-live","Weather",wd?(wd.alerts.length?`<span class="critical">${wd.alerts.length} alert${wd.alerts.length>1?"s":""}</span>`:esc(wd.current?.temperature||"No alerts")):"n/a",wd?esc(wd.alerts[0]?.title||wd.current?.title||""):"Waiting for first run","weather")}
   ${tile("ps-live","Border near Ottawa",mx?waitTxt(mx.travellers):"n/a",mx?"Longest local wait: "+esc(mx.name):"No local data","border")}
   ${tile("ps-live","Road incidents",td?td.counts.incidents:"n/a",td?`${td.counts.highPriority} high priority · ${td.counts.construction} construction`:"No data","traffic")}
   ${tile("soc-feed","Cyber threats",kd?`${kd.added7} <small class="dim" style="font-size:14px">new KEV this week</small>`:"n/a",cd?.items?.[0]?esc(cd.items[0].title.slice(0,70)):"No advisories","kev")}
  </div></section>`;
}
export function hourlySitrep(){
  const t=new Date().toLocaleString("en-CA",{timeZone:"America/Toronto",dateStyle:"medium",timeStyle:"short",hourCycle:"h23"});
  const wd=L("weather")?.data,bd=L("border")?.data,td=L("traffic")?.data,kd=L("kev")?.data,cd=L("cyber")?.data;
  const L2=[`Ottawa situation report, ${t} ET. Live feeds last checked ${ago(ctx.LIVE?.generatedAt)}.`];
  if(wd)L2.push(`Weather: ${wd.alerts.length?wd.alerts.map(a=>a.title).join("; "):"no watches or warnings"}. ${wd.current?`Now ${wd.current.title}.`:""}`);
  if(bd)L2.push(`Border near Ottawa: ${bd.crossings.filter(c=>c.local).map(c=>`${c.name} ${waitTxt(c.travellers)}`).join("; ")||"no data"}.`);
  if(td)L2.push(`City roads: ${td.counts.incidents} active incidents, ${td.counts.highPriority} high priority, ${td.counts.construction} construction events.`);
  if(kd)L2.push(`Cyber: ${kd.added7} vulnerabilities added to CISA's exploited list this week.${cd?.items?.[0]?" Latest Cyber Centre item: "+cd.items[0].title+".":""}`);
  const y=O().Y2025;L2.push(`Context: Level Zero ${fmt(y.para.levelZero)} minutes in 2025; life threatening response ${y.para.ctas1}% within 8 minutes (target 75%). Fire incidents ${fmt(y.fire.incidents)} in 2025. Ottawa crime severity index ${y.statcan.ottawaCsi} (2025).`);
  return L2.join("\n");
}
/* ============ ROLE VIEWS ============ */
const ROLES={
 em:{label:"Emergency manager",why:"Common operating picture first: current hazards, roads, border, then service capacity.",go:[["ps-live","Live conditions","Weather alerts, road incidents and border waits right now"],["ps-para","Paramedic capacity","Level Zero and offload delay decide surge capacity"],["ps-fire","Fire demand","Calls up 9% in 2025"],["ps-sources","Feed status","Check every source is fresh before you brief"]]},
 board:{label:"Police board member",why:"Trends and accountability: year to date, the 2025 picture, and the caveats to cite.",go:[["ps-police","2026 year to date","Live CompStat style comparison"],["ps-police","Indicators","2025 preliminary against 2024","explore"],["ps-brief","Briefing","Three points and the situation report"],["ps-sources","Before you cite","Which numbers not to mix","cav"]]},
 para:{label:"Paramedic or council committee",why:"Availability and its driver: Level Zero, offload delay, response targets.",go:[["ps-para","Paramedics","2025 targets and Level Zero"],["ps-fire","Fire medical calls","Tiered response changes"],["ps-live","Live conditions","Weather and road disruptions affecting response"]]},
 ciso:{label:"SOC manager or CISO",why:"What changed today, what is open, and how fast the team closes it.",go:[["soc-feed","Threat feed","New exploited vulnerabilities and Canadian alerts"],["soc-queue","Triage queue","All open findings, worst first"],["soc-overview","SOC overview","Closure rate and time to resolve"],["soc-m11","Patch order","Vulnerability priorities"]]},
 hire:{label:"Hiring panel",why:"How this analyst sources, caveats and briefs: start with the method, then the tools.",go:[["ps-sources","Sources and caveats","Every number traced to its publisher"],["ps-live","Live border panel","CBSA wait times, checked every 2 hours"],["soc-m5","Threat intel enrichment","Pivoting on an indicator across 13 modules"],["ps-brief","Briefing","Oral brief and situation report"]]},
};
function rolePicker(){const r=P.role;const R=ROLES[r];
 return`<section style="margin-bottom:22px"><h2>Start from your role${infoBtn("roles")}</h2><div class="roles">${Object.entries(ROLES).map(([k,v])=>`<button class="chip" data-role="${k}" aria-pressed="${r===k}">${v.label}</button>`).join("")}${r?`<button class="chip" data-role="">Clear</button>`:""}</div>
 ${R?`<p class="dim" style="margin-bottom:10px">${esc(R.why)}</p><div class="grid g4">${R.go.map(([v,l,d,tab])=>`<button class="tile" data-go="${v}" ${tab?`data-gotab="${tab}"`:""}><b>${esc(l)}</b><span class="dim" style="font-size:14px">${esc(d)}</span></button>`).join("")}</div>`:`<p class="dim">Pick a role to get a short path through the console built for that job.</p>`}</section>`}
