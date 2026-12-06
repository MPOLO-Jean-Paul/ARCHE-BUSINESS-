import { notFound, redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { AdminHeading } from "@/components/admin-heading";
import { MailAdmin } from "@/components/mail-admin";
import { current } from "@/lib/auth";
import { db } from "@/lib/db";
import { mailAvailable, mailTemplates, mailTestAvailable } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const metadata = { title: "Courrier et réponses automatiques", robots: { index: false, follow: false } };
export default async function Page() {
  const user = await current();
  if (!user) redirect("/admin");
  if (user.role !== "admin" || !user.mfa) notFound();
  const [templates, queue, [subscribers]] = await Promise.all([
    mailTemplates(), db().execute(sql`select status,count(*)::int as total from mail_outbox group by status`),
    db().execute(sql`select count(*)::int as total from news_subscribers where confirmed_at is not null and unsubscribed_at is null`),
  ]);
  return <section className="shell section">
    <AdminHeading eyebrow="Communication" title="Courrier et réponses automatiques" text="Personnalisez les accusés de réception et suivez les e-mails en attente."/>
    <MailAdmin templates={templates} ready={mailAvailable()} testReady={mailTestAvailable()} alerts={Boolean(process.env.MAIL_ADMIN_NOTIFY_TO)} subscribers={Number(subscribers?.total ?? 0)}
      totals={Object.fromEntries(queue.map(row => [String(row.status), Number(row.total)]))}/>
  </section>;
}
