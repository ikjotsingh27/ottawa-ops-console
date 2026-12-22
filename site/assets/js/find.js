/* One index over pages, numbers, wards, offences, live items and lab findings, and the matching. No page access, so it can be tested. */
import {dec, num, pct, temp, wait} from "./format.js";
import {t} from "./i18n/index.js";
import {CAT_COUNT, count} from "./police-data.js";
import {SECTIONS} from "./routes.js";

export const fold=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/’/g,"'");
const kw=k=>{const v=t("search.kw."+k);return v.startsWith("search.kw.")?"":v};
/* Entry: {kind, title, sub, keys (other words people use), text (searched as plain text), to: {view, tab, query, item, ind, panel, open}}. */
export function buildIndex({city,police,live={},lab,wards,places=[],lang="en",names=[]}){
  const out=[],add=(kind,title,sub,to,keys="",text="")=>{if(title)out.push({kind,title,sub:sub||"",to,keys,text})};
  for(const v of ["home",...SECTIONS.ps,...SECTIONS.soc,"about"])add("page",t("nav."+v),t("search.kindPage"),{view:v},kw(v));
  for(let n=1;n<=13;n++)add("page",lab?.find(m=>m.num===n)?.title||t(`mod.${n}.short`),t("drawer.module",{n}),{view:"soc-m"+n});
  if(city){
    const y=city.Y2025,number=(key,v,view,k,tab)=>add("number",t(key),v,{view,tab},kw(k||view));
    number("fire.fig.incidents",num(y.fire.incidents),"ps-fire");number("fire.fig.calls",num(y.fire.calls),"ps-fire");number("fire.fig.false",num(y.fire.falseAlarms),"ps-fire");
    number("para.fig.lz",t("para.minutes",{n:num(y.para.levelZero)}),"ps-para");number("search.ctas1",pct(y.para.ctas1/100),"ps-para");number("para.off.panel",t("search.hours",{n:num(y.offload.rows.at(-1).hours),year:y.offload.rows.at(-1).year}),"ps-para");
    number("police.e911.calls",num(y.e911.calls),"ps-police","e911","totals");number("police.csi.panel",dec(y.statcan.ottawaCsi),"ps-police","csi","totals");
    number("bylaw.fig.requests",num(y.bylaw.requests)+"+","ps-bylaw");number("bylaw.fig.parking",num(y.bylaw.parkingRequests),"ps-bylaw");number("bylaw.fig.tickets",num(y.bylaw.tickets),"ps-bylaw");
    for(const i of city.INDICATORS)add("number",i.name,t("search.kindIndicator",{n:num(i.cy)}),{view:"ps-police",tab:"explore",ind:i.id},i.note);
  }
  if(police){
    for(let c=0;c<CAT_COUNT;c++)add("offence",t("cat."+c),t("search.reports",{n:num(count(police,"now",c)),year:police.year}),{view:"ps-police",query:{cat:String(c)}},kw("cat."+c));
    for(const [n,w] of Object.entries(wards||{}))add("ward",lang==="fr"?w.nameFr:w.name,t("search.reports",{n:num(count(police,"now",null,+n)),year:police.year}),{view:"ps-police",query:{ward:n}},`${t("crime.ward")} ${n}`);
  }
  const wn=n=>lang==="fr"?wards[n]?.nameFr:wards[n]?.name;
  if(police&&wards)for(const p of places)if(p.w)add("place",lang==="fr"&&p.fr||p.n,t(p.w.length>1?"search.inWards":"search.inWard",{list:p.w.map(wn).join(", ")}),{view:"ps-police",query:{at:fold(p.n).replace(/[^a-z]+/g,"-"),...(p.w.length===1?{ward:String(p.w[0])}:{})}},[p.n,p.fr,p.k].filter(Boolean).join(" "));
  const w=live.weather,r=live.traffic,k=live.kev,c=live.cyber;
  if(w?.temp!=null)add("live",t("cond.weather.title"),`${temp(w.temp)}, ${w.condition}`,{panel:"weather"},kw("weather"));
  for(const x of names)add("live",x.name,wait(x.travellers),{panel:"border"},kw("border"));
  for(const e of r?.events||[])add("live",e.headline||e.main,t("cond.roads.kind."+e.kind),{panel:"roads"},[e.main,e.cross1,e.area].join(" "));
  for(const x of c?.items||[])add("live",x.title,t("search.kindAdvisory"),{view:"soc-feed"});
  for(const x of k?.latest||[])add("live",`${x.vendor} ${x.product}`,x.cve,{view:"soc-feed"},`${x.cve} ${x.name}`);
  for(const m of lab||[])for(const i of m.items)add("finding",i.title,`${i.code}, ${t("sev."+i.sev)}`,{open:i.k},`${i.code} ${i.tech} ${i.tactic}`,i.src+" "+i.logic+" "+i.ev);
  return out;
}
const words=s=>fold(s).split(/[^a-z0-9.$-]+/).filter(Boolean);
/* 0 exact title, 1 title starts with it, 2 words in the title, 3 other names, 4 anywhere in a finding's text, null no match. */
function score(e,q,qs){
  const T=fold(e.title);
  if(T===q)return 0;if(T.startsWith(q))return 1;
  const tw=words(T),all=[...tw,...words(e.keys),...words(e.sub)],hit=list=>qs.every(x=>list.some(w=>w.startsWith(x)||w.split("-").some(p=>p.startsWith(x))));
  if(hit(tw))return 2;if(hit(all))return 3;
  return q.length>2&&e.text&&fold(e.text).includes(q)?4:null;
}
const KIND={page:0,place:1,ward:2,number:3,offence:4,live:5,finding:6};
export function find(query,index,limit=12){
  const q=fold(query).trim(),qs=words(q);if(!qs.length)return[];
  return index.map((e,i)=>[score(e,q,qs),KIND[e.kind],i,e]).filter(x=>x[0]!=null).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]).slice(0,limit).map(x=>x[3]);
}
