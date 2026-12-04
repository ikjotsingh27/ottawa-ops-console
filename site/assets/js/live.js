/* Live feed loading (live.json and history.json) and the not connected notice. */
import {updatePill} from "./shell.js";
import {t} from "./i18n/index.js";
import {ctx} from "./state.js";
import {esc, notice} from "./ui.js";

export {CADENCE_MIN,FRESH_MAX,AGEING_MAX,freshness} from "./freshness.js";

/* ============ ctx.LIVE DATA ============ */
const SITE="https://ikjotsingh27.github.io/ottawa-ops-console/";
export function liveMissing(){return notice({html:`<p>${esc(t("err.liveNotConnected"))}</p><p><a href="${SITE}" target="_blank" rel="noopener">${SITE}</a></p>`})}
export async function loadLive(root){try{const[a,b]=await Promise.all([fetch(new URL("live.json?t="+Date.now(),root),{cache:"no-store"}),fetch(new URL("history.json?t="+Date.now(),root),{cache:"no-store"})]);if(!a.ok)throw new Error("HTTP "+a.status);ctx.LIVE=await a.json();ctx.HIST=b.ok?await b.json():null;ctx.LIVE_ERR=null}catch(e){ctx.LIVE_ERR=String(e.message||e)}updatePill()}
