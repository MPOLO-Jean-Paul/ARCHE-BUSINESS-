import Image from "next/image";
import {AutoScrollRow} from "./auto-scroll-row";
import Link from "next/link";
import {Plane,Ship,Package,Laptop,ArrowUpRight,MapPin,Clock3} from "@/components/ui/icons";
import {priceLabel,type Service} from "@/lib/catalog";

export function CustomerVisual(){
 return <figure className="customer-visual">
   <div className="customer-frame">
     <div className="customer-image">
       <Image src="/media/hero-retrait.webp" alt="Illustration générée par IA d’une cliente souriante tenant ses colis après leur retrait" fill sizes="(max-width: 640px) calc(100vw - 48px), (max-width: 960px) 48vw, 570px" preload quality={85}/>
     </div>
     <div className="customer-frame-info">
       <span className="customer-frame-icon"><Package size={23}/></span>
       <div><strong>De l’expédition au retrait.</strong><p>Particuliers et entreprises</p></div>
       <span className="customer-location"><MapPin size={15}/> Lubumbashi</span>
     </div>
   </div>
 </figure>;
}
const items=[
 {id:"express",name:"Fret aérien",image:"fret-aerien",alt:"Illustration générée par IA d’un agent contrôlant les colis près d’un avion cargo",Icon:Plane,description:"Express et standard selon votre budget et vos délais.",position:"40% center"},
 {id:"maritime",name:"Fret maritime",image:"fret-maritime",alt:"Illustration générée par IA d’une professionnelle de la logistique devant un porte-conteneurs",Icon:Ship,description:"Une solution de transport au volume.",position:"40% center"},
 {id:"cargo",name:"Cargo et colis",image:"cargo",alt:"Illustration de la préparation de colis dans un entrepôt",Icon:Package,description:"Pour vos marchandises à partir de 30 kg.",position:"42% center"},
 {id:"electronique",name:"Électronique",image:"electronique",alt:"Illustration générée par IA d’une femme présentant un ordinateur dans son emballage",Icon:Laptop,description:"Téléphones, ordinateurs et matériel électronique.",position:"45% center"}
];
export function IllustratedServices({list}:{list:Service[]}){
 const standard=list.find(s=>s.id==="standard");
 return <AutoScrollRow className="illustrated-services" label="Prestations de transport">{items.filter(item=>list.some(s=>s.id===item.id)).map(({id,name,image,alt,Icon,description,position},index)=>{
   const s=list.find(x=>x.id===id);if(!s)return null;
   return <article key={id} className="illustrated-service">
     <Link className="service-photo" href={"/services/"+id} aria-label={"Découvrir "+name}>
       <Image src={"/media/"+image+".webp"} alt={alt} fill sizes="(max-width: 640px) calc(100vw - 48px), (max-width: 1100px) 46vw, 290px" loading="lazy" quality={85} style={{objectPosition:position}}/>
       <span className="photo-number" aria-hidden="true">{String(index+1).padStart(2,"0")}</span><span className="photo-category" aria-hidden="true"><Icon size={20}/></span>
     </Link>
     <div className="illustrated-copy">
       <h3>{name}</h3><p>{description}</p>
       <div className="illustrated-facts">
         <span className="illustrated-rate"><small>{id==="express"&&standard?"Standard / Express":"Tarif indicatif"}</small><strong>{id==="express"&&standard?priceLabel(standard)+" · "+priceLabel(s):priceLabel(s)}</strong>{id==="electronique"&&<small>Unité à confirmer</small>}</span>
         <span className="illustrated-delay"><Clock3 size={15}/>{id==="express"&&standard?standard.delay+" / "+s.delay:s.delay}</span>
       </div>
       <div className="illustrated-actions"><Link className="btn secondary" href={"/services/"+id}>Découvrir <ArrowUpRight size={17}/></Link><Link className="btn primary" href={"/devis?service="+id} aria-label={"Demander un devis : "+name}>Devis</Link></div>
     </div>
   </article>
 })}</AutoScrollRow>;
}
