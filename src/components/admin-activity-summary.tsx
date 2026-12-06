import Link from "next/link";
import { ArrowRight, ClipboardList, Mail, MessageCircle, Newspaper, RatingStar, Users } from "./ui/icons";

type Total = { label: string; value: unknown; href: string; Icon: typeof Mail };
function Summary({ title, items }: { title: string; items: Total[] }) {
  return <section className="admin-panel admin-organization">
    <div className="admin-panel-heading"><h2>{title}</h2></div>
    <div className="admin-quick-grid">{items.map(({ label, value, href, Icon }) => <Link key={label} href={href}>
      <Icon size={20}/><div><strong>{Number(value ?? 0).toLocaleString("fr-CD")}</strong><span>{label}</span></div><ArrowRight size={16}/>
    </Link>)}</div>
  </section>;
}

export function AdminActivitySummary({ channels, organization }: { channels: Record<string, unknown>; organization?: Record<string, unknown> }) {
  return <div className="communication-stack admin-activity-summary">
    <Summary title="Demandes par canal" items={[
      { label: "Formulaires du site", value: channels.website, href: "/admin/demandes?channel=site", Icon: Mail },
      { label: "Demandes WhatsApp", value: channels.whatsapp, href: "/admin/demandes?channel=whatsapp", Icon: MessageCircle },
      { label: "WhatsApp à confirmer", value: channels.whatsapp_pending, href: "/admin/demandes?channel=whatsapp", Icon: MessageCircle },
      { label: "Demandes de commande", value: channels.orders, href: "/admin/demandes?kind=commande", Icon: ClipboardList },
    ]}/>
    {organization && <Summary title="Adhésions et communication" items={[
      { label: "Adhésions WhatsApp à confirmer", value: organization.partner_whatsapp, href: "/admin/annuaire#adhesions", Icon: MessageCircle },
      { label: "Actualités publiées", value: organization.published_news, href: "/admin/actualites", Icon: Newspaper },
      { label: "Actualités en brouillon", value: organization.draft_news, href: "/admin/actualites", Icon: Newspaper },
      { label: "Avis à modérer", value: organization.reviews_pending, href: "/admin/temoignages", Icon: RatingStar },
      { label: "Abonnés confirmés", value: organization.subscribers, href: "/admin/reponses", Icon: Users },
      { label: "E-mails à traiter", value: organization.mail_pending, href: "/admin/reponses", Icon: Mail },
      { label: "E-mails en échec ou à vérifier", value: organization.mail_problem, href: "/admin/reponses", Icon: Mail },
    ]}/>}
  </div>;
}
