/* Live feed loading (live.json and history.json) and the not connected notice. */
import {updatePill} from "./shell.js";
import {ctx} from "./state.js";

export {CADENCE_MIN,FRESH_MAX,AGEING_MAX,freshness} from "./freshness.js";

/* ============ ctx.LIVE DATA ============ */
const SITE="https://ikjotsingh27.github.io/ottawa-ops-console/";
export function liveMissing(){return`<div class="notice"><b>Live feeds are not connected in this copy.</b> They refresh every two hours on the published site: <a href="${SITE}" target="_blank" rel="noopener">${SITE}</a>. Everything else on this page still works.</div>`}
export async function loadLive(root){try{const[a,b]=await Promise.all([fetch(new URL("live.json?t="+Date.now(),root),{cache:"no-store"}),fetch(new URL("history.json?t="+Date.now(),root),{cache:"no-store"})]);if(!a.ok)throw new Error("HTTP "+a.status);ctx.LIVE=await a.json();ctx.HIST=b.ok?await b.json():null;ctx.LIVE_ERR=null}catch(e){ctx.LIVE_ERR=String(e.message||e)}updatePill()}
