import {QuoteExport} from "@/components/quote-export";
import {current} from "@/lib/auth";
import {redirect} from "next/navigation";
import {db,adminServices} from "@/lib/db";
import {sql} from "drizzle-orm";
import {quoteRows,quoteCount,cleanFilter,type Filter} from "@/lib/admin-query";
import {AdminHeading} from "@/components/admin-heading";
import {ChoiceField} from "@/components/ui/choice-field";
import {Status} from "@/components/admin";
import {Assignment,type Agent} from "@/components/agents";
import {adminDate,statusLabels} from "@/lib/admin-display";
import {statuses,whatsapp} from "@/lib/catalog";
import {Inbox,Search,Download,ArrowRight,Phone,Mail,MapPin,ChevronRight} from "@/components/ui/icons";
import Link from "next/link";
export const dynamic="force-dynamic";export const metadata={title:"Demandes de devis",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Filter>}){
 const u=await current();if(!u)redirect("/admin");if(!u.mfa)redirect("/admin/compte");
 const raw=await searchParams,p=cleanFilter(raw),filter:Filter={status:p.status??undefined,service:p.service??undefined,from:p.from??undefined,to:p.to??undefined,q:p.q||undefined};const admin=u.role==="admin";
 const [total,catalog,agentRows]=await Promise.all([quoteCount(u,filter),adminServices(),admin?db().execute(sql`select id,email,active from users where role='agent' order by email`):Promise.resolve([])]);
 const agents:Agent[]=agentRows.map(x=>({id:String(x.id),email:String(x.email),active:Boolean(x.active)}));
 const pages=Math.max(1,Math.ceil(total/20)),page=Math.min(pages,Math.max(1,typeof raw.page==="string"&&/^\d{1,9}$/.test(raw.page)?Number(raw.page):1));const rows=await quoteRows(u,filter,20,(page-1)*20);
 const params=new URLSearchParams(Object.entries(filter).filter((x):x is [string,string]=>typeof x[1]==="string"));
 const pageLink=(n:number)=>{const q=new URLSearchParams(params);q.set("page",String(n));return "/admin/demandes?"+q.toString();};
 return <section className="shell section admin-requests"><AdminHeading eyebrow="Gestion commerciale" title="Demandes de devis" text="Recherchez, attribuez et suivez les demandes de vos clients."/>{admin&&<QuoteExport filters={filter}/>}
 <form className="admin-panel formgrid admin-filter" action="/admin/demandes" method="get" key={params.toString()}><label className="wide">Rechercher<div className="admin-search-field"><Search size={19}/><input type="search" name="q" maxLength={100} defaultValue={p.q} placeholder="Référence, nom, téléphone, destination…"/></div></label><ChoiceField label="Statut" name="status" defaultValue={p.status??""} options={[{value:"",label:"Tous les statuts"},...statuses.map(s=>({value:s,label:statusLabels[s]??s}))]}/><ChoiceField label="Prestation" name="service" defaultValue={p.service??""} options={[{value:"",label:"Toutes les prestations"},...catalog.map(s=>({value:s.id,label:s.active?s.name:`${s.name} (archivée)`}))]}/><label>Du<input name="from" type="date" defaultValue={p.from??""}/></label><label>Au<input name="to" type="date" defaultValue={p.to??""}/></label><div className="admin-filter-actions wide"><button className="btn primary" type="submit">Appliquer les filtres</button><Link className="btn secondary" href="/admin/demandes">Réinitialiser</Link></div></form>
 <div className="admin-results-heading"><strong>{total} demande{total!==1?"s":""}</strong><span>{total?((page-1)*20+1)+"–"+Math.min(page*20,total):"0"} sur {total}</span></div>
 {!rows.length?<div className="admin-panel admin-empty"><Inbox size={30}/><strong>Aucune demande correspondante</strong><p>Modifiez les filtres ou consultez toutes les demandes.</p><Link className="btn secondary" href="/admin/demandes">Afficher toutes les demandes</Link></div>:rows.map(row=>{const d=row.data as Record<string,string>;const details=[d.weight&&d.weight+" kg",d.quantity&&d.quantity+" pièce(s)",d.length&&[d.length,d.width,d.height].join(" × ")+" m"].filter(Boolean).join(" · ");return <details className="admin-request-record" key={String(row.id)}><summary><div className="admin-request-main"><small>{String(row.reference)} · {adminDate(row.created_at)}</small><strong>{d.name}</strong><span>{catalog.find(s=>s.id===d.service)?.name??d.service}</span></div><span className="admin-status-label" data-status={String(row.status)}>{String(row.status)}</span><ChevronRight size={18}/></summary><div className="admin-request-detail"><div className="admin-request-facts"><div><MapPin size={18}/><div><small>Itinéraire</small><strong>{d.origin||"—"} → {d.destination||"—"}</strong></div></div><div><PackageIcon/><div><small>Marchandise</small><strong>{details||"Sur demande"}</strong></div></div><div><Phone size={18}/><div><small>Téléphone</small><a className="textlink" href={whatsapp(d.phone)} target="_blank" rel="noopener noreferrer">{d.phone} · WhatsApp</a></div></div>{d.email&&<div><Mail size={18}/><div><small>E-mail</small><a href={"mailto:"+d.email}>{d.email}</a></div></div>}</div>{d.description&&<p>{d.description}</p>}{d.comment&&<p>{d.comment}</p>}<div className="admin-request-actions formgrid"><Status key={String(row.status)} id={String(row.id)} status={String(row.status)}/>{admin&&<Assignment key={String(row.agent_id)} id={String(row.id)} agent={row.agent_id?String(row.agent_id):null} agents={agents}/>}</div></div></details>})}
 {pages>1&&<nav className="admin-pagination" aria-label="Pages de demandes">{page>1?<Link className="btn secondary" href={pageLink(page-1)}>Précédent</Link>:<span/>}<span>Page {page} / {pages}</span>{page<pages?<Link className="btn secondary" href={pageLink(page+1)}>Suivant <ArrowRight size={15}/></Link>:<span/>}</nav>}{admin&&<p className="admin-panel-note">L’export reprend les filtres actifs, dans la limite de 5 000 demandes.</p>}</section>;
}
function PackageIcon(){return <Inbox size={18}/>}
