import { notFound, redirect } from "next/navigation";
import { AdminHeading } from "@/components/admin-heading";
import { ReviewsAdmin } from "@/components/reviews-admin";
import { current } from "@/lib/auth";
import { reviewOverview } from "@/lib/reviews";

export const dynamic = "force-dynamic";
export const metadata = { title: "Modérer les témoignages", robots: { index: false, follow: false } };
export default async function Page() {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin" || !user.mfa) notFound();
  const overview = await reviewOverview();
  return <section className="shell section">
    <AdminHeading eyebrow="Vitrine" title="Témoignages" text="Examinez tous les avis reçus et choisissez lesquels afficher à l’accueil."/>
    <ReviewsAdmin {...overview}/>
  </section>;
}
