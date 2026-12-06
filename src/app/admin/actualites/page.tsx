import { notFound, redirect } from "next/navigation";
import { AdminHeading } from "@/components/admin-heading";
import { NewsAdmin } from "@/components/news-admin";
import { current } from "@/lib/auth";
import { mailAvailable } from "@/lib/mail";
import { adminNews } from "@/lib/news";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gérer les actualités", robots: { index: false, follow: false } };
export default async function Page() {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin" || !user.mfa) notFound();
  return <section className="shell section">
    <AdminHeading eyebrow="Vitrine" title="Actualités" text="Créez une annonce, ajoutez un média et choisissez quand la publier."/>
    <NewsAdmin posts={await adminNews()} canNotify={mailAvailable()}/>
  </section>;
}
