import { publicOrigin } from "@/lib/seo";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminHeading } from "@/components/admin-heading";
import { AdminContent } from "@/components/admin-content";
import { ArrowUpRight } from "@/components/ui/icons";
import { current } from "@/lib/auth";
import { websiteContent } from "@/lib/site-content";

export const metadata = { title: "Contenu du site", robots: { index: false, follow: false } };

export default async function Page() {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin") notFound();
  const { content, revision } = await websiteContent();
  return <section className="shell section">
    <AdminHeading eyebrow="Vitrine" title="Contenu du site" text="Modifiez la présentation, les coordonnées publiques et la FAQ." actions={<a className="btn secondary" href={publicOrigin()??"/"}>Voir l’accueil <ArrowUpRight size={17} /></a>} />
    <AdminContent content={content} revision={revision} />
  </section>;
}
