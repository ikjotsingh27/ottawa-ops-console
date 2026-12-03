/* Lab tool registry. Modules 8, 9, 10 and 12 share the posture board; 11 is the patch order. */
import {tool1} from "./detection.js";
import {tool2} from "./logs.js";
import {tool3} from "./yara.js";
import {tool4} from "./hunts.js";
import {tool5} from "./enrich.js";
import {tool6} from "./sandbox.js";
import {tool7} from "./timeline.js";
import {tool11} from "./patch.js";
import {tool13} from "./phishing.js";
import {postureTool} from "./posture.js";
export const TOOLS={1:tool1,2:tool2,3:tool3,4:tool4,5:tool5,6:tool6,7:tool7,11:tool11,13:tool13};
export {postureTool};
