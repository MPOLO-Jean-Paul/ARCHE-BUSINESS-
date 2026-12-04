import type {ReactNode} from "react";
export function AdminHeading({eyebrow,title,text,actions}:{eyebrow:string;title:string;text:string;actions?:ReactNode}){return <div className="admin-page-heading"><div><span className="eyebrow">{eyebrow}</span><h1 className="page-title">{title}</h1><p>{text}</p></div>{actions&&<div className="admin-heading-actions">{actions}</div>}</div>}
