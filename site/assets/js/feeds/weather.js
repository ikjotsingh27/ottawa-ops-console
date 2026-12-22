/* Reads one reply of the Environment Canada city page API. Pure, so the scheduled job and the browser share it. */
export const WEATHER_URL="https://api.weather.gc.ca/collections/citypageweather-realtime/items/on-118?f=json";
export const AIR_URL="https://api.weather.gc.ca/collections/aqhi-observations-realtime/items?location_id=FEVNT&sortby=-observation_datetime&limit=1&f=json";

export function parseWeather(json,lang="en",now=new Date()){
  const p=json?.properties,c=p?.currentConditions;
  if(!p||(!c&&!p.forecastGroup))throw new Error("Weather reply not recognised");
  const pick=v=>v&&typeof v==="object"?v[lang]??v.en??null:v??null,val=o=>pick(o?.value);
  const speed=val(c?.wind?.speed),dir=val(c?.wind?.direction),still=typeof speed!=="number"||speed===0;
  return{
    temp:val(c?.temperature),condition:pick(c?.condition)||"",windChill:val(c?.windChill),
    wind:speed==null?"":still?String(speed):`${dir||""} ${speed} km/h`.trim(),humidity:val(c?.relativeHumidity),observedAt:pick(c?.timestamp)||"",
    forecast:(p.forecastGroup?.forecasts||[]).slice(0,4).map(f=>({name:pick(f.period?.textForecastName)||"",text:pick(f.textSummary)||""})),
    warnings:liveWarnings((Array.isArray(p.warnings)?p.warnings:[]).filter(w=>pick(w.type)!=="ended").map(w=>({title:pick(w.description)||"",url:pick(w.url)||"",expires:pick(w.expiryTime)||""})).filter(w=>w.title),now),
  };
}
/* Expired warnings stay in the feed, and a saved copy can be hours old, so pages filter again before showing any.
   When two are out at once the feed labels them "A - " and "B - ", which means nothing to a reader. */
export const liveWarnings=(list,now=new Date())=>(list||[]).filter(w=>!w.expires||Date.parse(w.expires)>+now).map(w=>({...w,title:w.title.replace(/^[A-Z] [-–] /,"")}));
export function parseAir(json){const v=json?.features?.[0]?.properties?.aqhi;return typeof v==="number"?Math.max(1,Math.round(v)):null}
