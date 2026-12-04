/* Lab tool 3: YARA scan. */
import {t as tr, tn} from "../i18n/index.js";
import {ctx, logAct} from "../state.js";
import {$, button, esc, panel, pill} from "../ui.js";
import {field, resultRow} from "../views/soc-parts.js";

/* 3 YARA: regex strings with escaped slashes, single $id references, entropy */
function yaraStrings(logic){const a=logic.indexOf("strings:"),b=logic.indexOf("condition:");if(a<0||b<=a)return[];const out=[];
 for(const line of logic.slice(a,b).split("\n")){const m=line.match(/(\$\w+)\s*=\s*(.+)$/);if(!m)continue;const raw=m[2].trim();
  if(raw[0]==='"'){let j=1,v="";while(j<raw.length&&raw[j]!=='"'){if(raw[j]==="\\"&&j+1<raw.length){v+=raw[j+1]==="n"?"\n":raw[j+1];j+=2}else v+=raw[j++]}out.push({id:m[1],v,re:false})}
  else if(raw[0]==="/"){let j=1;while(j<raw.length&&raw[j]!=="/"){if(raw[j]==="\\")j++;j++}out.push({id:m[1],v:raw.slice(1,j),re:true})}}
 return out}
function yaraEval(logic,matched,all,bytes){const ci=logic.indexOf("condition:");if(ci<0)return null;const L=[];for(const line of logic.slice(ci+10).split("\n")){const t=line.trim();if(t==="}"||t.startsWith("//")||t.startsWith("/*"))break;L.push(t)}
 let e=L.join(" ");const grp=id=>(id.match(/^\$([a-zA-Z]+)/)||[])[1]||"";const cg=p=>matched.filter(s=>grp(s.id)===p.replace(/_+$/,"")).length;const has=new Set(matched.map(s=>s.id));
 e=e.replace(/(\d+)\s+of\s+\(\$(\w+?)\*\)/gi,(_,n,g)=>cg(g)>=+n?"true":"false").replace(/any\s+of\s+\(\$(\w+?)\*\)/gi,(_,g)=>cg(g)>=1?"true":"false").replace(/(\d+)\s+of\s+them/gi,(_,n)=>matched.length>=+n?"true":"false").replace(/any\s+of\s+them/gi,matched.length?"true":"false").replace(/all\s+of\s+them/gi,all.length&&matched.length===all.length?"true":"false")
  .replace(/filesize\s*<\s*(\d+)\s*KB/gi,(_,n)=>bytes<n*1024?"true":"false").replace(/filesize\s*<\s*(\d+)\s*MB/gi,(_,n)=>bytes<n*1048576?"true":"false").replace(/filesize\s*<\s*(\d+)/gi,(_,n)=>bytes<+n?"true":"false").replace(/\$\w+\b(?!\*)/g,id=>has.has(id)?"true":"false");
 if(!/^(true|false|\(|\)|\s|and|or|not)+$/.test(e))return null;const tk=e.match(/true|false|and|or|not|\(|\)/g)||[];let p=0;
 const prim=()=>{const t=tk[p++];if(t==="true")return true;if(t==="false")return false;if(t==="not")return!prim();if(t==="("){const v=or();if(tk[p]===")")p++;return v}return false};
 const and=()=>{let v=prim();while(tk[p]==="and"){p++;const r=prim();v=v&&r}return v};const or=()=>{let v=and();while(tk[p]==="or"){p++;const r=and();v=v||r}return v};return or()}
const entropy=t=>{if(!t)return 0;const f=new Map();for(const c of t)f.set(c,(f.get(c)||0)+1);let h=0;const n=[...t].length;for(const v of f.values()){const q=v/n;h-=q*Math.log2(q)}return Math.round(h*100)/100};
export const tool3=m=>`<div class="ui-tool"><div class="ui-tool-in">${panel({body:`<div class="ui-form">${field(tr("tool.3.sample"),"ysamp",`<select class="ui-input" id="ysamp"><option value="">${esc(tr("tool.3.choose"))}</option>${m.items.map((i,ix)=>`<option value="${ix}">${esc(tr("tool.3.evidence",{code:i.code}))}</option>`).join("")}<option value="note">${esc(tr("tool.3.note"))}</option><option value="benign">${esc(tr("tool.3.benign"))}</option></select>`)}
 ${field(tr("tool.3.filename"),"yfn",`<input class="ui-input ui-mono" id="yfn" lang="en" placeholder="README_RESTORE.txt">`)}${field(tr("tool.3.content"),"ytx",`<textarea class="ui-input" id="ytx" lang="en" placeholder="${esc(tr("tool.3.contentPh"))}"></textarea>`)}<div class="ui-actions">${button({label:tr("tool.3.run"),kind:"primary",attrs:{"data-act":"run-yara"}})}</div></div>`})}</div><div id="tout" class="ui-tool-out">${panel({body:`<p>${esc(tr("tool.3.empty"))}</p>`})}</div></div>`;
export function runYara(){const fn=$("#yfn").value.trim()||"untitled.txt",tx=$("#ytx").value;const bytes=new TextEncoder().encode(tx).length;const res=[];
 for(const i of ctx.MOD[3].items){const ss=yaraStrings(i.logic);if(!ss.length)continue;const mt=ss.filter(s=>{const hs=[tx,fn];if(s.re){try{const r=new RegExp(s.v,"i");return hs.some(h=>r.test(h))}catch{return false}}return hs.some(h=>h.toLowerCase().includes(s.v.toLowerCase()))});res.push({i,mt,n:ss.length,ok:yaraEval(i.logic,mt,ss,bytes)})}
 const ext=fn.toLowerCase().match(/\.(lockbit|blackcat|alphv|royal|locked|encrypted)$/);const fired=res.filter(r=>r.ok===true);const H=entropy(tx);
 logAct("yara",tr("tool.3.act",{fn,n:fired.length}));
 $("#tout").innerHTML=panel({title:tn("tool.3.matched",fired.length),body:`<p class="ui-tool-note">${esc(tr("tool.3.entropy",{h:H}))}${H>5.5?" "+esc(tr("tool.3.entropyHigh")):""}${ext?" "+esc(tr("tool.3.ext",{ext:ext[0]})):""}</p><div class="ui-rows">${res.sort((a,b)=>(b.ok===true)-(a.ok===true)||b.mt.length-a.mt.length).map(r=>resultRow({sev:r.i.sev,quiet:!r.ok,open:r.i.k,title:r.i.title,facts:[`<span class="ui-mono">${esc(r.i.code)}</span>`,`<span>${esc(tr("tool.3.strings",{m:r.mt.length,n:r.n}))}</span>`,...(r.mt.length?[`<span class="ui-mono" lang="en">${esc(r.mt.map(s=>s.id).join(", "))}</span>`]:[])],right:r.ok===true?pill("alert",tr("tool.3.match")):r.ok===null?pill("watch",tr("tool.3.na")):pill("open",tr("tool.3.no"))})).join("")}</div>`})}
