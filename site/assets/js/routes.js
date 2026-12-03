/* Route table and view name helpers (no dependencies on views). */

/* ---------- views & navigation ---------- */
export const MODSHORT={1:"Detection",2:"SIEM logs",3:"Ransomware",4:"Hunting",5:"Threat intel",6:"Sandbox",7:"Forensics",8:"Cloud",9:"Active Directory",10:"Kubernetes",11:"Vulnerabilities",12:"Web app",13:"Phishing AI"};
export const PSV=[["ps-live","Live conditions"],["ps-brief","Briefing"],["ps-police","Police"],["ps-fire","Fire"],["ps-para","Paramedics"],["ps-bylaw","By-law"],["ps-place","Place and context"],["ps-sources","Sources and caveats"]];
export function viewLabel(v){if(v==="home")return"Home";const p=PSV.find(x=>x[0]===v);if(p)return p[1];if(v==="soc-overview")return"SOC overview";if(v==="soc-feed")return"Threat feed";if(v==="soc-queue")return"Triage queue";const m=v.match(/^soc-m(\d+)$/);return m?MODSHORT[m[1]]:"Home"}
export function validView(v){return v==="home"||PSV.some(x=>x[0]===v)||v==="soc-overview"||v==="soc-queue"||v==="soc-feed"||/^soc-m([1-9]|1[0-3])$/.test(v)}
export const deskOf=v=>v.startsWith("ps-")?"ps":v.startsWith("soc-")?"soc":"home";
