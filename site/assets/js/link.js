/* A page's state as a link and back: #view/tab/item?cat=3&ward=12. Pure, so it can be tested without a browser. */
import {ROUTES} from "./routes.js";

/* Old page names that moved: [view, tab]. */
const MOVED={"ps-place":["ps-police","place"]};
const part=s=>{try{return decodeURIComponent(s||"")}catch{return""}};
export function parseLink(hash){
  const [path,qs=""]=String(hash||"").replace(/^#/,"").split("?"),[v,tab,item]=path.split("/").map(part);
  const query=Object.fromEntries([...new URLSearchParams(qs)].filter(([,x])=>x!==""));
  if(MOVED[v])return{view:MOVED[v][0],tab:MOVED[v][1],item:"",query};
  if(!ROUTES.includes(v))return{view:"home",tab:"",item:"",query:{}};
  return{view:v,tab:tab==="-"?"":tab||"",item:item||"",query};
}
export function makeLink({view,tab="",item="",query={}}){
  const e=encodeURIComponent,qs=new URLSearchParams(Object.entries(query||{}).filter(([,x])=>x!=null&&x!=="")).toString();
  return"#"+view+(tab||item?"/"+(tab?e(tab):"-"):"")+(item?"/"+e(item):"")+(qs?"?"+qs:"");
}
