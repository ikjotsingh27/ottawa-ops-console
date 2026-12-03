/* Number, percentage and time formatting helpers. */

export const fmt=n=>Number(n).toLocaleString("en-CA");
export const ratio=(cy,py)=>py?(cy-py)/py:0;
export const pctTxt=r=>{const v=Math.round(r*1000)/10;return (v>0?"+":"")+(Number.isInteger(v)?v:v.toFixed(1))+"%"};
export const ageMin=iso=>iso?Math.round((Date.now()-Date.parse(iso))/60000):null;
export const nextRun=iso=>{const t=Date.parse(iso);if(!t)return"soon";const n=t+2*36e5;return Date.now()>n+10*6e4?"due now":new Date(n).toLocaleTimeString("en-CA",{timeZone:"America/Toronto",hour:"numeric",minute:"2-digit"})};
export function ago(iso){const m=ageMin(iso);if(m==null)return"never";if(m<1)return"just now";if(m<60)return m+" min ago";const h=Math.round(m/60);if(h<48)return h+" h ago";return Math.round(h/24)+" days ago"}
export const waitTxt=v=>v==null?"n/a":v==="closed"?"Closed":v===0?"No delay":v+" min";
