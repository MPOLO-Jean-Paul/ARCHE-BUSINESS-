import { z } from "zod";
import { address, contacts, digits } from "./catalog";
import { officeLocation } from "./location";

const phone = z.string().trim().regex(/^\+[1-9][0-9 ()-]+$/).refine(number => {
  const length = digits(number).length;
  return length >= 8 && length <= 15;
});

export const websiteContentSchema = z.object({
  heroTitle: z.string().trim().min(2).max(50),
  heroAccent: z.string().trim().min(2).max(50),
  heroDescription: z.string().trim().min(2).max(550),
  aboutDescription: z.string().trim().min(2).max(600),
  mission: z.string().trim().min(2).max(1200),
  missionDetail: z.string().trim().max(1600),
  contactDescription: z.string().trim().max(500),
  address: z.string().trim().min(2).max(250),
  hours: z.string().trim().max(160),
  phones: z.array(phone).max(8).refine(numbers => new Set(numbers.map(digits)).size === numbers.length, "Numéros dupliqués"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  footerTitle: z.string().trim().min(2).max(100),
  footerDescription: z.string().trim().max(400),
  faq: z.array(z.object({
    id: z.string().min(1).max(36),
    question: z.string().trim().min(2).max(180),
    answer: z.string().trim().min(2).max(1600),
  })).max(15).refine(items => new Set(items.map(item => item.id)).size === items.length),
});

export type WebsiteContent = z.infer<typeof websiteContentSchema>;
export type SiteContact = Pick<WebsiteContent, "address" | "hours" | "phones" | "latitude" | "longitude">;

export const defaultContent: WebsiteContent = {
  heroTitle: "Le transport international,",
  heroAccent: "à votre portée.",
  heroDescription: "Vous préparez un envoi vers ou depuis Lubumbashi\u00a0? Notre équipe vous aide à choisir entre le fret aérien, le fret maritime et le cargo.",
  aboutDescription: "Basée à Lubumbashi, Arche Business propose des solutions de fret international et d’accompagnement logistique pour les particuliers, commerçants et entreprises.",
  mission: "Faciliter le transport international de marchandises en proposant des solutions fiables, rapides et sécurisées, adaptées aux besoins des particuliers et des entreprises.",
  missionDetail: "Nous souhaitons simplifier chaque étape de l’expédition, depuis le choix du mode de transport jusqu’à la confirmation des conditions et des modalités de retrait. Notre ambition est de rendre les échanges commerciaux plus accessibles, avec un accompagnement clair et attentif.",
  contactDescription: "Choisissez librement l’un de nos contacts WhatsApp ou appelez-nous.",
  address,
  hours: "Ouvrable du lundi au samedi.",
  phones: contacts,
  ...officeLocation,
  footerTitle: "Préparez votre expédition.",
  footerDescription: "Notre équipe à Lubumbashi vous accompagne dans votre choix de transport.",
  faq: [
    { id: "tarifs", question: "Les tarifs affichés sont-ils définitifs ?", answer: "Ils sont indicatifs. Le montant final dépend des caractéristiques de la marchandise, de la disponibilité et des conditions confirmées par Arche Business." },
    { id: "devis", question: "Quelles informations préparer pour un devis ?", answer: "La prestation souhaitée, les villes d’origine et de destination, la description de la marchandise, le poids, la quantité ou les dimensions." },
    { id: "contact", question: "Comment contacter Arche Business ?", answer: "La page Contact vous permet de choisir un contact WhatsApp ou de téléphoner." },
    { id: "confidentialite", question: "Comment mes informations sont-elles protégées ?", answer: "Consultez le centre de confidentialité pour connaître les données demandées, les préférences de cookies et les mesures de sécurité." },
  ],
};
