/* The ward map: roads now, reported crime, or the change from last year. Drawn from wards.json, no map library. */
import {num, pct} from "./format.js";
import {lang, t} from "./i18n/index.js";
import {changeOf, count} from "./police-data.js";
import {ctx} from "./state.js";
import {$, esc} from "./ui.js";

const VIEW={city:[-8,-8,1016,753],centre:[455,62,300,222]};
const PLACES={city:[["Carp",215,205],["Kanata",372,236],["Stittsville",392,356],["Barrhaven",545,356],["Orléans",768,72],["Richmond",470,480],["Osgoode",772,372],[null,540,122]],centre:[["Somerset",579,157],["Rideau-Vanier",620,131],["Kitchissippi",555,176],["Capital",607,178],["River",592,216],["Alta Vista",648,176],["Rockcliffe",640,111]]};
export const wardName=n=>{const w=ctx.WARDS?.[n];return w?(lang==="fr"?w.nameFr:w.name):""};
/* How a ward compares with last year. "few" means too few reports to say. */
export function band(now,was){const r=changeOf(now,was);return r==null?"few":r<=-.15?"down2":r<=-.05?"down1":r<.05?"same":r<.15?"up1":"up2"}
/* Up to four round cut points that split the wards into fifths. */
export function breaks(counts){
  const v=[...counts].sort((a,b)=>a-b),round=x=>{const p=x>=1000?100:x>=100?50:x>=20?5:1;return Math.round(x/p)*p};
  return[.2,.4,.6,.8].map(q=>round(v[Math.floor(q*(v.length-1))])).filter((x,i,a)=>x>0&&a.indexOf(x)===i);
}
const CUTS=cat=>breaks(Object.keys(ctx.WARDS).map(n=>count(ctx.POLICE,"now",cat,+n)));

/* o: {mode: "roads"|"count"|"change", cat, ward, zoom: "city"|"centre", events, label}. */
export function wardMap({mode,cat=null,ward=null,zoom="city",events=[],label}){
  const W=ctx.WARDS,p=ctx.POLICE,small=innerWidth<720,k=zoom==="centre"?.3:1,z=(zoom==="centre"?.34:1)*(small?1.7:1),cuts=mode==="count"?CUTS(cat):[];
  const ids=Object.keys(W),first=ward?String(ward):ids[0];
  const paths=ids.map(n=>{
    const now=p?count(p,"now",cat,+n):0,was=p?count(p,"was",cat,+n):0,r=changeOf(now,was);
    const cls=mode==="roads"?"q1":mode==="count"?"q"+(1+cuts.filter(b=>now>=b).length):"c-"+band(now,was);
    const say=!p?wardName(n):t(r==null?"map.wardFew":"map.ward",{name:wardName(n),n:num(now),change:r==null?"":pct(r,{signed:true})});
    return`<path id="w-${n}" class="w ${cls}${+n===ward?" is-on":""}" d="${W[n].d}" data-ward="${n}" role="button" tabindex="${n===first?0:-1}" aria-pressed="${+n===ward}" aria-label="${esc(say)}" data-tip="${esc(say)}"/>`;
  }).join("");
  const marks=mode==="roads"?[...events].filter(e=>e.x!=null).reverse().map(e=>`<g data-tip="${esc(e.headline)}">${e.kind==="incident"?`<path class="ev is-incident" d="M${e.x} ${e.y-13*z}L${e.x+13*z} ${e.y+10*z}H${e.x-13*z}Z"/>`:`<circle class="ev" cx="${e.x}" cy="${e.y}" r="${(e.priority==="HIGH"?8:5)*z}"/>`}</g>`).join(""):"";
  const names=PLACES[zoom].map(([n,x,y])=>`<text class="pl" x="${x}" y="${y}" font-size="${(small?27:15)*k}" stroke-width="${(small?6:4)*k}">${esc(n||t("map.downtown"))}</text>`).join("");
  return`<svg class="map${ward?" has-on":""}" viewBox="${VIEW[zoom].join(" ")}" role="group" aria-label="${esc(label||t("map.label"))}"><defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" class="hatch-a"/><rect width="2.5" height="9" class="hatch-b"/></pattern></defs>${paths}${marks}${names}</svg>`;
}
export function legend(mode,cat=null){
  const item=(cls,txt)=>`<span><i class="${cls}"></i>${esc(txt)}</span>`;let l;
  if(mode==="roads")l=[item("lg-tri",t("map.lg.incident")),item("lg-dot",t("map.lg.work"))];
  else if(mode==="count"){const c=CUTS(cat);l=[t("map.lg.under",{n:num(c[0]??1)}),...c.map((x,i)=>i<c.length-1?t("map.lg.range",{a:num(x),b:num(c[i+1]-1)}):t("map.lg.over",{n:num(x)}))].map((x,i)=>item("q"+(i+1),x))}
  else l=["down2","down1","same","up1","up2","few"].map(b=>item("c-"+b,t("map.lg."+b)));
  return`<div class="lg">${l.join("")}</div>`;
}
/* Slides the view box, then calls done to draw the labels at their new size. */
export function zoomMap(to,done){
  const el=$("#main .map"),from=to==="centre"?"city":"centre";
  if(!el||matchMedia("(prefers-reduced-motion:reduce)").matches){done();return}
  const a=VIEW[from],b=VIEW[to],t0=performance.now();
  (function step(now){const p=Math.min(1,Math.max(0,(now-t0)/320)),e=1-Math.pow(1-p,3);el.setAttribute("viewBox",a.map((v,i)=>v+(b[i]-v)*e).join(" "));p<1?requestAnimationFrame(step):done()})(t0);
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
