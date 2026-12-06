import { ContactOptions } from "./contact-options";

export function WhatsAppFollowUp({ reference, kind }: { reference: string; kind: "devis" | "commande" | "partenariat" }) {
  const labels = { devis: "de devis", commande: "de commande", partenariat: "de partenariat" };
  const message = `Bonjour Arche Business, je vous contacte au sujet de ma demande ${labels[kind]} enregistrée sur le site. Référence ${reference}.`;
  return <div className="communication-stack">
    <div className="card success-card" role="status"><h2>Demande préparée pour WhatsApp</h2><p>Votre référence <strong>{reference}</strong></p>
      <p>Ce numéro permet à notre équipe de retrouver votre demande. Choisissez un contact puis envoyez le message depuis WhatsApp.</p></div>
    <ContactOptions message={message} compact/>
  </div>;
}
