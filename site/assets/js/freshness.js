/* Data-age model for live feeds. Pure (no DOM), re-exported by live.js. */
export const CADENCE_MIN=120,FRESH_MAX=150,AGEING_MAX=360;
/* source: a live.json source ({ok, fetchedAt}). now: ms or Date. Stale when failing, never fetched or older than 6 h; ageing past 150 min. */
export function freshness(source,now=Date.now()){
  const n=+now,f=source?.fetchedAt||null,t0=f?Date.parse(f):NaN;
  if(!f||Number.isNaN(t0))return{state:"stale",ageMin:null,fetchedAt:f,nextDue:null};
  const ageMin=Math.round((n-t0)/60000);
  const state=!source.ok?"stale":ageMin<=FRESH_MAX?"fresh":ageMin<=AGEING_MAX?"ageing":"stale";
  return{state,ageMin,fetchedAt:f,nextDue:new Date(t0+CADENCE_MIN*60000).toISOString()};
}

