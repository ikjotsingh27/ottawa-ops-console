/* Lab tools 8, 9, 10 and 12: posture boards. */
import {statusOf} from "../state.js";
import {SW, esc, linkify, sevTag} from "../ui.js";

/* 8, 9, 10, 12 posture board */
export function postureTool(m){const s=[...m.items].sort((a,b)=>SW[b.sev]-SW[a.sev]);const done=s.filter(i=>statusOf(i.k)==="resolved").length;
 return`<div class="card"><div class="row" style="justify-content:space-between"><h3>${done} of ${s.length} fixed</h3><span class="dim" style="font-size:14px">Tick a finding once its first remediation step is done.</span></div><div class="meter" style="margin-top:8px"><i style="width:${done/s.length*100}%"></i></div>
 <table class="stack" style="margin-top:12px"><thead><tr><th>Fixed</th><th>Finding</th><th>First remediation step</th></tr></thead><tbody>${s.map(i=>`<tr><td><input type="checkbox" data-fix="${i.k}" ${statusOf(i.k)==="resolved"?"checked":""} aria-label="Mark ${esc(i.code)} fixed" style="width:22px;height:22px"></td><td><button class="ref" data-open="${i.k}">${esc(i.code)}</button> ${sevTag(i.sev)}<br><span style="font-size:14px">${esc(i.title)}</span></td><td class="dim" style="font-size:14px">${linkify((i.triage.split("\n")[0]||"").replace(/^\d+\.\s*/,""))}</td></tr>`).join("")}</tbody></table></div>`}
