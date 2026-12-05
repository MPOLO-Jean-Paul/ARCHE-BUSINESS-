import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin, Package } from "@/components/ui/icons";
import { ServiceIcon } from "@/components/ui/service-icon";
import { featuredService, initial, priceLabel, type Service } from "@/lib/catalog";
import type { SiteImage, SiteImageMap } from "@/lib/site-media-types";
import { AutoScrollRow } from "./auto-scroll-row";

export function CustomerVisual({ image }: { image: SiteImage }) {
  return <figure className="customer-visual"><div className="customer-frame">
    <div className="customer-image">
      <Image src={image.src} alt={image.alt} unoptimized={image.uploaded} fill sizes="(max-width: 720px) calc(100vw - 40px), (max-width: 960px) 680px, 46vw" preload quality={85} />
    </div>
    <div className="customer-frame-info">
      <span className="customer-frame-icon"><Package size={23}/></span>
      <div><strong>De l’expédition au retrait.</strong><p>Particuliers et entreprises</p></div>
      <span className="customer-location"><MapPin size={15}/> Lubumbashi</span>
    </div>
  </div></figure>;
}

const editorial = {
  express: { name: "Fret aérien", description: "Express et standard selon votre budget et vos délais.", position: "40% center" },
  maritime: { name: "Fret maritime", description: "Une solution de transport au volume.", position: "40% center" },
  cargo: { name: "Cargo et colis", description: "Pour vos marchandises à partir de 30 kg.", position: "42% center" },
  electronique: { name: "Électronique", description: "Téléphones, ordinateurs et matériel électronique.", position: "45% center" },
};

export function IllustratedServices({ list, photos }: { list: Service[]; photos: SiteImageMap }) {
  const standard = list.find(service => service.id === "standard");
  const ordered = [...Object.keys(editorial).flatMap(id => list.filter(service => service.id === id)), ...list.filter(service => !Object.hasOwn(editorial, service.id))];
  const featured = ordered.filter(featuredService);
  if (!featured.length) return <p className="hint">Retrouvez les prestations disponibles dans <Link className="textlink" href="/services">le catalogue</Link>.</p>;

  return <AutoScrollRow className="illustrated-services" label="Prestations de transport">
    {featured.map(service => {
      const defaults = initial.find(item => item.id === service.id);
      const presentation = Object.hasOwn(editorial, service.id) ? editorial[service.id as keyof typeof editorial] : undefined;
      const name = service.name === defaults?.name && presentation ? presentation.name : service.name;
      const description = service.description === defaults?.description && presentation ? presentation.description : service.description;
      const image = photos[service.id];
      const combined = service.id === "express" && standard;
      return <article key={service.id} className="illustrated-service">
        <Link className={image ? "service-photo" : "service-photo service-icon-cover"} href={`/services/${service.id}`} aria-label={`Découvrir ${name}`}>
          {image ? <Image src={image.src} alt={image.alt} unoptimized={image.uploaded} fill sizes="(max-width: 640px) calc(100vw - 48px), (max-width: 1100px) 46vw, 290px" loading="lazy" quality={85} style={{ objectPosition: image.uploaded ? undefined : presentation?.position }} />
            : <ServiceIcon service={service} className="service-cover-icon" size={38} />}
          {image && <span className="photo-category" aria-hidden="true"><ServiceIcon service={service} size={20} /></span>}
        </Link>
        <div className="illustrated-copy">
          <h3>{name}</h3><p>{description}</p>
          <div className="illustrated-facts">
            <span className="illustrated-rate"><small>{combined ? "Standard / Express" : "Tarif indicatif"}</small><strong>{combined ? `${priceLabel(standard)} · ${priceLabel(service)}` : priceLabel(service)}</strong></span>
            <span className="illustrated-delay"><Clock3 size={15}/>{combined ? `${standard.delay} / ${service.delay}` : service.delay}</span>
          </div>
          <div className="illustrated-actions">
            <Link className="btn secondary" href={`/services/${service.id}`}>Découvrir <ArrowUpRight size={17}/></Link>
            <Link className="btn primary" href={`/devis?service=${service.id}`} aria-label={`Demander un devis : ${name}`}>Devis</Link>
          </div>
        </div>
      </article>;
    })}
  </AutoScrollRow>;
}
