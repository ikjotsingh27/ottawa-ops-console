/* Shared app state: data context, view state and the saved (localStorage) store. */

export const ctx={D:undefined,ITEMS:[],BYCODE:{},MOD:{},LABTEXT:"",LIVE:null,HIST:null,LIVE_ERR:null,CODE_RE:/$^/};
/* ---------- local store (one viewer, this browser only) ---------- */
const KEY="ops-console-v1";
export const P={states:{},activity:[],vulnOrder:null};
try{const raw=localStorage.getItem(KEY);if(raw)Object.assign(P,JSON.parse(raw))}catch{}
export const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{}};
export const statusOf=k=>P.states[k]?.status||"open";
export function setStatus(k,s){const o=P.states[k]||{};const ts={...(o.ts||{})};ts[s]=new Date().toISOString();P.states[k]={...o,status:s,ts,first:o.first||ts[s]};save()}
export function markSeen(k){const o=P.states[k]||{};if(!o.first){P.states[k]={...o,first:new Date().toISOString()};save()}}
export function logAct(kind,summary){P.activity.unshift({t:new Date().toISOString(),kind,summary});P.activity=P.activity.slice(0,40);save()}
export const S={view:"home",tab:{},sel:{},qfilter:{sev:"all",status:"all",mod:"all",text:"",n:25}};
