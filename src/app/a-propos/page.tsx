import Link from "next/link";
import {publicDirectory} from "@/lib/directory";import {Members} from "@/components/directory-public";
export const dynamic="force-dynamic";
import {pageMetadata} from "@/lib/seo";
import {CTA} from "@/components/visual";
import {BrandMark} from "@/components/brand-mark";
import {ArrowUpRight,Plane,Ship,Package,Laptop,Truck,Boxes,Clock3,CheckCircle2,Shield,ClipboardList,Headset,MapPin} from "@/components/ui/icons";
import {address} from "@/lib/catalog";

export const metadata=pageMetadata("À propos","Découvrez la mission, les valeurs et les secteurs d’activité d’Arche Business, entreprise de fret international à Lubumbashi.","/a-propos");

const values=[
 {Icon:CheckCircle2,title:"Fiabilité",description:"Privilégier le sérieux, la rigueur et le respect des engagements convenus avec nos clients."},
 {Icon:Clock3,title:"Rapidité",description:"Rechercher la solution de transport adaptée aux délais et aux priorités de chaque expédition."},
 {Icon:Shield,title:"Sécurité",description:"Accorder une attention particulière à la protection des colis et des marchandises."},
 {Icon:ClipboardList,title:"Transparence",description:"Communiquer clairement sur les tarifs, les délais indicatifs et les conditions de transport."},
 {Icon:Headset,title:"Satisfaction client",description:"Mettre l’écoute, la disponibilité et l’accompagnement au cœur de nos échanges."},
];
const sectors=[
 {Icon:Plane,title:"Fret aérien",description:"Expéditions express et standard selon vos besoins et votre budget.",href:"/services/express"},
 {Icon:Ship,title:"Fret maritime",description:"Transport de marchandises par voie maritime, avec tarification au volume.",href:"/services/maritime"},
 {Icon:Package,title:"Cargo et colis",description:"Solutions de transport pour les marchandises, dont le cargo à partir de 30 kg.",href:"/services/cargo"},
 {Icon:Laptop,title:"Électronique et informatique",description:"Expédition de téléphones, d’ordinateurs et de matériels électroniques, selon les conditions applicables.",href:"/services/electronique"},
 {Icon:Truck,title:"Automobiles et accessoires",description:"Étude des besoins de transport de véhicules et d’accessoires sur demande.",href:"/services/auto"},
 {Icon:Boxes,title:"Matériels de construction",description:"Solutions de transport à étudier selon la nature et le volume des matériels.",href:"/services/construction"},
];

export default async function Page(){const members=await publicDirectory("member");return <>
 <section className="about-hero"><div className="shell about-hero-layout">
  <div><span className="eyebrow"><span className="dot"/> Qui sommes-nous ?</span><h1 className="page-title">Arche Business, <em>à vos côtés.</em></h1>
   <p className="lead">Basée à Lubumbashi, Arche Business propose des solutions de fret international et d’accompagnement logistique pour les particuliers, commerçants et entreprises.</p>
   <div className="about-actions"><Link href="/services" className="btn primary">Découvrir nos prestations <ArrowUpRight size={18}/></Link><Link href="/contact" className="btn secondary">Nous contacter</Link></div>
  </div>
  <div className="about-signature"><BrandMark/><strong>Arche Business</strong><p>Rapide · Fiable · Sécurisé</p><span><MapPin size={17}/> Lubumbashi, RDC</span></div>
 </div></section>
 <section className="shell section about-mission" data-motion-section aria-labelledby="about-mission-title">
  <div><span className="eyebrow">Notre raison d’être</span><h2 id="about-mission-title">Notre mission</h2></div>
  <div><p className="about-mission-lead">Faciliter le transport international de marchandises en proposant des solutions fiables, rapides et sécurisées, adaptées aux besoins des particuliers et des entreprises.</p><p>Nous souhaitons simplifier chaque étape de l’expédition, depuis le choix du mode de transport jusqu’à la confirmation des conditions et des modalités de retrait. Notre ambition est de rendre les échanges commerciaux plus accessibles, avec un accompagnement clair et attentif.</p></div>
 </section>
 <section className="about-values" data-motion-section aria-labelledby="about-values-title"><div className="shell section">
  <div className="sectionhead"><div><span className="eyebrow">Notre engagement</span><h2 id="about-values-title">Nos valeurs</h2></div><p>Des principes qui orientent notre manière de servir et d’accompagner nos clients.</p></div>
  <div className="about-value-grid">{values.map(({Icon,title,description})=><article key={title} className="about-value"><span className="icon-box"><Icon size={24}/></span><h3>{title}</h3><p>{description}</p></article>)}</div>
 </div></section>
 <section className="shell section about-sectors" data-motion-section aria-labelledby="about-sectors-title">
  <div className="sectionhead"><div><span className="eyebrow">Nos domaines d’intervention</span><h2 id="about-sectors-title">Nos secteurs d’activité</h2></div><Link href="/services" className="textlink">Toutes nos prestations <ArrowUpRight size={17}/></Link></div>
  <p className="about-sector-intro">Des solutions de transport adaptées à la diversité des marchandises et aux besoins logistiques de nos clients.</p>
  <div className="about-sector-grid">{sectors.map(({Icon,title,description,href},i)=><Link key={href} href={href} className="about-sector"><span className="icon-box"><Icon size={24}/></span><div><small>{String(i+1).padStart(2,"0")}</small><h3>{title}</h3><p>{description}</p></div><ArrowUpRight size={19}/></Link>)}</div>
 </section>
 <Members entries={members}/>
 <section className="shell section about-local" data-motion-section><div><span className="eyebrow">Notre proximité</span><h2>Votre interlocuteur à Lubumbashi.</h2><p><MapPin size={18}/> {address}, RDC.</p><p>Ouvrable du lundi au samedi.</p></div><Link href="/contact#localisation" className="btn secondary">Nous localiser <ArrowUpRight size={17}/></Link></section>
 <CTA/>
 <section className="shell about-image-credit" aria-label="À propos des visuels"><p>Crédits visuels : les images d’illustration du site sont générées par IA et ne représentent pas des clients, des locaux ou des moyens de transport réels d’Arche Business.</p></section>
 </>}
