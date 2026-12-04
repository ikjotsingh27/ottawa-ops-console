/* Lab tool 1: detection rule test. */
import {t, t as tr} from "../i18n/index.js";
import {ctx, logAct} from "../state.js";
import {$, button, esc, panel, pill, toast} from "../ui.js";
import {field, resultRow} from "../views/soc-parts.js";

/* 1 Detection: event IDs now need word boundaries, so ports, PIDs and timestamps no longer trigger rules */
const cnt=(t,re)=>(t.match(re)||[]).length;
/* lab evidence often summarises bursts ("repeated 14 times", "x11 more"), so those count as events too */
const fails=t=>cnt(t,/\b4625\b|failed password|failed logon/gi)+[...t.matchAll(/repeated (\d+) times|\(x(\d+) more/gi)].reduce((s,m)=>s+ +(m[1]||m[2]),0);
const SIG={
 "T1110.001":t=>{const n=fails(t);return n>=5?tr("tool.1.hit.T1110.001",{n}):null},
 "T1110.003":t=>{const names=new Set([...t.matchAll(/account(?: name)?:\s*([^\s]+)|for (?:invalid user )?([\w.-]+) from/gi)].map(m=>(m[1]||m[2]||"").toLowerCase()));const da=+((t.match(/(\d+) distinct accounts/i)||[])[1]||0);const acc=Math.max(names.size,da);const n=fails(t)+(da>names.size?da-names.size:0);return n>=8&&acc>=4?tr("tool.1.hit.T1110.003",{n,acc}):null},
 "T1059.001":t=>/powershell/i.test(t)&&/-enc\b|encodedcommand|-w hidden|-windowstyle hidden|downloadstring|invoke-expression|\biex\b/i.test(t)?tr("tool.1.hit.T1059.001"):null,
 "T1003.001":t=>/lsass/i.test(t)&&/processaccess|grantedaccess|mimikatz|sekurlsa|\b0x1010\b|\b0x1410\b|\b0x1438\b/i.test(t)?tr("tool.1.hit.T1003.001"):null,
 "T1053.005":t=>(/\b4698\b/.test(t)||/schtasks/i.test(t))&&/\/create|scheduled task was created/i.test(t)?tr("tool.1.hit.T1053.005"):null,
 "T1136.001":t=>/\b(?:EventID|EventCode|Event ID)[=:\s]*(?:4720|4732)\b/i.test(t)||(/account (?:was )?created|added to a security/i.test(t)&&/administrators|domain admins/i.test(t))?tr("tool.1.hit.T1136.001"):null,
 "T1021.002":t=>/psexec|psexesvc|admin\$/i.test(t)?tr("tool.1.hit.T1021.002"):null,
 "T1490":t=>(/vssadmin/i.test(t)&&/delete shadows/i.test(t))||(/wmic/i.test(t)&&/shadowcopy delete/i.test(t))||(/bcdedit/i.test(t)&&/recoveryenabled no/i.test(t))||(/wbadmin/i.test(t)&&/delete/i.test(t))?tr("tool.1.hit.T1490"):null,
 "T1547.001":t=>/currentversion\\run\b/i.test(t)||(/registry value set|run key/i.test(t)&&/appdata|\\temp\\|users\\public|programdata/i.test(t))?tr("tool.1.hit.T1547.001"):null,
 "T1071.004":t=>{const n=[...t.matchAll(/\b([a-z0-9_-]{28,})\./gi)].length+ +((t.match(/(\d+) similar [\w-]+ subdomains/i)||[])[1]||0);return n>=3?tr("tool.1.hit.T1071.004",{n}):null}};
export const tool1=m=>`<div class="ui-tool"><div class="ui-tool-in">${panel({body:`<div class="ui-form">${field(t("tool.1.sample"),"dsamp",`<select class="ui-input" id="dsamp"><option value="">${esc(t("tool.1.choose"))}</option>${m.items.map((i,ix)=>`<option value="${ix}">${esc(i.code)}: ${esc(i.title.slice(0,60))}</option>`).join("")}<option value="benign">${esc(t("tool.1.benign"))}</option></select>`)}
 ${field(t("tool.1.paste"),"dtext",`<textarea class="ui-input" id="dtext" lang="en" placeholder="${esc(t("tool.1.ph"))}"></textarea>`)}<div class="ui-actions">${button({label:t("tool.1.run",{n:m.items.length}),kind:"primary",attrs:{"data-act":"run-det"}})}</div></div>`})}</div><div id="tout" class="ui-tool-out">${panel({body:`<p>${esc(t("tool.1.empty"))}</p>`})}</div></div>`;
export function runDet(){const tx=$("#dtext").value;if(!tx.trim()){toast(t("tool.1.need"));return}const m=ctx.MOD[1];const res=m.items.map(i=>({i,hit:SIG[i.tech]?SIG[i.tech](tx):null}));const fired=res.filter(r=>r.hit);
 logAct("detection",t("tool.1.act",{fired:fired.length,total:m.items.length}));
 $("#tout").innerHTML=panel({title:t("tool.1.fired",{fired:fired.length,total:m.items.length}),body:`<div class="ui-rows">${res.sort((a,b)=>(b.hit?1:0)-(a.hit?1:0)).map(r=>resultRow({sev:r.i.sev,quiet:!r.hit,title:r.i.title,facts:[`<span class="ui-mono" lang="en">${esc(r.i.tech)}</span>`,`<span>${esc(r.hit||t("tool.1.noMatch"))}</span>`],right:r.hit?pill("alert",t("tool.1.firedPill")):pill("open",t("tool.quiet"))})).join("")}</div>`})}
