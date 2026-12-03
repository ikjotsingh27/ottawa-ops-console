/* Police view and the year to date panel. */
import {fmt, pctTxt, ratio} from "../format.js";
import {infoBtn} from "../info.js";
import {liveMissing} from "../live.js";
import {S, ctx} from "../state.js";
import {L, bars, esc, freshTag, kpi, srcLine, legacyTabs} from "../ui.js";
import {O, ind, toneOf} from "./shared.js";

export function vPolice(){
  const o=O();const t=legacyTabs("ps-police",[["explore","Indicators"],["ytd","2026 year to date"],["mix","Crime mix"],["totals","Two totals and context"]]);
  let body="";
  if(t.cur==="explore"){
    const sel=ind(S.sel.ind||"total")||o.INDICATORS[3];const r=ratio(sel.cy,sel.py),tone=toneOf(sel);
    const share=sel.shareOf==="total-crime"?`<p class="note" style="margin-top:12px">${(sel.cy/o.POLICE_TOTAL*100).toFixed(1)}% of 2025 total crime (${fmt(o.POLICE_TOTAL)}). Categories overlap, so these shares are not slices of one pie.</p>`:"";
    body=`<div class="grid" style="grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);align-items:start" id="polgrid">
     <div class="card" style="padding:6px 8px"><table class="stack"><thead><tr><th>Indicator</th><th class="r">2025 prelim</th><th class="r">2024</th><th class="r">Change</th></tr></thead><tbody>${o.INDICATORS.map(x=>{const tn=toneOf(x);return`<tr class="pick ${x.id===sel.id?"on":""}" data-ind="${x.id}" tabindex="0"><td><b>${esc(x.name)}</b></td><td class="r">${fmt(x.cy)}</td><td class="r">${fmt(x.py)}</td><td class="r"><span class="chg ${tn}">${pctTxt(ratio(x.cy,x.py))}</span></td></tr>`}).join("")}</tbody></table></div>
     <div class="card" style="position:sticky;top:130px"><p class="faint" style="font-size:13px">Selected indicator</p><h2 style="margin-top:4px">${esc(sel.name)}</h2>
      <div class="grid g2" style="margin-top:14px"><div class="kpi"><div class="v">${fmt(sel.cy)}</div><div class="k">2025 preliminary</div></div><div class="kpi"><div class="v ${tone}">${pctTxt(r)}</div><div class="k">${sel.cy-sel.py>0?"+":""}${fmt(sel.cy-sel.py)} on 2024</div></div></div>
      <div style="margin-top:16px">${bars([{label:"2024",v:sel.py},{label:"2025 prelim",v:sel.cy,color:tone==="bad"?"var(--crit)":tone==="good"?"var(--good)":"var(--dusk)"}])}</div>
      <p style="margin-top:14px">${esc(sel.note)}</p><p class="dim" style="margin-top:8px">${esc(sel.reading)}</p>${share}
      <div class="row" style="margin-top:14px"><button class="btn ghost" data-act="cite" data-id="${sel.id}">Copy citation</button></div>
      ${sel.polarity==="context"?`<p class="faint" style="font-size:13px;margin-top:10px">Workload indicator: a rise is not scored as good or bad.</p>`:""}</div></div>`;
  }else if(t.cur==="ytd"){body=policeYtd();
  }else if(t.cur==="mix"){
    const rows=o.INDICATORS.filter(x=>x.shareOf).sort((a,b)=>b.cy-a.cy);
    body=`<div class="card"><h3>Offence categories, 2025 preliminary</h3><p class="dim">Count and share of total crime excluding traffic (${fmt(o.POLICE_TOTAL)}).</p><div style="margin-top:14px">${bars(rows.map(x=>({label:x.name,v:x.cy,txt:`${fmt(x.cy)} · ${(x.cy/o.POLICE_TOTAL*100).toFixed(1)}%`})))}</div><p class="note" style="margin-top:14px">Theft under $5,000 alone is ${(ind("theft").cy/o.POLICE_TOTAL*100).toFixed(0)}% of all crime. That is why the total can stay flat while shootings and homicides fall.</p></div>`;
  }else{
    const sc=o.STATCAN,y5=o.Y2025.statcan,e9=o.Y2025.e911;
    body=`<div class="grid g3">${kpi(fmt(o.POLICE_TOTAL),"Portal preliminary total","Crime excluding traffic, 2025. OPS labels it +1% on "+fmt(o.POLICE_TOTAL_PRIOR)+".")}${kpi(fmt(o.ANNUAL_OFFENCES),"Annual Report, rounded","2025 Annual Report offence figure. Same year, different publication.")}${kpi("~"+fmt(o.ANNUAL_CALLS),"Calls and online reports","2025 Annual Report. Clearance rate "+sc.clearance+"%.")}</div>
     <p class="note sec">Do not argue ${fmt(o.POLICE_TOTAL)} against ${fmt(o.ANNUAL_OFFENCES)}. They come from two publications with two rounding rules.</p>
     <div class="sec"><h2>Crime Severity Index, 2025${infoBtn("csi")}</h2><div class="card">${bars([{label:"Ottawa (StatCan) 2025",v:y5.ottawaCsi,txt:y5.ottawaCsi.toFixed(1)},{label:"Ottawa (StatCan) 2024",v:sc.ottawaCsi,txt:String(sc.ottawaCsi),color:"var(--faint)"},{label:"Toronto 2025",v:y5.torontoCsi,txt:y5.torontoCsi.toFixed(1),color:"var(--faint)"},{label:"Ontario 2025",v:y5.ontarioCsi,txt:y5.ontarioCsi.toFixed(1),color:"var(--faint)"},{label:"Canada 2025",v:y5.canadaCsi,txt:y5.canadaCsi.toFixed(1),color:"var(--faint)"}])}<p class="dim" style="margin-top:12px">Ottawa's index fell ${Math.abs(y5.ottawaCsiChange)}% in 2025, and its crime rate per 100,000 fell ${Math.abs(y5.ottawaRateChange)}% to ${fmt(y5.ottawaRate)} (Canada ${fmt(y5.canadaRate)}). OPS reports its own index (${sc.opsCsi} for 2024), a different series. Do not average them.</p></div></div>
     <div class="sec"><h2>9-1-1 call answering, 2025${infoBtn("e911")}</h2><div class="grid g3">${kpi(fmt(e9.calls),"9-1-1 calls · 2025",`<span class="chg neutral">${pctTxt(ratio(e9.calls,e9.calls2024))}</span> on ${fmt(e9.calls2024)}; ${fmt(e9.calls2023)} in 2023`)}${kpi(e9.answered6s+"%","Answered within 6 seconds",`Target ${e9.target}%. Missed for the ${e9.missedYears}th straight year.`,"bad")}${kpi("Police","Answers every 9-1-1 call","OPS triages each call, then transfers fire and paramedic requests.")}</div></div>
     ${srcLine(y5)}${srcLine(e9)}`;
  }
  return`<div class="head"><div><h1>Police · Ottawa Police Service</h1><p>Serious violence fell in 2025 while everyday crime did not. Pick an indicator to see its 2024 to 2025 move, how to read it, and a ready citation.</p></div><span class="tag">OPS · 2025 preliminary</span></div>${t.html}${body}`;
}
function policeYtd(){
  const s=L("ops");
  if(!ctx.LIVE)return liveMissing();
  if(!s?.data)return`<div class="notice"><b>The 2026 year to date feed has not loaded yet.</b> ${freshTag("ops")}<br>It comes from the Ottawa Police crime map data, updated daily at 7:30 a.m. Meanwhile, the official 2026 crime map is at <a href="https://data.ottawapolice.ca" target="_blank" rel="noopener">data.ottawapolice.ca</a>.${s?.error?`<br><span class="faint" style="font-size:12.5px">Last error: ${esc(s.error)}</span>`:""}</div>`;
  const d=s.data;const r=ratio(d.totalYtd,d.totalPrior);
  return`<div class="row" style="justify-content:space-between;margin-bottom:12px"><p class="dim">Occurrences reported to Ottawa Police from January 1 to ${esc(d.asOf)}, against the same days of ${d.year-1}. Preliminary: late reports still arrive.</p>${freshTag("ops")}</div>
  <div class="grid g3">${kpi(fmt(d.totalYtd),`Occurrences · ${d.year} to date`,`<span class="chg ${r>0.02?"bad":r<-0.02?"good":"flat"}">${pctTxt(r)}</span> on ${fmt(d.totalPrior)} same period ${d.year-1}`)}</div>
  <div class="card sec" style="padding:6px 8px"><table class="stack"><thead><tr><th>Category</th><th class="r">${d.year} YTD</th><th class="r">${d.year-1} same period</th><th class="r">Change</th></tr></thead><tbody>${d.rows.map(x=>{const rr=ratio(x.ytd,x.prior);return`<tr><td><b>${esc(x.category)}</b></td><td class="r">${fmt(x.ytd)}</td><td class="r">${fmt(x.prior)}</td><td class="r"><span class="chg ${rr>0.02?"bad":rr<-0.02?"good":"flat"}">${x.prior?pctTxt(rr):"new"}</span></td></tr>`}).join("")}</tbody></table></div>
  ${d.shootings||d.hateCrimes?`<div class="grid g3 sec">${d.shootings?kpi(fmt(d.shootings.ytd),"Shooting occurrences · "+d.year+" to date",`<span class="chg ${d.shootings.ytd>d.shootings.prior?"bad":"good"}">${pctTxt(ratio(d.shootings.ytd,d.shootings.prior))}</span> on ${fmt(d.shootings.prior)}`):""}${d.hateCrimes?kpi(fmt(d.hateCrimes.ytd),"Hate crime occurrences · "+d.year+" to date",`<span class="chg ${d.hateCrimes.ytd>d.hateCrimes.prior?"bad":"good"}">${pctTxt(ratio(d.hateCrimes.ytd,d.hateCrimes.prior))}</span> on ${fmt(d.hateCrimes.prior)}`):""}</div>`:""}
  ${d.districts?`<div class="card sec"><h3>By police district${infoBtn("ops-district")}</h3><div style="margin-top:12px">${bars(d.districts.map(x=>({label:/^\d+$/.test(x.category)?"District "+x.category:x.category,v:x.ytd,txt:`${fmt(x.ytd)} · ${x.prior?pctTxt(ratio(x.ytd,x.prior)):"new"}`})),"var(--acc)")}</div></div>`:""}
  <p class="note sec">Year to date compares like with like (same calendar days). Small categories swing a lot over a few weeks, so read direction over months, not days.</p>`;
}
