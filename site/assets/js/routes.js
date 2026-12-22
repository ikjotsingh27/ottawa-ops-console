/* Route table and view name helpers (no dependencies on views). Labels come from the dictionary (nav.* and mod.N.short). */
import {t} from "./i18n/index.js";

/* Module short names: getters so they follow the page language. */
export const MODSHORT={};
for(let n=1;n<=13;n++)Object.defineProperty(MODSHORT,n,{get:()=>t("mod."+n+".short"),enumerable:true});
/* The pages of each section, in menu order. */
export const SECTIONS={ps:["ps-live","ps-police","ps-fire","ps-para","ps-bylaw","ps-brief","ps-sources"],soc:["soc-overview","soc-queue","soc-feed","soc-modules"]};
export const ROUTES=["home",...SECTIONS.ps,...SECTIONS.soc,"about",...Array.from({length:13},(_,i)=>"soc-m"+(i+1))];
export const validView=v=>ROUTES.includes(v);
export const needsLab=v=>v.startsWith("soc-")&&v!=="soc-feed";
export function viewLabel(v){const m=String(v).match(/^soc-m(\d+)$/);if(m&&validView(v))return MODSHORT[m[1]];return validView(v)?t("nav."+v):t("nav.home")}
export const deskOf=v=>v.startsWith("ps-")?"ps":v.startsWith("soc-")?"soc":v==="about"?"about":"home";
