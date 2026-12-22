/* The lab break-in, told in order. Used by Home and the cyber overview. Each step links to the finding that proves it. */
import {t} from "../i18n/index.js";
import {esc} from "../ui.js";

const STEPS=[["01:58","INV-04"],["02:03","INV-02"],["02:07","INV-02",1],["02:09","INV-03"],["02:14","INV-01",1],["03:00","INV-05",1]];
export const story=()=>`<ol class="st">${STEPS.map(([time,code,bad],i)=>`<li${bad?' class="is-bad"':""}><time>${time}</time><i aria-hidden="true"></i><span><b>${esc(t(`story.${i+1}.t`))}</b><span class="st-x">${esc(t(`story.${i+1}.d`))}</span></span><a class="ui-link ui-mono" lang="en" href="#soc-queue/-/${code}" data-item="${code}" aria-label="${esc(t("story.open",{code}))}">${code}</a></li>`).join("")}</ol>`;
