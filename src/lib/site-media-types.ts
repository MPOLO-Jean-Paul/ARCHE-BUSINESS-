export const fixedMediaSlots = [
  { key: "accueil", label: "Accueil · image principale" },
  { key: "connexion", label: "Connexion administrateur · illustration" },
  { key: "logo-clair", label: "Logo · thème clair" },
  { key: "logo-sombre", label: "Logo · thème sombre" },
  { key: "icone", label: "Icône de l’onglet" },
  { key: "avatar-1", label: "Accueil · avatar 1" },
  { key: "avatar-2", label: "Accueil · avatar 2" },
  { key: "avatar-3", label: "Accueil · avatar 3" },
] as const;

export const serviceSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isMediaSlot(value: string) {
  return fixedMediaSlots.some(slot => slot.key === value) ||
    (value.startsWith("service-") && value.length <= 58 && serviceSlugPattern.test(value.slice(8)));
}

export type MediaAsset = { id: string; name: string; alt: string };
export type MediaPlacement = { slot: string; mode: "custom" | "hidden"; mediaId: string | null };
export type SiteImage = { src: string; alt: string; uploaded?: boolean; illustration?: boolean };
export type SiteImageMap = Record<string, SiteImage | null | undefined>;
