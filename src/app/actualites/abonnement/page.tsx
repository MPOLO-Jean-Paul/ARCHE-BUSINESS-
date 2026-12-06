import Link from "next/link";
import { z } from "zod";
import { PageHeading } from "@/components/page-heading";
import { SubscriptionAction } from "@/components/news-subscription";

export const dynamic = "force-dynamic";
export const metadata = { title: "Abonnement aux actualités", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const unsubscribe = z.uuid().safeParse(params.desabonner);
  const confirmation = z.string().regex(/^[\w-]{43}$/).safeParse(params.confirmer);
  return <>
    <PageHeading title={unsubscribe.success ? "Se désabonner" : "Confirmer l’abonnement"} crumbs={[{ href: "/actualites", label: "Actualités" }, { label: "Abonnement" }]}/>
    <div className="shell section narrow arche-page-body">
      {unsubscribe.success ? <SubscriptionAction action="unsubscribe" token={unsubscribe.data}/>
        : confirmation.success ? <SubscriptionAction action="confirm" token={confirmation.data}/>
          : <p>Lien d’abonnement invalide. <Link className="textlink" href="/actualites#abonnement">Retour à l’abonnement</Link></p>}
    </div>
  </>;
}
