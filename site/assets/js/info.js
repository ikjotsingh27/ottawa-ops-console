/* Info panels: the "what am I looking at" popover (bottom sheet on phones). Handles the legacy .ibtn and the new .ui-info buttons: both carry data-info.
   Page text comes from the dictionary keys info.<key>.title|what|source|cadence|read when present, else from the INFO table below (moved to the dictionary in Task 4.10). */
import {t} from "./i18n/index.js";
import {S, ctx} from "./state.js";
import {$, esc, icon, infoButton} from "./ui.js";

/* ============ INFO PANELS ============ */
const INFO={
 home:["Console home","Two desks side by side: Ottawa public safety and a SOC cyber defence lab.","Published City of Ottawa, Ottawa Police and Statistics Canada reports, five live public feeds, and 13 finished SOC lab projects.","Live tiles every 2 hours. Published figures when each report comes out.","Start at Situation now for the present, then pick a role or a desk. Each section has its own info button."],
 situation:["Situation now","Four live tiles: weather alerts, the longest border wait near Ottawa, active City road incidents, and new exploited vulnerabilities this week.","Environment Canada, CBSA, City of Ottawa traffic, CISA and the Canadian Centre for Cyber Security.","Checked every two hours by an automated job. The dot shows freshness: green under 2.5 hours, amber under 6 hours, red older.","Click a tile for detail. Copy hourly sitrep gives a short text report you can paste into an email or briefing."],
 roles:["Role views","Short paths through the console for five audiences.","Built from the research on what emergency managers, police boards, paramedic committees, CISOs and hiring panels look for.","Your choice is remembered in this browser.","Pick a role, then open the cards in order."],
 "ps-live":["Live conditions","Current weather and alerts, waits at border crossings near Ottawa, and active City of Ottawa road incidents.","Environment Canada city feed, CBSA border wait times open data, City of Ottawa traffic events feed.","Checked every 2 hours. CBSA updates at least hourly, the City feed continuously, weather alerts when issued.","Check the freshness tag on each panel before acting on a number. The sparkline shows the last 24 checks for each crossing."],
 "live-weather":["Weather and alerts","Active Environment Canada watches and warnings for Ottawa, current conditions and the next forecast periods.","Environment Canada Ottawa weather feed (weather.gc.ca).","Alerts as issued; conditions roughly hourly.","A red bordered box is an active alert. No alert shown means none in effect at the last check."],
 "live-border":["Border crossings near Ottawa","Estimated wait to reach the CBSA primary inspection booth, entering Canada, at crossings within reach of Ottawa.","CBSA Current Border Wait Times open data.","CBSA updates at least hourly; this console checks every two hours and keeps 7 days of history.","Travellers and commercial lanes are separate. 'No delay' means under about 5 minutes. The trend line builds up over the first day."],
 "live-traffic":["City road incidents","Active incidents on City of Ottawa roads: collisions, emergency closures, unplanned work and hazards.","City of Ottawa traffic events open data feed.","Live; checked every 2 hours here.","High priority means the City rates the impact as high. Construction and special events are counted separately."],
 "ops-district":["By police district","Year to date occurrences in each Ottawa Police district, with the change against the same days last year.","Ottawa Police crime map data (Community Safety Data Portal).","OPS updates daily at 7:30 a.m.; checked every 2 hours here.","Districts differ in size and population, so compare each district with itself over time, not with each other."],
 "ps-brief":["Briefing","The three points to lead with, a watchlist, six findings, and a ready situation report.","Ottawa Police, Fire, Paramedic and By-law reports.","When reports are published.","Use the three points for a short oral brief. The situation report tab gives copyable text."],
 "ps-police":["Police","Ottawa Police indicators: 2025 preliminary against 2024, 2026 year to date, the crime mix, and context such as the Crime Severity Index and 9-1-1 answering.","OPS Community Safety Data Portal, OPS 2025 Annual Report, Statistics Canada, the 9-1-1 annual report.","2026 year to date checked every 2 hours (OPS updates daily at 7:30 a.m.). The rest when reports come out.","Red means a rise in something that is better lower. Workload counts like calls are not scored. Click any indicator for its reading and citation."],
 csi:["Crime Severity Index","Statistics Canada's index weighting each crime by its seriousness, with 2006 Canada set to 100.","Statistics Canada, Uniform Crime Reporting Survey, released July 22, 2026.","Once a year, each July.","Lower is less severe crime. Ottawa here means the Ontario part of the Ottawa–Gatineau metro area. OPS publishes its own index, which is a different series."],
 e911:["9-1-1 call answering","How many 9-1-1 calls Ottawa received and how quickly they were answered.","Ottawa 9-1-1 2025 annual report to the Emergency Preparedness and Protective Services Committee.","Once a year.","The agreement target is 97% of calls answered within 6 seconds. Ottawa Police answers every call, then transfers fire and paramedic requests."],
 "ps-fire":["Fire","Ottawa Fire Services demand: calls, incidents, false alarms and fire responses, 2022 to 2025.","Ottawa Fire Services annual reports (2025 report received May 2026).","Once a year.","Calls, incidents and apparatus responses are three different counts. Never add them together."],
 "fire-trend":["Incident trend","Total incidents firefighters responded to each year.","OFS annual reports.","Yearly.","One incident can involve many calls and several trucks."],
 "fire-mix":["Incident mix","What the incidents actually were, using 2024, the latest year with a public breakdown.","OFS 2024 annual report.","Yearly.","Shares can include tiered medical responses that paramedics also attend."],
 "ps-para":["Paramedics","Ambulance availability (Level Zero), hospital offload delay, and response time targets.","Ottawa Paramedic Service annual reports (2025 report received June 2026), CBC and CTV coverage.","Once a year.","Level Zero is time with no ambulance free. Offload delay is time crews wait at hospitals and is the main driver of Level Zero."],
 levelzero:["Level Zero","Total minutes in the year when no paramedic crew was available to respond.","Ottawa Paramedic Service annual reports.","Yearly.","Lower is better. The goal is zero."],
 offload:["Hospital offload delay","Hours paramedics spent waiting at hospitals to hand patients over to emergency staff.","Ottawa Paramedic Service annual reports as reported by CBC and CTV.","Yearly.","The provincial standard is handover within 30 minutes, 9 times out of 10. Hours here are the yearly total across all crews."],
 "para-targets":["Response targets","Share of calls where crews arrived within the time Council set for each priority level.","Ottawa Paramedic Service 2025 annual report.","Yearly.","CTAS 1 is life threatening. Red means the 2025 target was missed."],
 "ps-bylaw":["By-law","By-law and Regulatory Services demand and enforcement.","2025 annual report to the Emergency Preparedness and Protective Services Committee, April 2026.","Once a year.","Requests are complaints and service calls; tickets are enforcement. They measure different things."],
 "bylaw-mix":["Request mix","Share of by-law service requests by type.","2024 committee update; the 2025 split was not in the public coverage.","Yearly.","Parking dominates; noise has been trending down."],
 "ps-place":["Place and context","How to move from city totals down to ward and neighbourhood views without misusing geomasked data.","OPS portal, Ottawa Neighbourhood Study, Statistics Canada.","Varies by source.","Use wards and neighbourhoods for patterns, never to point at an address."],
 "ps-sources":["Sources and caveats","Every source behind the numbers, live feed status, and the rules for citing correctly.","Publisher pages linked on each card.","Live feed status updates every two hours.","Check Before you cite before using a figure in a paper or briefing."],
 "soc-overview":["SOC overview","The 13 module SOC lab built around one intrusion, with your triage performance and the merged incident timeline.","Finished content from 13 SOC and Blue Team lab projects.","Static lab content; your triage states save in this browser.","Closure rate and times come from when you open, acknowledge and resolve findings."],
 "triage-metrics":["Triage performance","How quickly you work findings in this console.","Timestamps recorded in this browser when you first open a finding and change its state.","Updates as you work.","Real SOCs track mean time to detect and respond; this is the analyst-side equivalent for the lab."],
 "soc-feed":["Threat feed","New Canadian cyber alerts and the latest vulnerabilities CISA confirms are exploited in the wild.","Canadian Centre for Cyber Security RSS, CISA Known Exploited Vulnerabilities catalog.","Checked every 2 hours.","'In lab' means the vendor or product appears in the lab's findings, so it is a patch-first candidate."],
 "live-cccs":["Cyber Centre alerts","Alerts (AL) and advisories (AV) from Canada's national cyber authority.","cyber.gc.ca alerts and advisories feed.","Several items a day; checked every 2 hours.","Alerts are urgent threats or active campaigns; advisories are vendor patches and guidance."],
 "live-kev":["Known exploited vulnerabilities","The newest entries in CISA's catalog of vulnerabilities confirmed as exploited.","CISA KEV JSON feed.","Whenever CISA updates; checked every 2 hours.","The due date is the US federal deadline, a useful urgency signal. Ransomware use marks the highest risk."],
 "soc-queue":["Triage queue","All 107 lab findings in one list, worst first.","The 13 SOC lab modules.","Static content; states save in this browser.","Filter, open a finding, read the evidence, then set acknowledged or resolved."],
 module:["Lab module","One of 13 SOC and Blue Team projects: its findings, its working tool, the write-up, a report and the checklist.","Finished lab content from the project.","Static lab content.","Findings tab first, then try the tool. Codes like HUNT-05 in the text open that finding."],
};
const BTN="[data-info]";
const dictHas=key=>t("info."+key+".what")!=="info."+key+".what";
/* Returns {title, what, source, cadence, read} for a key, or null. */
function entry(key){
  let x=null;
  if(dictHas(key))x={title:t("info."+key+".title"),what:t("info."+key+".what"),source:t("info."+key+".source"),cadence:t("info."+key+".cadence"),read:t("info."+key+".read")};
  else if(INFO[key])x={title:INFO[key][0],what:INFO[key][1],source:INFO[key][2],cadence:INFO[key][3],read:INFO[key][4]};
  if(x&&key==="module"){const n=+S.view.slice(5);x.title=t("pop.moduleTitle",{n,title:ctx.MOD[n]?.title||""})}
  return x;
}
export const hasInfo=key=>!!(dictHas(key)||INFO[key]);
export function infoBtn(key){const x=entry(key);return x?infoButton(key,x.title):""}
const phone=()=>matchMedia("(max-width:719px)").matches;
export function openInfo(key,btn){const x=entry(key);if(!x)return;const pop=$("#pop");
 const part=(k,v)=>`<dt>${esc(t("pop."+k))}</dt><dd>${esc(v)}</dd>`;
 pop.innerHTML=`<button type="button" class="ui-pop-close" data-act="info-close" aria-label="${esc(t("pop.close"))}">${icon("close")}</button><p class="ui-pop-title" id="poph">${esc(x.title)}</p><dl>${part("what",x.what)}${part("source",x.source)}${part("cadence",x.cadence)}${part("read",x.read)}</dl>`;
 document.querySelectorAll(BTN+"[aria-expanded=true]").forEach(b=>b.setAttribute("aria-expanded","false"));
 btn.setAttribute("aria-expanded","true");S.infoBtn=btn;pop.classList.add("is-open");placeInfo();pop.querySelector(".ui-pop-close").focus({preventScroll:true})}
/* Desktop: under its button, in page coordinates so it scrolls with the page. Phones: CSS bottom sheet. */
export function placeInfo(){const pop=$("#pop"),btn=S.infoBtn;if(!btn||!btn.isConnected){closeInfo();return}
 if(phone()){pop.style.left="";pop.style.top="";return}
 const r=btn.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
 const left=Math.min(Math.max(12,r.left-20),innerWidth-pw-12);let top=r.bottom+8;if(top+ph>innerHeight-12&&r.top-ph-8>=12)top=r.top-ph-8;
 pop.style.left=left+scrollX+"px";pop.style.top=top+scrollY+"px"}
export const infoOpen=()=>$("#pop").classList.contains("is-open");
export function closeInfo({restore=true}={}){const pop=$("#pop");if(!pop.classList.contains("is-open"))return;pop.classList.remove("is-open");const b=S.infoBtn;S.infoBtn=null;
 if(b){b.setAttribute("aria-expanded","false");if(restore&&b.isConnected&&(pop.contains(document.activeElement)||document.activeElement===document.body))b.focus({preventScroll:true})}}
