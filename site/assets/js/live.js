/* Live feed loading (live.json and history.json) and the not connected notice. */
import {updateStatus} from "./shell.js";
import {t} from "./i18n/index.js";
import {ctx} from "./state.js";
import {esc, notice} from "./ui.js";

export {FRESH_MAX,AGEING_MAX,freshness} from "./freshness.js";

const SITE="https://ikjotsingh27.github.io/ottawa-ops-console/";
export function liveMissing(){return notice({html:`<p>${esc(t("err.liveNotConnected"))}</p><p><a href="${SITE}" target="_blank" rel="noopener">${SITE}</a></p>`})}
const get=async(root,file)=>{const r=await fetch(new URL(file+"?t="+Date.now(),root),{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);return r.json()};
/* The scheduled copy. A reading that the browser already has from the publisher is kept when it is newer. */
export async function loadLive(root){
  try{
    const [live,hist]=await Promise.all([get(root,"live.json"),get(root,"history.json").catch(()=>null)]);
    for(const [k,s] of Object.entries(ctx.LIVE?.sources||{}))if(s.direct&&live.sources[k]&&s.fetchedAt>live.sources[k].fetchedAt)live.sources[k]=s;
    ctx.LIVE=live;ctx.HIST=hist;ctx.LIVE_ERR=null;
  }catch(e){ctx.LIVE_ERR=String(e.message||e)}
  updateStatus();
}
