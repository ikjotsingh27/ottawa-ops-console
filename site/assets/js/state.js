/* Shared app state: data context, view state and the saved (localStorage) store. */

export const ctx={D:undefined,labReady:false,ITEMS:[],BYCODE:{},MOD:{},WARDS:null,BASE:null,STREETS:null,POLICE:null,LIVE:null,HIST:null,LIVE_ERR:null,CODE_RE:/$^/};
/* ---------- local store (one viewer, this browser only) ---------- */
const KEY="ops-console-v1";
export const P={states:{},activity:[],vulnOrder:null};
try{const raw=localStorage.getItem(KEY);if(raw)Object.assign(P,JSON.parse(raw))}catch{}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{}};
export const statusOf=k=>P.states[k]?.status||"open";
export function setStatus(k,s){const o=P.states[k]||{};const ts={...(o.ts||{})};ts[s]=new Date().toISOString();P.states[k]={...o,status:s,ts,first:o.first||ts[s]};save()}
export function markSeen(k){const o=P.states[k]||{};if(!o.first){P.states[k]={...o,first:new Date().toISOString()};save()}}
export function logAct(kind,summary){P.activity.unshift({t:new Date().toISOString(),kind,summary});P.activity=P.activity.slice(0,40);save()}
/* tab: open tab per view. q: filters per view, kept in the link. sel: other choices. drawer: open finding (its key). panel: open side panel (its id). */
export const S={view:"home",tab:{},q:{},sel:{},drawer:null,panel:null,qfilter:{mod:"all",text:"",n:25}};
export const Q=(view=S.view)=>S.q[view]??={};
/* Findings per severity from the short index, or from the lab itself once it is loaded. */
const SEV={c:"critical",h:"high",m:"medium",l:"low"};
export function labCounts(){
  const out={total:0,open:0,modules:0,all:{critical:0,high:0,medium:0,low:0},left:{critical:0,high:0,medium:0,low:0}};
  for(const [n,str] of Object.entries(ctx.D.ott.LAB)){out.modules++;[...str].forEach((c,ix)=>{const s=SEV[c];out.total++;out.all[s]++;if(statusOf(n+":"+ix)==="open"){out.open++;out.left[s]++}})}
  return out;
}
