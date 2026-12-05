import { notFound, redirect } from "next/navigation";
import { AdminHeading } from "@/components/admin-heading";
import { AdminMedia } from "@/components/admin-media";
import { current } from "@/lib/auth";
import { adminServices } from "@/lib/db";
import { mediaAt, mediaLibrary, siteImages } from "@/lib/site-media";
import { fixedMediaSlots, isMediaSlot } from "@/lib/site-media-types";

export const metadata = { title: "Médiathèque", robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ emplacement?: string }> }) {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin") notFound();
  const [{ assets, placements }, images, services] = await Promise.all([mediaLibrary(), siteImages(), adminServices()]);
  const slots = [...fixedMediaSlots, ...services.map(service => ({ key: `service-${service.id}`, label: `Prestation · ${service.name}${service.active ? "" : " (archivée)"}` })).filter(slot => isMediaSlot(slot.key))];
  // Draft artwork is visible through the authenticated media route, including for archived services.
  const previews = Object.fromEntries(slots.map(slot => {
    const image = mediaAt(images, slot.key);
    const asset = placements.find(item => item.slot === slot.key)?.mediaId;
    return [slot.key, image && asset ? { ...image, src: `/api/admin/media/${asset}` } : image];
  }));
  const { emplacement } = await searchParams;
  return <section className="shell section">
    <AdminHeading eyebrow="Vitrine" title="Médiathèque" text="Ajoutez, remplacez ou retirez les photos, logos et illustrations du site." />
    <AdminMedia key={emplacement ?? "media"} initialSlot={emplacement} assets={assets} placements={placements} slots={slots} images={previews} defaults={Object.fromEntries(slots.map(slot => [slot.key, mediaAt({}, slot.key)]))} />
  </section>;
}
