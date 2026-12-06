import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { PRIVACY_VERSION } from "./privacy";
import { publicOrigin } from "./seo";

type Executor = Pick<ReturnType<typeof db>, "execute">;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function subscribe(email: string) {
  const origin = publicOrigin();
  if (!origin) throw Error("Origine non configurée.");
  const token = randomBytes(32).toString("base64url");
  const digest = hash(token);
  const link = new URL(`/actualites/abonnement?confirmer=${token}`, origin);
  return db().transaction(async transaction => {
    // Reuse the pending attempt until expiration to avoid repeated confirmation messages.
    const [subscriber] = await transaction.execute(sql`
      insert into news_subscribers(email,notice_version,confirm_hash,confirm_expires_at)
      values(${email},${PRIVACY_VERSION},${digest},now()+interval '2 days')
      on conflict(email) do update set
        notice_version=excluded.notice_version, confirm_hash=excluded.confirm_hash, confirm_expires_at=excluded.confirm_expires_at,
        confirmed_at=null, unsubscribed_at=null, unsubscribe_token=gen_random_uuid()
      where news_subscribers.unsubscribed_at is not null or
        (news_subscribers.confirmed_at is null and coalesce(news_subscribers.confirm_expires_at,now())<=now())
      returning id`);
    if (!subscriber) return null;
    await transaction.execute(sql`update mail_outbox set status='cancelled' where subscriber_id=${subscriber.id} and kind='confirmation' and status in ('pending','failed')`);
    const [message] = await transaction.execute(sql`insert into mail_outbox(message_key,kind,recipient,subject,body,subscriber_id)
      values(${`confirm:${digest}`},'confirmation',${email},'Confirmez votre abonnement à Arche Business',
      ${`Pour recevoir les annonces d’Arche Business, confirmez votre abonnement sous deux jours.\n\n${link}\n\nSi vous n’avez rien demandé, ignorez ce message.`},${subscriber.id}) returning id`);
    return String(message.id);
  });
}

export async function confirmSubscription(token: string) {
  const rows = await db().execute(sql`update news_subscribers set confirmed_at=now(),confirm_hash=null,confirm_expires_at=null
    where confirm_hash=${hash(token)} and confirm_expires_at>now() and confirmed_at is null and unsubscribed_at is null returning id`);
  return rows.length > 0;
}

export async function unsubscribe(token: string) {
  await db().transaction(async transaction => {
    const [row] = await transaction.execute(sql`update news_subscribers
      set unsubscribed_at=now(),confirm_hash=null,confirm_expires_at=null where unsubscribe_token=${token} and unsubscribed_at is null returning id`);
    if (row) await transaction.execute(sql`update mail_outbox set status='cancelled'
      where subscriber_id=${row.id} and status in ('pending','failed')`);
  });
}

export async function queuePublication(transaction: Executor, post: { id: string; title: string; description: string }) {
  const origin = publicOrigin();
  if (!origin) throw Error("Origine non configurée.");
  const link = new URL(`/actualites/${post.id}`, origin);
  const stop = new URL("/actualites/abonnement", origin);
  const message = `${post.description.slice(0, 420)}${post.description.length > 420 ? "…" : ""}\n\nLire la publication ${link}\n\nSe désabonner ${stop}?desabonner=`;
  const queued = await transaction.execute(sql`insert into mail_outbox(message_key,kind,recipient,subject,body,subscriber_id,news_id)
    select 'publication:'||${post.id}||':'||s.id,'publication',s.email,${post.title},${message}||s.unsubscribe_token,s.id,${post.id}
    from news_subscribers s where s.confirmed_at is not null and s.unsubscribed_at is null
    on conflict(message_key) do nothing returning id`);
  return queued.length;
}
