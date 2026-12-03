/* Lab tool 11: patch order. */
import {t} from "../i18n/index.js";
import {P, ctx} from "../state.js";
import {button, esc, icon, panel, sevBadge} from "../ui.js";

/* 11 patch order */
export const tool11=m=>{const ord=vulnOrder();return panel({title:t("tool.11.title"),actions:button({label:t("tool.11.reset"),attrs:{"data-act":"vreset"}}),body:`<p>${esc(t("tool.11.intro"))}</p><ol class="ui-patch">${ord.map((k,ix)=>{const i=ctx.ITEMS.find(x=>x.k===k);return`<li class="ui-patch-row"><span class="ui-patch-n">${ix+1}</span><span class="ui-patch-main"><span class="ui-fixhead"><button type="button" class="ui-ref" data-open="${esc(k)}">${esc(i.code)}</button>${sevBadge(i.sev)}<span class="ui-mono" lang="en">${esc(i.tech)}</span></span><span class="ui-patch-title">${esc(i.title)}</span></span><span class="ui-patch-move"><button type="button" class="ui-btn is-icon" data-vmove="${ix}:-1" aria-label="${esc(t("tool.11.up",{code:i.code}))}" ${ix===0?"disabled":""}>${icon("up")}</button><button type="button" class="ui-btn is-icon" data-vmove="${ix}:1" aria-label="${esc(t("tool.11.down",{code:i.code}))}" ${ix===ord.length-1?"disabled":""}>${icon("down")}</button></span></li>`}).join("")}</ol>`})};
export function vulnOrder(){const def=ctx.MOD[11].items.map(i=>i.k);const o=P.vulnOrder;return Array.isArray(o)&&o.length===def.length&&def.every(k=>o.includes(k))?o:def}
