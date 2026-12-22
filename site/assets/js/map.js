/* The ward map: roads now, reported crime, or the change from last year. Drawn from wards.json and basemap.json, no map library. */
import {num, pct} from "./format.js";
import {lang, t} from "./i18n/index.js";
import {boxOf, current} from "./map-view.js";
import {changeOf, count} from "./police-data.js";
import {S, ctx} from "./state.js";
import {esc, icon} from "./ui.js";

export const wardName=n=>{const w=ctx.WARDS?.[n];return w?(lang==="fr"?w.nameFr:w.name):""};
/* How a ward compares with last year. "few" means too few reports to say. */
export function band(now,was){const r=changeOf(now,was);return r==null?"few":r<=-.15?"down2":r<=-.05?"down1":r<.05?"same":r<.15?"up1":"up2"}
/* Up to four round cut points that split the wards into fifths. */
export function breaks(counts){
  const v=[...counts].sort((a,b)=>a-b),round=x=>{const p=x>=1000?100:x>=100?50:x>=20?5:1;return Math.round(x/p)*p};
  return[.2,.4,.6,.8].map(q=>round(v[Math.floor(q*(v.length-1))])).filter((x,i,a)=>x>0&&a.indexOf(x)===i);
}
const CUTS=cat=>breaks(Object.keys(ctx.WARDS).map(n=>count(ctx.POLICE,"now",cat,+n)));

/* o: {mode: "roads"|"count"|"change", cat, ward, wards (outlined, for a place that covers several), zoom, events, label}.
   Shapes are in tenths of a map unit. map-view.js sets the view, the dots and the names after the page is drawn. */
export function wardMap({mode,cat=null,ward=null,wards=[],zoom="city",events=[],label}){
  const W=ctx.WARDS,B=ctx.BASE,p=ctx.POLICE,cuts=mode==="count"?CUTS(cat):[],ids=Object.keys(W),first=ward?String(ward):ids[0],on=ward?[ward]:wards;
  const paths=ids.map(n=>{
    const now=p?count(p,"now",cat,+n):0,was=p?count(p,"was",cat,+n):0,r=changeOf(now,was);
    const cls=mode==="roads"?"is-land":mode==="count"?"q"+(1+cuts.filter(b=>now>=b).length):"c-"+band(now,was);
    const say=!p?wardName(n):t(r==null?"map.wardFew":"map.ward",{name:wardName(n),n:num(now),change:r==null?"":pct(r,{signed:true})});
    return`<path id="w-${n}" class="w ${cls}${on.includes(+n)?" is-on":""}" d="${W[n].d}" data-ward="${n}" role="button" tabindex="${n===first?0:-1}" aria-pressed="${+n===ward}" aria-label="${esc(say)}" data-tip="${esc(say)}"/>`;
  }).join("");
  const road=(cls,d)=>`<path class="${cls}" d="${d||""}"/>`;
  const ground=B?road("m-water",B.water)+road("r r-local")+road("r r-street",ctx.STREETS?.d)+road("r r-road",B.road)+road("r r-main",B.main)+road("r r-case",B.hwy)+road("r r-hwy",B.hwy):"";
  const lines=on.length?`<g class="m-on" transform="scale(.1)">${on.map(n=>`<path d="${W[n].d}"/>`).join("")}</g>`:"";
  const marks=mode==="roads"?events.map((e,i)=>e.x==null?"":`<g class="ev is-${e.kind==="incident"?"incident":"work"}${e.priority==="HIGH"?" is-high":""}${S.sel.ev===e.headline?" is-on":""}" data-ev="${i}" data-x="${e.x}" data-y="${e.y}" data-tip="${esc(e.headline)}"><circle class="ev-hit" r="15"/>${e.kind==="incident"?'<path d="M0-11L11 8H-11Z"/>':`<circle r="${e.priority==="HIGH"?7.5:5}"/>`}</g>`).reverse().join(""):"";
  return`<div class="mb"><svg class="map is-${mode}${on.length?" has-on":""}" viewBox="${boxOf(current(zoom))}" role="group" aria-label="${esc(label||t("map.label"))}"><defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="scale(20) rotate(45)"><rect width="8" height="8" class="hatch-a"/><rect width="2" height="8" class="hatch-b"/></pattern></defs><g transform="scale(.1)">${paths}<g class="m-top">${ground}</g></g>${lines}<g class="lb" aria-hidden="true"></g><g aria-hidden="true">${marks}</g></svg><div class="mz"><button type="button" data-mz="in" aria-label="${esc(t("map.in"))}">${icon("plus")}</button><button type="button" data-mz="out" aria-label="${esc(t("map.out"))}">${icon("minus")}</button></div></div>`;
}
/* The strip under the map that names what was tapped. */
export const card=(title,text,action="")=>`<div class="mc" role="status"><div><b>${esc(title)}</b>${text?`<span>${text}</span>`:""}${action}</div><button type="button" class="mc-x" data-mz="close" aria-label="${esc(t("map.close"))}">${icon("close")}</button></div>`;
/* Where a place such as Nepean is: the wards that cover it, as buttons. */
export const placeOf=id=>ctx.BASE?.places.find(p=>p.w&&slug(p.n)===id)||null;
export const slug=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z]+/g,"-");
export const placeName=p=>lang==="fr"&&p.fr||p.n;
export function legend(mode,cat=null){
  const item=(cls,txt)=>`<span><i class="${cls}"></i>${esc(txt)}</span>`;let l;
  if(mode==="roads")l=[item("lg-tri",t("map.lg.incident")),item("lg-dot",t("map.lg.work"))];
  else if(mode==="count"){const c=CUTS(cat);l=[t("map.lg.under",{n:num(c[0]??1)}),...c.map((x,i)=>i<c.length-1?t("map.lg.range",{a:num(x),b:num(c[i+1]-1)}):t("map.lg.over",{n:num(x)}))].map((x,i)=>item("q"+(i+1),x))}
  else l=["down2","down1","same","up1","up2","few"].map(b=>item("c-"+b,t("map.lg."+b)));
  return`<div class="lg">${l.join("")}</div>`;
}
/* The map is one tab stop. Arrow keys move between wards; Enter and Space choose one. */
export function moveWard(e){
  const el=e.target.closest?.(".map .w");if(!el)return false;
  if(e.key==="Enter"||e.key===" "){e.preventDefault();el.dispatchEvent(new MouseEvent("click",{bubbles:true}));return true}
  const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return false;
  const all=[...el.parentNode.querySelectorAll(".w")],n=all[(all.indexOf(el)+d+all.length)%all.length];
  e.preventDefault();el.setAttribute("tabindex","-1");n.setAttribute("tabindex","0");n.focus();return true;
}
/* Buttons above the map. list: [[value, label]], attr(value) gives the data attribute. */
export const seg=(label,list,cur,attr)=>`<div class="ui-seg" role="group" aria-label="${esc(label)}">${list.map(([v,l])=>`<button type="button" ${attr(v)} aria-pressed="${v===cur}">${esc(l)}</button>`).join("")}</div>`;
export const zoomSeg=zoom=>seg(t("map.zoom"),[["city",t("map.city")],["centre",t("map.centre")]],zoom,v=>`data-zoom="${v}"`);
