import { ContactOptions } from "@/components/contact-options";
import { OfficeMap } from "@/components/office-map";
import { PageHeading } from "@/components/page-heading";
import { CalendarDays, MapPin } from "@/components/ui/icons";
import { pageMetadata } from "@/lib/seo";
import { websiteContent } from "@/lib/site-content";

export const metadata = pageMetadata("Contact", "Retrouvez les contacts WhatsApp et l’adresse d’Arche Business à Lubumbashi.", "/contact");

export default async function Page() {
  const { content } = await websiteContent();
  return <>
    <PageHeading eyebrow="Restons en contact" title={<>Parlons de votre <em>expédition.</em></>} text={content.contactDescription} crumbs={[{ label: "Contact" }]} />
    <section className="shell section arche-page-body">
      <ContactOptions />
      <div className="contactdetails">
        <article className="card"><MapPin/><h3>Notre adresse</h3><p>{content.address}.</p></article>
        {content.hours && <article className="card"><CalendarDays/><h3>Jours de service</h3><p>{content.hours}</p></article>}
      </div>
      <OfficeMap />
    </section>
  </>;
}
