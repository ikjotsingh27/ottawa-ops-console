/* Charts as SVG text. Each takes an aria-label that states its point, and every chart sits in a chartFrame with a table of the same numbers. */
import {num, pct} from "./format.js";
import {locale, t} from "./i18n/index.js";
import {esc} from "./ui.js";

const phone=()=>typeof innerWidth!=="undefined"&&innerWidth<720;
const month=(m,o="short")=>new Intl.DateTimeFormat(locale,{month:o,timeZone:"UTC"}).format(new Date(Date.UTC(2026,m,15)));
export const weekStart=(year,i)=>new Intl.DateTimeFormat(locale,{month:"short",day:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(year,0,1+i*7)));
export const weekday=i=>new Intl.DateTimeFormat(locale,{weekday:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2026,0,5+i)));
const svg=(w,h,label,body)=>`<svg class="ch" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;
const step=mx=>[1,2,5,10,20,50,100,200,250,500,1000,2000,5000].find(s=>mx/s<=4.2)||1e4;

/* Two years of weekly counts. now and was: arrays, one value per week. */
export function line(now,was,{year,label,big=false,h=big?230:112}){
  const w=big?(phone()?340:760):300,L=big?(phone()?34:46):0,R=big?48:40,T=10,B=20,n=52,mx=Math.max(1,...now,...was)*1.06;
  const X=i=>L+i/(n-1)*(w-L-R),Y=v=>T+(1-v/mx)*(h-T-B),path=a=>a.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1)).join("");
  const s=step(mx),grid=big?Array.from({length:Math.floor(mx/s)+1},(_,i)=>i*s):[0],last=now.length-1;
  let y1=Y(now[last]??0),y2=Y(was[n-1]??was.at(-1)??0);if(Math.abs(y1-y2)<15){const up=y1<=y2,m=(y1+y2)/2;y1=m+(up?-8:8);y2=m+(up?8:-8)}
  const bw=(w-L-R)/(n-1);
  return svg(w,h,label,grid.map(v=>`<line class="ch-grid" x1="${L}" x2="${w-R}" y1="${Y(v)}" y2="${Y(v)}"/>${big?`<text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${num(v)}</text>`:""}`).join("")
    +[0,3,6,9].map(m=>`<text x="${X(m*13/3)}" y="${h-3}">${month(m)}</text>`).join("")
    +`<path class="ch-was" d="${path(was)}"/><path class="ch-now" d="${path(now)}"/>${last>=0?`<circle class="ch-dot" cx="${X(last)}" cy="${Y(now[last])}" r="4"/>`:""}<text class="ch-lab" x="${w-R+6}" y="${y1+4}">${year}</text><text x="${w-R+6}" y="${y2+4}">${year-1}</text>`
    +(big?was.map((v,i)=>`<rect class="ch-hit" x="${X(i)-bw/2}" y="${T}" width="${bw}" height="${h-T-B}" data-tip="${esc(t("chart.weekTip",{date:weekStart(year,i),year,prev:year-1,now:now[i]==null?t("chart.none"):num(now[i]),was:num(v)}))}"/>`).join(""):""));
}
/* rows: [[year, value]]. The last bar is the accent; it and the highest carry their value. */
export function yearBars(rows,{label,h=112}={}){
  const w=h>150?460:300,bw=Math.min(h>150?46:34,w/rows.length*.72),gap=(w-bw*rows.length)/Math.max(1,rows.length-1),mx=Math.max(1,...rows.map(r=>r[1])),base=h-20;
  return svg(w,h,label,`<line class="ch-axis" x1="0" x2="${w}" y1="${base}" y2="${base}"/>`+rows.map(([y,v],i)=>{
    const x=i*(bw+gap),bh=v?Math.max(2,v/mx*(h-46)):0,last=i===rows.length-1,r=Math.min(3,bh/2);
    return(bh?`<path class="${last?"ch-bar-now":"ch-bar"}" data-tip="${esc(y+": "+num(v))}" d="M${x} ${base}v${-(bh-r)}q0-${r} ${r}-${r}h${bw-2*r}q${r} 0 ${r} ${r}v${bh-r}z"/>`:"")+`<text x="${x+bw/2}" y="${h-4}" text-anchor="middle">${y}</text>${last||v===mx?`<text class="ch-lab" x="${Math.min(w-14,Math.max(14,x+bw/2))}" y="${base-bh-6}" text-anchor="middle">${num(v)}</text>`:""}`}).join(""));
}
/* cells: [7 weekdays, Monday first][24 hours]. */
export function hourGrid(cells,{label}){
  const mx=Math.max(1,...cells.flat()),cw=phone()?12.7:20.1,L=phone()?34:42,hh=phone()?24:28,level=v=>v?Math.min(5,1+Math.floor(v/mx*4.99)):0;
  return svg(L+cw*24,hh*7+24,label,cells.map((r,i)=>`<text x="0" y="${i*hh+hh*.68}">${esc(weekday(i))}</text>`+r.map((v,k)=>`<rect class="q${level(v)}" x="${L+k*cw}" y="${i*hh+2}" width="${cw-2}" height="${hh-3}" rx="2" data-tip="${esc(t("chart.hourTip",{day:weekday(i),hour:hourName(k),n:num(v)}))}"/>`).join("")).join("")
    +[0,6,12,18].map(k=>`<text x="${L+k*cw}" y="${hh*7+18}">${esc(hourName(k))}</text>`).join(""));
}
export const hourName=k=>new Intl.DateTimeFormat(locale,{hour:"numeric",timeZone:"UTC"}).format(new Date(Date.UTC(2026,0,1,k)));
/* A share against its goal. rows: [[year, percent]], newest last. The axis starts at 60%, and says so. */
export function target(rows,goal,{label}){
  const lo=60,hi=85,w=300,X=v=>Math.max(0,(v-lo)/(hi-lo)*w),p=v=>pct(v/100),h=34+rows.length*28+22;
  return svg(w,h,label,rows.map(([y,v],i)=>{const top=24+i*28,last=i===rows.length-1,x=X(v)+8;return`<rect class="${last?"ch-bar-now":"ch-bar"}" x="0" y="${top}" width="${X(v)}" height="14" rx="3"/><text class="${last?"ch-lab":""}" x="${x<X(goal)&&x+20>X(goal)-60?X(goal)+8:x}" y="${top+12}">${y}, ${p(v)}</text>`}).join("")
    +`<line class="ch-goal" x1="${X(goal)}" x2="${X(goal)}" y1="16" y2="${24+rows.length*28}"/><text x="${X(goal)}" y="11" text-anchor="middle">${esc(t("chart.target",{n:p(goal)}))}</text><text x="0" y="${h-4}">${esc(t("chart.from60"))}</text>`);
}
/* A table on the page to CSV text. */
export function csvOf(table){
  return[...table.rows].map(r=>[...r.cells].map(c=>{const v=c.textContent.trim().replace(/[\u00a0\u202f]/g," ").replace(/(\d)[, ](?=\d{3}\b)/g,"$1").replace(/\u2212/g,"-");return/[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v}).join(",")).join("\r\n");
}
