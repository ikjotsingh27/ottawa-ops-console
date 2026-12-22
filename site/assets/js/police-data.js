/* Reported crime for any offence and ward, from police.json and police-history.json. Pure. */
export const CAT_COUNT=13,CITY_ONLY=[11,12],FEW=20,NO_WARD="0";
const add=(a,b)=>{(b||[]).forEach((v,i)=>{a[i]=(a[i]||0)+v});return a};
const sum=a=>a.reduce((s,v)=>s+(v||0),0);
export const dayOfYear=iso=>Math.round((Date.UTC(...iso.split("-").map((v,i)=>i===1?v-1:+v))-Date.UTC(+iso.slice(0,4),0,1))/864e5)+1;

/* side: "now" or "was". cat and ward: null for all. */
export function count(p,side,cat=null,ward=null){
  const rows=ward==null?Object.values(p[side]):[p[side][ward]||[]];
  return rows.reduce((s,r)=>s+(cat==null?sum(r):r[cat]||0),0);
}
/* Share of change, or null when last year had too few reports to compare. */
export const changeOf=(now,was)=>was<FEW?null:(now-was)/was;
/* Reports per week. Only whole weeks: day 365 alone would look like a sudden drop. */
export function weekly(p,side,cat=null,ward=null){
  const n=side==="now"?Math.min(52,Math.floor(dayOfYear(p.asOf)/7)):52,out=new Array(52).fill(0);
  for(const [w,cats] of Object.entries(p.weeks[side]))if(ward==null||+w===ward)for(const [c,list] of Object.entries(cats))if(cat==null||+c===cat)add(out,list);
  return out.slice(0,n);
}
/* {cat, ward}: numbers or null. Homicide and attempted murder are counted for the whole city only. */
export function slice(p,history,{cat=null,ward=null}={}){
  const cityOnly=CITY_ONLY.includes(cat);if(cityOnly)ward=null;
  const now=count(p,"now",cat,ward),was=count(p,"was",cat,ward);
  const hours=Array.from({length:7},()=>new Array(24).fill(0));
  p.hours.forEach((days,c)=>{if(cat==null||c===cat)days.forEach((h,d)=>add(hours[d],h))});
  const years=(history?.years||[]).map((y,i)=>[y,Object.entries(history.byWard).reduce((s,[w,cats])=>ward==null||+w===ward?s+cats.reduce((a,l,c)=>cat==null||c===cat?a+(l[i]||0):a,0):s,0)]);
  return{now,was,change:changeOf(now,was),cityOnly,weeksNow:weekly(p,"now",cat,ward),weeksWas:weekly(p,"was",cat,ward),hours,years};
}
/* The offence with the most added or removed reports. dir: 1 for up, -1 for down. */
export function biggestMove(p,dir){
  const l=Array.from({length:CAT_COUNT},(_,c)=>({cat:c,now:count(p,"now",c),was:count(p,"was",c)})).filter(x=>x.was>=FEW&&(x.now-x.was)*dir>0);
  return l.sort((a,b)=>(b.now-b.was-(a.now-a.was))*dir)[0]||null;
}
