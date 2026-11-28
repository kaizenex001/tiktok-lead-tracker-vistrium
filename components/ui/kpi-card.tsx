import type { ReactNode } from "react";
export function KpiCard({label,value,tone,icon}:{label:string;value:string;tone?:string;icon:ReactNode}){return <article className="kpi"><span style={{color:tone}}>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></article>}
