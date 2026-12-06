import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { QuotePreparation } from "@/components/quote-preparation";
import { QuoteForm } from "@/components/forms";
import { RequestChannels } from "@/components/request-channels";
import { services } from "@/lib/db";
import { collectsPublicRequests } from "@/lib/release";
import { pageMetadata } from "@/lib/seo";
import { readDraft } from "@/lib/shipment-draft";

export const metadata = pageMetadata("Demander un devis", "Présentez votre besoin d’expédition à l’équipe Arche Business.", "/devis");
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const list = await services();
  const selected = typeof params.service === "string" ? params.service : undefined;
  const draft = readDraft(list.find(service => service.id === selected), params);
  const enabled = collectsPublicRequests();
  const channel = enabled && params.canal !== "whatsapp" ? "site" : "whatsapp";
  const order = params.type === "commande";
  const query = new URLSearchParams();
  for (const field of ["service", "weight", "quantity", "length", "width", "height"]) {
    if (typeof params[field] === "string") query.set(field, params[field]);
  }
  if (order) query.set("type", "commande");
  const other = new URLSearchParams(query);
  if (order) other.delete("type"); else other.set("type", "commande");
  other.set("canal", channel);
  return <>
    <PageHeading eyebrow="Votre demande" title={order ? <>Préparez votre <em>commande.</em></> : <>Demandez votre <em>devis.</em></>}
      text={order ? "Présentez votre expédition à notre équipe pour confirmer les conditions de la commande." : "Indiquez les détails de votre envoi. Le tarif sera confirmé par Arche Business."}
      crumbs={[{ label: order ? "Commande" : "Devis" }]}/>
    <section className="shell section narrow arche-page-body">
      <p className="request-kind"><Link className="textlink" href={`/devis?${other}`}>{order ? "Demander plutôt un devis" : "Soumettre une demande de commande"}</Link></p>
      <RequestChannels selected={channel} enabled={enabled} path="/devis" query={query.toString()}/>
      {enabled ? <QuoteForm key={`${order}-${selected}-${channel}`} list={list} selected={selected} draft={draft} order={order} channel={channel}/>
        : <QuotePreparation key={`${order}-${selected}`} list={list} selected={selected} draft={draft} order={order}/>}
    </section>
  </>;
}
