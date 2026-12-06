export const channels = ["site", "whatsapp"] as const;
export type RequestChannel = (typeof channels)[number];
export function requestChannelLabel(source: string, received = false) {
  return source === "whatsapp" ? received ? "WhatsApp confirmé" : "Préparée pour WhatsApp" : "Formulaire du site";
}
