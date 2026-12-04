/* Lab tool 13: phishing classifier. */
import {t} from "../i18n/index.js";
import {logAct} from "../state.js";
import {$, applyVars, button, chip, esc, panel, toast} from "../ui.js";
import {field} from "../views/soc-parts.js";

/* 13 phishing classifier, fixed: org domains instead of any "lab" text, brand checks on whole domain labels, attachments read only from attachment fields */
const BRANDS=[["microsoft",["microsoft.com","outlook.com","live.com","office365.com"]],["paypal",["paypal.com"]],["apple",["apple.com","icloud.com"]],["google",["google.com","gmail.com"]],["amazon",["amazon.com","amazon.ca"]],["netflix",["netflix.com"]]];
const ORG=["lab.example"];
const URG=["urgent","immediately","expires today","within 24 hours","account suspended","verify now","act now","final notice","unauthorized","confirm your","password expires","gift card","wire transfer","confidential","do not share","mailbox quota"];
const domOf=a=>((a.match(/@([^\s>]+)/)||[])[1]||"").toLowerCase().replace(/[.)>]+$/,"");
const official=(d,list)=>list.some(x=>d===x||d.endsWith("."+x));
const labels=d=>d.split(/[.-]/).filter(Boolean);
const norm=s=>s.replace(/0/g,"o").replace(/1/g,"l").replace(/3/g,"e").replace(/5/g,"s");
function classify(x){const sg=[];let hard=null;const all=x.headers+"\n"+x.body,fd=domOf(x.from),disp=(x.from.split("<")[0]||"").toLowerCase();const add=(key,pts,vars)=>sg.push({key,pts,vars});
 const dm=/dmarc=fail/i.test(all),sp=/spf=fail/i.test(all),dk=/dkim=fail/i.test(all),dn=/dkim=none/i.test(all),pass=/dmarc=pass/i.test(all)&&/spf=pass/i.test(all)&&/dkim=pass/i.test(all);
 if(dm)add("dmarc",30);if(sp)add("spf",12);if(dk)add("dkim",8);else if(dn)add("dkimNone",6);
 const rp=domOf((all.match(/return-path:\s*<?([^\s>]+)/i)||[])[1]||"");if(rp&&fd&&rp!==fd)add("rp",10,{rp,fd});
 if(dm&&/(password|credential|payment|invoice|payroll)/i.test(x.subject))hard="hard.1";
 const fl=labels(fd);for(const[b,doms]of BRANDS){if(!fd||official(fd,doms))continue;if(fl.includes(b))add("lookalike",25,{fd,b});else if(fl.some(l=>norm(l)===b))add("homoglyph",25,{fd,b});else if(new RegExp(`\\b${b}\\b`).test(disp))add("display",15,{fd,b})}
 if(/(helpdesk|it support|support team)/i.test(disp)&&fd&&!ORG.some(o=>fd===o||fd.endsWith("."+o)))add("internal",12);
 const urls=[...all.matchAll(/https?:\/\/[^\s"'<>)\]]+/gi)].map(m=>m[0].replace(/[.,;]+$/,""));
 for(const u of urls.slice(0,5)){let h="";try{h=new URL(u).hostname.toLowerCase()}catch{}if(!h)continue;if(/^\d+\.\d+\.\d+\.\d+$/.test(h))add("ip",20,{u});if(h.startsWith("xn--"))add("puny",15,{h});if(/^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy)$/.test(h))add("short",10,{h});
  for(const[b,doms]of BRANDS)if(!official(h,doms)&&labels(h).some(l=>norm(l)===b))add("lookurl",20,{h,b});
  if(/(login|verify|secure|update|confirm)/i.test(u)&&fd&&!(h===fd||h.endsWith("."+fd)))add("credurl",8,{u})}
 const text=(x.subject+" "+x.body).toLowerCase(),uh=URG.filter(w=>text.includes(w));if(uh.length)add("urgency",Math.min(16,uh.length*4),{words:uh.join(", ")});
 const att=[...(all.matchAll(/filename="?([^"\s;]+)"?/gi))].map(m=>m[1]).concat([...x.body.matchAll(/\b(?:attachment|attached)s?\s*:\s*([^\s,]+)/gi)].map(m=>m[1]));
 if(att.some(a=>/\.docm$/i.test(a)))add("macro",18);
 if(att.some(a=>/\.(exe|scr|js|vbs)$/i.test(a)))add("exe",20);else if(att.some(a=>/\.(zip|html?|iso)$/i.test(a)))add("container",10);
 if(/(gift card|wire transfer|payment|payroll|invoice)/i.test(text)&&/\b(ceo|chief executive|director|president)\b/i.test(x.from+" "+x.body)&&!urls.length){add("bec",25);hard="hard.7"}
 let score=sg.reduce((s,v)=>s+v.pts,0);if(hard&&score<50)score=50;if(pass&&!hard&&score>45){add("cap",0);score=45}
 score=Math.min(100,score);return{score,sg,hard,band:score>=85?"quarantine":score>=50?"review":"deliver"}}
export const PHS=[
 {from:'"Microsoft 365 Support" <support@micros0ft-secure.example>',subject:"Action required: your password expires today",headers:"Return-Path: <bounce@bulk-mailer-77.example>\nAuthentication-Results: spf=fail; dkim=none; dmarc=fail",body:"Your password expires today. Verify now to keep access: http://micros0ft-secure.example/login — act now, this is urgent and final notice. Attachment: Invoice_Q3.docm"},
 {from:'"IT Helpdesk" <helpdesk@lab.example>',subject:"Planned maintenance Sunday 02:00",headers:"Return-Path: <helpdesk@lab.example>\nAuthentication-Results: spf=pass; dkim=pass; dmarc=pass",body:"The lab VPN will be down for planned maintenance on Sunday at 02:00 for about 30 minutes. No action is needed. Details are on the intranet status page."},
 {from:'"Dana Reyes, CEO" <dana.reyes.office@mail-desk.example>',subject:"Quick favour",headers:"Return-Path: <dana.reyes.office@mail-desk.example>\nAuthentication-Results: spf=pass; dkim=pass; dmarc=pass",body:"Are you at your desk? I need you to buy five gift cards for a client today. Keep this confidential and do not share it. I am in meetings, reply by email only."}];
const BAND={quarantine:"critical",review:"caution",deliver:"ok"};
export const tool13=()=>`<div class="ui-tool"><div class="ui-tool-in">${panel({body:`<div class="ui-form"><div class="ui-field"><span class="ui-label" id="phsl">${esc(t("tool.13.samples"))}</span><div class="ui-wrap" role="group" aria-labelledby="phsl">${PHS.map((p,ix)=>chip({label:t("tool.13.sample."+ix),attrs:{"data-phs":ix}})).join("")}</div></div>
 ${field(t("tool.13.from"),"pf",`<input class="ui-input ui-mono" id="pf" lang="en">`)}${field(t("tool.13.subject"),"ps",`<input class="ui-input" id="ps" lang="en">`)}${field(t("tool.13.headers"),"ph",`<textarea class="ui-input" id="ph" lang="en"></textarea>`)}${field(t("tool.13.body"),"pb",`<textarea class="ui-input" id="pb" lang="en"></textarea>`)}
 <div class="ui-actions">${button({label:t("tool.13.run"),kind:"primary",attrs:{"data-act":"run-phish"}})}</div></div>`})}</div><div id="tout" class="ui-tool-out">${panel({body:`<p>${esc(t("tool.13.empty"))}</p>`})}</div></div>`;
export function runPhish(){const x={from:$("#pf").value,subject:$("#ps").value,headers:$("#ph").value,body:$("#pb").value};if(!x.from.trim()&&!x.body.trim()){toast(t("tool.13.need"));return}const r=classify(x),band=t("tool.13.band."+r.band),tone=BAND[r.band];
 logAct("classify",t("tool.13.act",{band,score:r.score}));
 $("#tout").innerHTML=panel({title:t("tool.13.result",{score:r.score}),actions:`<span class="ui-pill is-${tone==="ok"?"ok":tone==="caution"?"caution":"warn"}">${esc(band)}</span>`,body:`<span class="ui-meter-track ui-progress-track" role="progressbar" aria-label="${esc(t("tool.13.scoreLabel"))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.score}"><span class="ui-meter-fill is-${tone==="critical"?"warn":tone}" data-w="${r.score}"></span></span>${r.hard?`<p class="ui-caption">${esc(t("tool.13."+r.hard))}</p>`:""}
 ${r.sg.length?`<div class="ui-rows">${r.sg.map(g=>`<div class="ui-row is-static"><span></span><span><span class="ui-row-title">${esc(t("tool.13.sig."+g.key))}</span><span class="ui-row-facts"><span>${esc(t("tool.13.sigd."+g.key,g.vars))}</span></span></span><span class="ui-mono">+${g.pts}</span></div>`).join("")}</div>`:`<p>${esc(t("tool.13.none"))}</p>`}`});applyVars($("#tout"))}
