/* The three points of the briefing, written from the figures so they cannot go out of date. Pure apart from the dictionary. */
import {day, num, pct} from "../format.js";
import {t} from "../i18n/index.js";
import {biggestMove, slice} from "../police-data.js";

const dir=r=>Math.abs(r)<.005?"same":r>0?"up":"down";
/* o: {city, police}. Returns [{svc, title, text, view, tab, query}]. */
export function briefing({city,police}){
  const y=city.Y2025,lz=city.PARA.levelZero,yr=Number(lz.at(-1).year),out=[];
  if(police){
    const s=slice(police,null,{}),up=biggestMove(police,1),down=biggestMove(police,-1),one=m=>t(m.now>m.was?"bt.police.upOne":"bt.police.downOne",{name:t("cat."+m.cat),pct:pct(Math.abs(m.now-m.was)/m.was),now:num(m.now),was:num(m.was)});
    out.push({svc:"police",view:"ps-police",title:t("bt.police."+dir(s.change),{pct:pct(Math.abs(s.change)),year:police.year}),
      text:[t("bt.police.total",{now:num(s.now),was:num(s.was),date:day(police.asOf+"T17:00:00Z"),prev:police.year-1}),up&&one(up),down&&one(down),t("bt.police.early")].filter(Boolean).join(" ")});
  }
  const f=y.fire,fi=(f.incidents-f.incidentsPrior)/f.incidentsPrior,fa=(f.falseAlarms-f.falseAlarmsPrior)/f.falseAlarmsPrior;
  out.push({svc:"fire",view:"ps-fire",title:t(f.medicalChange<0&&fa>0?"bt.fire.split":"bt.fire."+dir(fi),{pct:pct(Math.abs(fi))}),
    text:t("bt.fire.text",{now:num(f.incidents),was:num(f.incidentsPrior),fa:num(f.falseAlarms),faWas:num(f.falseAlarmsPrior),year:yr,prev:yr-1})+" "+t(f.medicalChange<0?"bt.fire.medDown":"bt.fire.medUp",{pct:pct(Math.abs(f.medicalChange)/100)})});
  const p=y.para,met=p.ctas1>=p.ctas1Target;
  out.push({svc:"para",view:"ps-para",title:t(met?"bt.para.met":"bt.para.missed",{year:yr}),
    text:t("bt.para.target",{v:pct(p.ctas1/100),goal:pct(p.ctas1Target/100),was:pct(p.ctas1Prior/100),year:yr,prev:yr-1})+" "+t("bt.para.lz",{n:num(lz.at(-1).minutes),was:num(lz.at(-2).minutes),year:yr,prev:yr-1})});
  return out;
}
