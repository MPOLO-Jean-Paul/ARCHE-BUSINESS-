import Link from "next/link";
import { Mail } from "./ui/icons";
import { WhatsApp } from "./ui/whatsapp";

import type { RequestChannel } from "@/lib/request-channels";
export function RequestChannels({ selected, enabled, path, query }: {
  selected: RequestChannel; enabled: boolean; path: string; query: string;
}) {
  function link(channel: RequestChannel) {
    const params = new URLSearchParams(query);
    params.set("canal", channel);
    return `${path}?${params}`;
  }
  return <nav className="request-channels" aria-label="Canal de demande">
    {enabled
      ? <Link className="request-channel" href={link("site")} aria-current={selected === "site" ? "page" : undefined}>
          <Mail size={21}/><span><strong>Envoyer sur le site</strong><small>Réponse par e-mail</small></span>
        </Link>
      : <div className="request-channel" aria-disabled="true">
          <Mail size={21}/><span><strong>Formulaire du site</strong><small>Indisponible en mode aperçu</small></span>
        </div>}
    <Link className="request-channel" href={link("whatsapp")} aria-current={selected === "whatsapp" ? "page" : undefined}>
      <WhatsApp size={21}/><span><strong>Passer par WhatsApp</strong><small>{enabled ? "Créez une référence, puis envoyez le message" : "Préparez votre message"}</small></span>
    </Link>
  </nav>;
}
