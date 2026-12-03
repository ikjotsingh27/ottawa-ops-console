/* Route table and view name helpers (no dependencies on views). Labels come from the dictionary (nav.* and mod.N.short). */
import {t} from "./i18n/index.js";

/* ---------- views & navigation ---------- */
/* Module short names: getters so they follow the page language. */
export const MODSHORT={};
for(let n=1;n<=13;n++)Object.defineProperty(MODSHORT,n,{get:()=>t("mod."+n+".short"),enumerable:true});
/* Public safety views in rail order: [id, label]. Getter so labels follow the language. */
const PS_IDS=["ps-live","ps-brief","ps-police","ps-fire","ps-para","ps-bylaw","ps-place","ps-sources"];
export const PSV=PS_IDS.map(id=>Object.defineProperty([id,""],1,{get:()=>t("nav."+id)}));
/* Every route id (26): home, 8 public safety views, about, 3 cyber views, 13 modules. */
export const ROUTES=["home",...PS_IDS,"about","soc-overview","soc-feed","soc-queue",...Array.from({length:13},(_,i)=>"soc-m"+(i+1))];
export function validView(v){return ROUTES.includes(v)}
export function viewLabel(v){const m=String(v).match(/^soc-m(\d+)$/);if(m&&validView(v))return MODSHORT[m[1]];return validView(v)?t("nav."+v):t("nav.home")}
export const deskOf=v=>v.startsWith("ps-")?"ps":v.startsWith("soc-")?"soc":"home";
