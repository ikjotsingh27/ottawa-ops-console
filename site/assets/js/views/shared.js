/* Helpers shared by several views: the Ottawa data accessor and the indicator lookup. */
import {ctx} from "../state.js";

export const O=()=>ctx.D.ott;
export const ind=id=>O().INDICATORS.find(x=>x.id===id);
