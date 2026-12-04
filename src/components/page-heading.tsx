import Link from "next/link";
import {ChevronRight} from "@/components/ui/icons";
import type {ReactNode} from "react";
/** Structure reprise de PageHeader et PageHero de JP Services, adaptée à Arche Business. */
export type Crumb={href?:string;label:string};
export function PageHeading({title,eyebrow,text,crumbs,actions,aside,children}:{title:ReactNode;eyebrow?:string;text?:ReactNode;crumbs:Crumb[];actions?:ReactNode;aside?:ReactNode;children?:ReactNode}){
 return <section className="arche-page-heading"><div className={"shell arche-heading-layout"+(aside?" arche-heading-split":"")}>
 <div className="arche-heading-copy"><nav className="arche-breadcrumb" aria-label="Fil d’Ariane"><Link href="/">Accueil</Link>{crumbs.map((c,i)=><span key={i}><ChevronRight size={14} aria-hidden="true"/>{c.href?<Link href={c.href}>{c.label}</Link>:<span aria-current="page">{c.label}</span>}</span>)}</nav>
 {eyebrow&&<p className="arche-overline">{eyebrow}</p>}<h1 className="page-title">{title}</h1>{text&&<p className="arche-heading-lead">{text}</p>}{children}{actions&&<div className="arche-heading-actions">{actions}</div>}</div>
 {aside&&<div className="arche-heading-aside">{aside}</div>}
 </div></section>;
}
