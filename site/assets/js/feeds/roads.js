/* Reads the City of Ottawa traffic events. Pure, so the scheduled job and the browser share it. */
import {project} from "../geo.js";
export const roadsUrl=lang=>`https://traffic.ottawa.ca/map/service/events?accept-language=${lang}`;

const text=s=>String(s??"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&nbsp;/g," ").replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]+>/g,"").replace(/[ \t]+/g," ").replace(/\n\s*\n+/g,"\n").trim();
const g=(o,k)=>o[k]??o[k[0].toLowerCase()+k.slice(1)]??o[k.toLowerCase()];
/* "[-75.69, 45.42]" or an array to map units, or null. */
function place(o){
  let c=o.geodata?.coordinates??o.geodata;
  if(typeof c==="string")try{c=JSON.parse(c)}catch{c=null}
  while(Array.isArray(c)&&Array.isArray(c[0]))c=c[0];
  if(!Array.isArray(c)||!c.every(n=>Number.isFinite(+n))||c.length<2)return[null,null];
  const [x,y]=project(+c[0],+c[1]).map(Math.round);
  return x>=0&&x<=1000&&y>=0&&y<=740?[x,y]:[null,null];
}
/* False when every window of the schedule is over, or none has begun. Events with no schedule count as current. */
function current(o,now){
  const s=(Array.isArray(o.schedule)?o.schedule:[]).filter(w=>w&&(w.startDateTime||w.endDateTime));
  if(!s.length)return true;
  const t=+now,start=Math.min(...s.map(w=>Date.parse(w.startDateTime)||0)),end=Math.max(...s.map(w=>Date.parse(w.endDateTime)||Infinity));
  return start<=t&&t<=end;
}
const RANK={HIGH:0,MEDIUM:1,LOW:2,UNKNOWN:3};
export function parseRoads(json,now=new Date()){
  const arr=Array.isArray(json)?json:json?.events||json?.features?.map(f=>f.properties);
  if(!Array.isArray(arr))throw new Error("Traffic feed shape not recognised");
  const events=arr.filter(o=>{const st=String(g(o,"status")||"");return(!st||/^act/i.test(st))&&current(o,now)}).map(o=>{
    const type=String(g(o,"EventType")||""),[x,y]=place(o);
    return{kind:/incident/i.test(type)?"incident":/construct/i.test(type)?"construction":"special",headline:text(g(o,"headline")),message:text(g(o,"message")).slice(0,260),
      main:g(o,"mainStreet")||"",cross1:g(o,"crossStreet1")||"",area:g(o,"area")||"",closure:g(o,"closureType")||"",priority:String(g(o,"priority")||"UNKNOWN").toUpperCase(),updated:g(o,"Updated")||"",x,y};
  }).sort((a,b)=>(a.kind!=="incident")-(b.kind!=="incident")||(RANK[a.priority]??3)-(RANK[b.priority]??3)||String(b.updated).localeCompare(String(a.updated)));
  const n=f=>events.filter(f).length;
  return{counts:{incidents:n(e=>e.kind==="incident"),construction:n(e=>e.kind==="construction"),special:n(e=>e.kind==="special"),highPriority:n(e=>e.priority==="HIGH")},events:events.slice(0,60)};
}
