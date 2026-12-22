/* Moving around the map: which part shows, pinch, drag and buttons, and the labels, which are placed again for every view so they never overlap. */
import {lang} from "./i18n/index.js";
import {ctx, S} from "./state.js";
import {$, esc} from "./ui.js";

/* Everything is in map units: the city is 1000 wide and 737 high, one unit is about 87 m. */
const FRAME=[-490,-345,1465,1108],MIN=34,MAX=1300;
const PRESET={city:[500,364,1016],centre:[603,166,175]};
const views={};
export const small=()=>innerWidth<720;
/* Height over width of the map on screen. The same numbers are in views.css. */
const ratio=()=>small()?1.06:.78;
const clamp=(v,a,b)=>a>b?(a+b)/2:Math.min(b,Math.max(a,v));
function fit([x,y,w]){
  const W=clamp(w,MIN,MAX),h=W*ratio();
  return[clamp(x,FRAME[0]+W/2,FRAME[2]-W/2),clamp(y,FRAME[1]+h/2,FRAME[3]-h/2),W];
}
export const current=(zoom="city")=>views[S.view]??=fit(PRESET[zoom]);
export const boxOf=([x,y,w])=>{const h=w*ratio();return[x-w/2,y-h/2,w,h].map(v=>+v.toFixed(2)).join(" ")};
/* 0 whole city to 4 streets. px is screen pixels per map unit. */
export const level=px=>px<.95?0:px<1.7?1:px<3.4?2:px<7?3:4;
const el=()=>$("#main .map");
const scale=svg=>(svg.clientWidth||600)/current()[2];

/* ---- labels ---- */
const SIZE={1:13,2:12.5,3:12,out:12,road:11,sign:10.5,water:12};
const WATER=[{n:["Ottawa River","Rivière des Outaouais"],at:[[372,140,53],[150,8,20],[800,20,-24],[552,160,-35],[648,90,-10]]},{n:["Rideau River","Rivière Rideau"],at:[[621.5,149,65],[616,179,-63],[590.5,262,-88],[654,458,68],[650,583,-68]]},{n:["Rideau Canal","Canal Rideau"],at:[[608,172,85]]}];
const text=(cls,x,y,k,txt,a=0)=>`<text class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${a?` rotate(${a})`:""} scale(${k})" dy=".35em">${esc(txt)}</text>`;
/* The labels that fit in a view. view: [x, y, w]; px: pixels per unit; dots: screen boxes to keep clear. */
export function labels(base,view,px,dots=[],fr=false){
  const [cx,cy,w]=view,h=w*ratio(),x0=cx-w/2,y0=cy-h/2,W=w*px,H=h*px,taken=[...dots,[W-62,H-108,W,H]],out=[],k=+(1/px).toFixed(4),lv=level(px);
  const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
  /* A tilted name is checked as a row of small boxes along its line. */
  const boxes=(X,Y,tw,th,a)=>{if(!a)return[[X-tw/2,Y-th/2,X+tw/2,Y+th/2]];const n=Math.max(1,Math.ceil(tw/th)),r=a*Math.PI/180;return Array.from({length:n},(_,i)=>{const d=((i+.5)/n-.5)*tw,p=X+d*Math.cos(r),q=Y+d*Math.sin(r);return[p-th/2,q-th/2,p+th/2,q+th/2]})};
  const put=(x,y,tw,th,a=0,inside=true)=>{
    const b=boxes((x-x0)*px,(y-y0)*px,tw,th,a);
    if(b.some(q=>inside?q[0]<3||q[1]<3||q[2]>W-3||q[3]>H-3:q[2]<0||q[0]>W||q[3]<0||q[1]>H)||b.some(q=>taken.some(o=>hit(q,o))))return false;
    taken.push(...b.map(q=>[q[0]-3,q[1]-2,q[2]+3,q[3]+2]));return true;
  };
  const place=(p,full,cls)=>{const n=fr&&p.fr||p.n,size=lv||W>600?full:full-1.5,tw=n.length*size*.54+4;const side=tw/2+6;for(const [a,b] of[[0,0],[0,-13],[0,13],...(p.w?[[side,0],[-side,0],[0,-24],[0,24]]:[])])if(put(p.x+a/px,p.y+b/px,tw,size+2)){out.push(text(cls,p.x+a/px,p.y+b/px,k,n));return}};
  /* Gatineau is the one place outside the city that every view should name. */
  const gat=base.places.find(p=>p.n==="Gatineau");
  const tier=(t,inside)=>{for(const p of base.places)if(p.t===t&&!!p.w===inside&&p!==gat)place(p,inside?SIZE[t]:SIZE.out,inside?`pl t${t}`:"pl is-out")};
  tier(1,true);if(gat)place(gat,SIZE.out,"pl is-out");
  const near={};
  for(const [n,spots] of Object.entries(base.signs)){
    if(lv===0&&!/^(4\d\d|174|5|50|7|148)$/.test(n))continue;
    for(const [x,y] of spots){
      if((near[n]||[]).some(q=>Math.hypot((q[0]-x)*px,(q[1]-y)*px)<170))continue;
      const tw=n.length*6.4+9;if(!put(x,y,tw,16))continue;
      (near[n]??=[]).push([x,y]);out.push(`<g class="sg" transform="translate(${x} ${y}) scale(${k})"><rect x="${-tw/2}" y="-8" width="${tw}" height="16" rx="4"/><text dy=".35em">${n}</text></g>`);
    }
  }
  /* The Ottawa River is named on every view, the narrow ones once there is room. */
  for(const r of WATER){
    const main=r===WATER[0],n=r.n[fr?1:0],tw=n.length*(lv?12:11)*.5;if(!main&&lv<2)continue;
    r.at.some(([x,y,a],i)=>(!main||(i<3)===(lv<2))&&put(x,y,tw,14,a)&&out.push(text("wt",x,y,k,n,a)));
  }
  tier(1,false);
  if(lv>0){tier(2,true);tier(2,false)}
  /* A street is named where a straight stretch is long enough to hold the name. */
  const streets=(names,least)=>{
    if(lv<least)return;
    for(const [n,spots] of Object.entries(names)){let seen=[];const tw=n.length*SIZE.road*.55+6;
      for(const [x,y,a,len] of spots)if(len*px>tw*.8&&!seen.some(q=>Math.hypot((q[0]-x)*px,(q[1]-y)*px)<240)&&put(x,y,tw,13,a)){seen.push([x,y]);out.push(text("rn",x,y,k,n,a))}
    }
  };
  streets(base.names,2);if(lv>2)tier(3,true);if(ctx.STREETS)streets(ctx.STREETS.names,3);
  return out.join("");
}

/* ---- drawing a view ---- */
let streetsAsked=false,ask=()=>{};
/* app.js gives the function that loads the small streets the first time someone moves in. */
export const onStreets=fn=>{ask=fn};
export function paint(){
  const svg=el();if(!svg)return;
  listen(svg);
  const v=views[S.view]=fit(current()),px=scale(svg),k=+(1/px).toFixed(4),lv=level(px),[x,y,w]=v,h=w*ratio();
  svg.setAttribute("viewBox",boxOf(v));svg.dataset.z=lv;
  svg.querySelector("#hatch")?.setAttribute("patternTransform",`scale(${(10*k).toFixed(3)}) rotate(45)`);
  const dots=[];
  for(const g of svg.querySelectorAll(".ev")){const ex=+g.dataset.x,ey=+g.dataset.y;g.setAttribute("transform",`translate(${ex} ${ey}) scale(${k})`);const X=(ex-x+w/2)*px,Y=(ey-y+h/2)*px;const r=lv?7:5;dots.push([X-r,Y-r,X+r,Y+r])}
  const lb=svg.querySelector(".lb");if(lb&&ctx.BASE)lb.innerHTML=labels(ctx.BASE,v,px,dots,lang==="fr");
  if(lv>1&&!ctx.STREETS&&!streetsAsked){streetsAsked=true;ask()}
  const st=svg.querySelector(".r-local");
  if(st){
    const c=lv>2&&ctx.STREETS?.cells;let d="";
    if(c)for(let i=Math.floor((x-w/2)/50)-1;i<=(x+w/2)/50+1;i++)for(let j=Math.floor((y-h/2)/50)-1;j<=(y+h/2)/50+1;j++)d+=c[i+","+j]||"";
    if(st.getAttribute("d")!==d)st.setAttribute("d",d);
  }
  const at=n=>PRESET[n].every((q,i)=>Math.abs(q-v[i])<PRESET[n][2]*.06);
  document.querySelectorAll("#main [data-zoom]").forEach(b=>b.setAttribute("aria-pressed",String(at(b.dataset.zoom))));
  const out=$('#main [data-mz="out"]'),inn=$('#main [data-mz="in"]');
  out?.setAttribute("aria-disabled",String(w>=MAX-1));inn?.setAttribute("aria-disabled",String(w<=MIN+1));
}
let frame=0;
const soon=()=>{frame||=requestAnimationFrame(()=>{frame=0;paint()})};
/* Glides to a view. Zoom moves evenly to the eye, so the width is eased as a power. */
let run=0;
export function fly(to,ms=420){
  const a=current(),b=fit(to),id=++run;
  if(!el()||matchMedia("(prefers-reduced-motion:reduce)").matches){views[S.view]=b;paint();return}
  const t0=performance.now();
  (function step(now){
    if(id!==run)return;const p=clamp((now-t0)/ms,0,1),e=1-Math.pow(1-p,3),w=a[2]*Math.pow(b[2]/a[2],e),f=Math.abs(a[2]-b[2])<1?e:(a[2]-w)/(a[2]-b[2]);
    views[S.view]=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,w];paint();if(p<1)requestAnimationFrame(step);
  })(t0);
}
export const flyPreset=n=>fly(PRESET[n]);
export const flyBox=([a,b,c,d])=>fly([(a+c)/2,(b+d)/2,Math.max((c-a)*1.35,(d-b)*1.35/ratio(),90)]);
export function setView(name,to){views[name]=fit(to)}
export const viewFor=([a,b,c,d])=>[(a+c)/2,(b+d)/2,Math.max((c-a)*1.35,(d-b)*1.35/ratio(),90)];
export const step=dir=>{const [x,y,w]=current();fly([x,y,dir==="in"?w/1.9:w*1.9],260)};

/* ---- fingers, mouse and trackpad ---- */
const known=new WeakSet();let dragged=false;
/* Zooms and keeps the point under the fingers where it is. */
function around(svg,cx,cy,factor,dx=0,dy=0){
  const r=svg.getBoundingClientRect(),[x,y,w]=current(),px=r.width/w,W=clamp(w/factor,MIN,MAX),fx=(cx-r.left)/r.width-.5,fy=(cy-r.top)/r.width-r.height/r.width/2;
  run++;views[S.view]=fit([x+fx*(w-W)-dx/px,y+fy*(w-W)-dy/px,W]);soon();
}
function listen(svg){
  if(known.has(svg))return;known.add(svg);
  let last=null;
  const mid=t=>t.length>1?{x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}:{x:t[0].clientX,y:t[0].clientY,d:0};
  svg.addEventListener("touchstart",e=>{last=mid(e.touches);last.n=e.touches.length;last.x0=last.x;last.y0=last.y;last.on=last.n>1;if(last.n>1&&e.cancelable)e.preventDefault()},{passive:false});
  /* On the whole city one finger scrolls the page, as people expect. Once zoomed in, it moves the map. */
  svg.addEventListener("touchmove",e=>{
    if(!last||last.n!==e.touches.length)return;const m=mid(e.touches);
    if(last.n===1){if(current()[2]>800)return;if(!last.on&&Math.hypot(m.x-last.x0,m.y-last.y0)<4)return}
    if(e.cancelable)e.preventDefault();else return;
    around(svg,m.x,m.y,last.n>1&&last.d?m.d/last.d:1,m.x-last.x,m.y-last.y);Object.assign(last,m,{on:true});
  },{passive:false});
  const end=e=>{if(e.touches.length){last=mid(e.touches);last.n=e.touches.length;last.x0=last.x;last.y0=last.y;last.on=true}else last=null};
  svg.addEventListener("touchend",end);svg.addEventListener("touchcancel",end);
  /* Plain scrolling moves the page. A trackpad pinch, or Ctrl with the wheel, zooms the map. */
  svg.addEventListener("wheel",e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();around(svg,e.clientX,e.clientY,Math.exp(-clamp(e.deltaY,-60,60)*.008))},{passive:false});
  svg.addEventListener("pointerdown",e=>{
    dragged=false;if(e.pointerType!=="mouse"||e.button)return;let px=e.clientX,py=e.clientY;const x0=px,y0=py;
    const move=m=>{if(!dragged&&Math.hypot(m.clientX-x0,m.clientY-y0)<5)return;dragged=true;svg.classList.add("is-drag");around(svg,m.clientX,m.clientY,1,m.clientX-px,m.clientY-py);px=m.clientX;py=m.clientY};
    const up=()=>{removeEventListener("pointermove",move);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);svg.classList.remove("is-drag")};
    addEventListener("pointermove",move);addEventListener("pointerup",up);addEventListener("pointercancel",up);
  });
  /* The click that ends a drag must not choose a ward. */
  svg.addEventListener("click",e=>{if(dragged){dragged=false;e.stopPropagation();e.preventDefault()}},true);
}
