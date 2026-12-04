import {PageHeading} from "@/components/page-heading";
import {pageMetadata} from "@/lib/seo";
import {services} from "@/lib/db";
import {priceLabel} from "@/lib/catalog";
import {Estimator} from "@/components/forms";
import {ArrowUpRight,Calculator,Info} from "@/components/ui/icons";
import Link from "next/link";
export const metadata=pageMetadata("Tarifs","Consultez les tarifs de fret en USD et estimez le coût indicatif de votre expédition.","/tarifs");
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{service?:string}>}){
 const p=await searchParams;const list=await services();const selected=list.find(s=>s.id===p.service)?.id;
 return <><PageHeading eyebrow="Tarification en USD" title={<>Des tarifs <em>clairs.</em></>} text="Les montants et délais restent indicatifs avant confirmation par l’équipe." crumbs={[{label:"Tarifs"}]} actions={<a className="btn primary" href="#estimation"><Calculator size={18}/> Estimer mon envoi <ArrowUpRight size={17}/></a>}/>
 <section className="shell section arche-page-body tariff-page"><div className="pricing-layout">
 <div className="pricing-list"><div className="tariff-list-heading"><div><h2>Tarifs des prestations</h2><p>Choisissez une prestation pour estimer votre envoi.</p></div><span className="tariff-currency">USD</span></div>
 <div className="tablewrap"><table className="tariff-table"><caption className="sr-only">Tarifs indicatifs en dollars américains</caption><thead><tr><th scope="col">Prestation</th><th scope="col">Délai / condition</th><th scope="col">Tarif indicatif</th></tr></thead><tbody>{list.map(s=>{const calculable=!!s.unit&&s.price!==null;return <tr key={s.id} data-service={s.id} data-selected={selected===s.id}><td className="tariff-name"><Link className="tariff-service" href={"/services/"+s.id}>{s.name}</Link></td><td className="tariff-delay">{s.delay}</td><td className="tariff-value"><div className="tariff-value-stack"><strong className={calculable?"tariff-amount":"tariff-on-request"}>{priceLabel(s)}</strong><Link className="tariff-calculate" aria-label={(calculable?"Estimer ":"Demander un devis pour ")+s.name} href={calculable?"/tarifs?service="+encodeURIComponent(s.id)+"#estimation":"/devis?service="+encodeURIComponent(s.id)}>{calculable?"Estimer":"Devis"} <ArrowUpRight size={15} aria-hidden="true"/></Link></div></td></tr>;})}</tbody></table></div>
 <p className="tariff-note"><Info size={17} aria-hidden="true"/><span>Les tarifs sont indicatifs. Les prestations sur devis sont chiffrées par l’équipe après examen de votre envoi.</span></p></div>
 <aside className="pricing-estimate" id="estimation" aria-label="Calculateur de tarif"><Estimator key={selected??"default"} list={list} selected={selected}/></aside></div></section></>;
}
