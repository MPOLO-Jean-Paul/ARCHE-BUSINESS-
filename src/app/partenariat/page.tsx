import { PageHeading } from "@/components/page-heading";
import { PartnerForm } from "@/components/partner-form";
import { RequestChannels } from "@/components/request-channels";
import { collectsPublicRequests } from "@/lib/release";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("Devenir partenaire", "Proposez une collaboration commerciale ou logistique à Arche Business.", "/partenariat");
export default async function Page({ searchParams }: { searchParams: Promise<{ canal?: string }> }) {
  const enabled = collectsPublicRequests();
  const channel = enabled && (await searchParams).canal !== "whatsapp" ? "site" : "whatsapp";
  return <>
    <PageHeading eyebrow="Partenariats" title={<>Devenir <em>partenaire.</em></>}
      text="Présentez votre organisation, vos activités et la collaboration que vous souhaitez développer avec Arche Business."
      crumbs={[{ label: "Partenariat" }]}/>
    <section className="shell section narrow arche-page-body">
      <RequestChannels selected={channel} enabled={enabled} path="/partenariat" query=""/>
      <PartnerForm key={channel} enabled={enabled} channel={channel}/>
    </section>
  </>;
}
