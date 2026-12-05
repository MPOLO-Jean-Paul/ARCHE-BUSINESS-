import { current } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { adminServices } from "@/lib/db";
import { AdminHeading } from "@/components/admin-heading";
import { AdminServices } from "@/components/admin-services";
import { ArrowUpRight } from "@/components/ui/icons";
import Link from "next/link";

export const metadata = { title: "Prestations et tarifs", robots: { index: false, follow: false } };

export default async function Page() {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin") notFound();
  const services = await adminServices();
  return <section className="shell section">
    <AdminHeading eyebrow="Catalogue" title="Prestations et tarifs" text="Gérez le catalogue, les tarifs, les pictogrammes et les prestations mises en avant." actions={<Link href="/tarifs" className="btn secondary">Voir les tarifs publics <ArrowUpRight size={17} /></Link>} />
    <AdminServices services={services} />
  </section>;
}
