/* Lab tool 1: detection rule test. */
import {ctx, logAct} from "../state.js";
import {$, esc, sevTag, toast} from "../ui.js";

/* 1 Detection: event IDs now need word boundaries, so ports, PIDs and timestamps no longer trigger rules */
const cnt=(t,re)=>(t.match(re)||[]).length;
/* lab evidence often summarises bursts ("repeated 14 times", "x11 more"), so those count as events too */
const fails=t=>cnt(t,/\b4625\b|failed password|failed logon/gi)+[...t.matchAll(/repeated (\d+) times|\(x(\d+) more/gi)].reduce((s,m)=>s+ +(m[1]||m[2]),0);
const SIG={
 "T1110.001":t=>{const n=fails(t);return n>=5?`${n} failed logon events (rule fires at 10 in 5 minutes; tester threshold 5)`:null},
 "T1110.003":t=>{const names=new Set([...t.matchAll(/account(?: name)?:\s*([^\s]+)|for (?:invalid user )?([\w.-]+) from/gi)].map(m=>(m[1]||m[2]||"").toLowerCase()));const da=+((t.match(/(\d+) distinct accounts/i)||[])[1]||0);const acc=Math.max(names.size,da);const n=fails(t)+(da>names.size?da-names.size:0);return n>=8&&acc>=4?`${n} failures across ${acc} accounts: one password tried on many accounts`:null},
 "T1059.001":t=>/powershell/i.test(t)&&/-enc\b|encodedcommand|-w hidden|-windowstyle hidden|downloadstring|invoke-expression|\biex\b/i.test(t)?"PowerShell with encoded or hidden execution flags":null,
 "T1003.001":t=>/lsass/i.test(t)&&/processaccess|grantedaccess|mimikatz|sekurlsa|\b0x1010\b|\b0x1410\b|\b0x1438\b/i.test(t)?"A process opening LSASS memory with a credential dumping access mask":null,
 "T1053.005":t=>(/\b4698\b/.test(t)||/schtasks/i.test(t))&&/\/create|scheduled task was created/i.test(t)?"Scheduled task creation (4698 or schtasks /create)":null,
 "T1136.001":t=>/\b(?:EventID|EventCode|Event ID)[=:\s]*(?:4720|4732)\b/i.test(t)||(/account (?:was )?created|added to a security/i.test(t)&&/administrators|domain admins/i.test(t))?"Account creation (4720) or privileged group change (4732)":null,
 "T1021.002":t=>/psexec|psexesvc|admin\$/i.test(t)?"PsExec style remote execution over admin shares":null,
 "T1490":t=>(/vssadmin/i.test(t)&&/delete shadows/i.test(t))||(/wmic/i.test(t)&&/shadowcopy delete/i.test(t))||(/bcdedit/i.test(t)&&/recoveryenabled no/i.test(t))||(/wbadmin/i.test(t)&&/delete/i.test(t))?"Shadow copy or recovery destruction: the ransomware precursor":null,
 "T1547.001":t=>/currentversion\\run\b/i.test(t)||(/registry value set|run key/i.test(t)&&/appdata|\\temp\\|users\\public|programdata/i.test(t))?"Run key persistence pointing into a user writable path":null,
 "T1071.004":t=>{const n=[...t.matchAll(/\b([a-z0-9_-]{28,})\./gi)].length+ +((t.match(/(\d+) similar [\w-]+ subdomains/i)||[])[1]||0);return n>=3?`${n} abnormally long DNS labels: the tunneling pattern`:null}};
export const tool1=m=>`<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start" id="tgrid"><div class="card"><label class="f" for="dsamp">Load sample evidence</label><select class="in" id="dsamp"><option value="">Choose a sample…</option>${m.items.map((i,ix)=>`<option value="${ix}">${esc(i.code)} · ${esc(i.title.slice(0,60))}</option>`).join("")}<option value="benign">Benign: normal admin activity</option></select>
 <label class="f" for="dtext" style="margin-top:12px">Paste log lines</label><textarea class="in" id="dtext" placeholder="Paste Windows, Sysmon, Linux or DNS log text"></textarea><div class="row" style="margin-top:10px"><button class="btn" data-act="run-det">Run all ${m.items.length} rules</button></div></div><div id="tout"><div class="card"><p class="dim">Results show here. Each rule is tested with the signature its own logic describes.</p></div></div></div>`;
export function runDet(){const t=$("#dtext").value;if(!t.trim()){toast("Paste some log text first");return}const m=ctx.MOD[1];const res=m.items.map(i=>({i,hit:SIG[i.tech]?SIG[i.tech](t):null}));const fired=res.filter(r=>r.hit);
 logAct("detection",`Detection test: ${fired.length} of ${m.items.length} rules fired`);
 $("#tout").innerHTML=`<div class="card"><h3>${fired.length} of ${m.items.length} rules fired</h3><div class="list" style="margin-top:10px">${res.sort((a,b)=>(b.hit?1:0)-(a.hit?1:0)).map(r=>`<div class="it" style="cursor:default"><span class="dot ${r.hit?r.i.sev:""}" style="${r.hit?"":"color:var(--ls3)"}"></span><span><span class="nm">${esc(r.i.title)}</span><span class="meta" style="display:block">${esc(r.i.tech)} · ${r.hit?esc(r.hit):"No match"}</span></span>${r.hit?sevTag(r.i.sev):`<span class="st">quiet</span>`}</div>`).join("")}</div></div>`}
