export const mailKinds = ["devis", "commande", "partenariat"] as const;
export type MailKind = (typeof mailKinds)[number];
export type MailTemplate = { kind: MailKind; enabled: boolean; subject: string; body: string };
export const mailKindLabels: Record<MailKind, string> = {
  devis: "Demande de devis",
  commande: "Demande de commande",
  partenariat: "Demande de partenariat",
};
