/* Lab tool 7: forensic super timeline. */
import {t} from "../i18n/index.js";
import {panel} from "../ui.js";
import {labTimeline} from "../views/soc-parts.js";

export const tool7=m=>panel({title:t("tool.7.title"),body:`<p>${t("tool.7.intro",{n:m.items.length}).replace(/&/g,"&amp;").replace(/</g,"&lt;")}</p>${labTimeline(m.items)}`});
