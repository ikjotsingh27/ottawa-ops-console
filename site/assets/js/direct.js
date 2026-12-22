/* Reads weather, air quality and roads straight from the publisher. The scheduled copy stays on screen when this fails. */
import {AIR_URL, WEATHER_URL, parseAir, parseWeather} from "./feeds/weather.js";
import {parseRoads, roadsUrl} from "./feeds/roads.js";
import {lang} from "./i18n/index.js";
import {ctx} from "./state.js";

const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(6000)});if(!r.ok)throw new Error("HTTP "+r.status);return r.json()};
const READ={
  weather:async l=>{const [w,aqhi]=await Promise.all([get(WEATHER_URL),get(AIR_URL).then(parseAir).catch(()=>null)]);return{...parseWeather(w,l),aqhi}},
  traffic:async l=>parseRoads(await get(roadsUrl(l))),
};
/* The reading, or null on any failure. */
export async function readDirect(kind,l=lang){try{return await READ[kind](l)}catch{return null}}
/* Lays fresh readings over live.json. Returns true when anything changed. */
export async function refreshDirect(){
  const got=await Promise.all(Object.keys(READ).map(async k=>[k,await readDirect(k)]));let any=false;
  for(const [k,data] of got){
    if(!data)continue;any=true;
    ctx.LIVE??={sources:{}};const s=ctx.LIVE.sources[k]??={};
    Object.assign(s,{ok:true,error:null,fetchedAt:new Date().toISOString(),data,direct:true});if(lang==="fr")s.fr={ok:true,data};
  }
  return any;
}
