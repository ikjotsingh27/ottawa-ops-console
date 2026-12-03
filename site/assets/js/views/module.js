/* SOC module view and the module report text. */
import {openCount} from "../shell.js";
import {S, ctx, statusOf} from "../state.js";
import {SEVS, SW, esc, itemRow, linkify, sevTag, legacyTabs} from "../ui.js";
import {TOOLS} from "../tools/index.js";
import {postureTool} from "../tools/posture.js";

export function vModule(num){
  const m=ctx.MOD[num];const v="soc-m"+num;
  const toolName={1:"Rule tester",2:"Log search",3:"YARA tester",4:"Run a hunt",5:"Enrich",6:"Sandbox replay",7:"Super-timeline",8:"Posture board",9:"Posture board",10:"Posture board",11:"Patch order",12:"Posture board",13:"Classify email"}[num];
  const t=legacyTabs(v,[["findings","Findings"],["tool",toolName],["writeup","Write-up"],["report","Report"],["steps","Checklist"]]);
  const sf=S.sel["msev"+num]||"all";
  let body="";
  if(t.cur==="findings"){const list=m.items.filter(i=>sf==="all"||i.sev===sf);body=`<div class="chips" style="margin-bottom:12px">${["all",...SEVS].filter(s=>s==="all"||m.items.some(i=>i.sev===s)).map(s=>`<button class="chip" data-msev="${s}" aria-pressed="${sf===s}">${s==="all"?`All (${m.items.length})`:`${sevTag(s)} ${m.items.filter(i=>i.sev===s).length}`}</button>`).join("")}</div><div class="list">${list.map(itemRow).join("")}</div>`}
  else if(t.cur==="tool")body=TOOLS[num]?TOOLS[num](m):postureTool(m);
  else if(t.cur==="writeup"){const names={problem:"Problem",methodology:"Methodology",findings:"Findings",challenges:"Challenges",learned:"What I learned"};body=Object.entries(names).filter(([k])=>m.writeup[k]).map(([k,l],ix)=>`<details ${ix===0?"open":""}><summary>${l}</summary><div>${m.writeup[k].split(/\n+/).map(p=>`<p>${linkify(p)}</p>`).join("")}</div></details>`).join("")}
  else if(t.cur==="report"){const rep=reportText(m);body=`<div class="card"><div class="row" style="justify-content:space-between"><p class="dim">Findings in severity order with evidence and the first remediation step, in plain text.</p><button class="btn" data-act="copy-report" data-num="${num}">Copy report</button></div><pre style="margin-top:12px;max-height:560px">${esc(rep)}</pre></div>`}
  else body=`<div class="card"><ol style="margin:0;padding-left:20px">${m.steps.map(s=>`<li style="padding:5px 0">${esc(s)} <span class="good" aria-label="done">✓</span></li>`).join("")}</ol><p class="dim" style="margin-top:10px;font-size:14px">All checklist steps were completed in the original project.${m.url?` Project brief: <a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.url)}</a>`:""}</p></div>`;
  const o=openCount(num);
  return`<div class="head"><div><p class="faint mono" style="font-size:13px">Module ${num} of 13 · ${esc(m.cat)}</p><h1 style="margin-top:4px">${esc(m.title)}</h1><p>${esc(m.desc)}</p></div><div style="min-width:200px"><p class="dim" style="font-size:13px">${m.items.length-o} of ${m.items.length} triaged</p><div class="meter" style="margin-top:6px"><i style="width:${(m.items.length-o)/m.items.length*100}%"></i></div></div></div>${t.html}<div id="tool">${body}</div>`;
}
export function reportText(m){const s=[...m.items].sort((a,b)=>SW[b.sev]-SW[a.sev]);const L=[`${m.title} - Report`,`Module ${m.num} of 13 · Unified Operations Console`,m.desc,`Findings: ${m.items.length} (${SEVS.map(x=>`${m.items.filter(i=>i.sev===x).length} ${x}`).join(", ")})`,""];
  s.forEach((i,ix)=>L.push(`${ix+1}. [${i.sev.toUpperCase()}] ${i.code} ${i.title}`,`    ${i.tech} · ${i.tactic} · Source: ${i.src}`,`    State: ${statusOf(i.k)}`,`    Evidence: ${(i.ev.split("\n")[0]||"").slice(0,300)}`,`    Triage / remediation: ${(i.triage.split("\n")[0]||"").slice(0,300)}`,""));
  if(m.writeup.findings)L.push("Summary of findings (from the project write-up):",m.writeup.findings);return L.join("\n")}
