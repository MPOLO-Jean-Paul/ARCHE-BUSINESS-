create table if not exists news_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 140),
  description text not null check (char_length(description) between 10 and 6000),
  media bytea,
  media_type text check (media_type in ('image/webp', 'video/mp4', 'video/webm')),
  media_alt text not null default '' check (char_length(media_alt) <= 180),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((media is null) = (media_type is null)),
  check (media is null or octet_length(media) between 1 and 8000000)
);
create index if not exists news_published_idx on news_posts(published_at desc, id) where published_at is not null;

create table if not exists news_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  notice_version text not null,
  confirm_hash text unique,
  confirm_expires_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  check ((confirm_hash is null) = (confirm_expires_at is null))
);

create table if not exists mail_templates (
  kind text primary key check (kind in ('devis', 'commande', 'partenariat')),
  enabled boolean not null default true,
  subject text not null check (char_length(subject) between 1 and 160),
  body text not null check (char_length(body) between 1 and 3000)
);
insert into mail_templates(kind, subject, body) values
('devis', 'Votre demande de devis · {{reference}}', E'Bonjour,\nVotre demande de devis a bien été reçue. Notre équipe vous répondra par e-mail.\nArche Business'),
('commande', 'Votre demande de commande · {{reference}}', E'Bonjour,\nNous avons reçu votre demande de commande. Notre équipe vous répondra par e-mail pour confirmer les conditions.\nArche Business'),
('partenariat', 'Votre demande de partenariat · {{reference}}', E'Bonjour,\nNous avons reçu votre demande de partenariat. Notre équipe vous répondra par e-mail après examen.\nArche Business')
on conflict (kind) do nothing;

create table if not exists mail_outbox (
  id uuid primary key default gen_random_uuid(),
  message_key text not null unique,
  kind text not null check (kind in ('accuse', 'alerte', 'reponse', 'confirmation', 'publication')),
  recipient text not null,
  subject text not null,
  body text not null,
  quote_id uuid references quotes(id) on delete cascade,
  application_id uuid references partner_applications(id) on delete cascade,
  subscriber_id uuid references news_subscribers(id) on delete cascade,
  news_id uuid references news_posts(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'cancelled', 'review')),
  attempts integer not null default 0 check (attempts >= 0),
  created_at timestamptz not null default now(),
  attempted_at timestamptz,
  sent_at timestamptz
);
create index if not exists mail_outbox_queue_idx on mail_outbox(status, created_at, id);
create index if not exists mail_outbox_quote_idx on mail_outbox(quote_id) where quote_id is not null;
create index if not exists mail_outbox_application_idx on mail_outbox(application_id) where application_id is not null;
create index if not exists mail_outbox_subscriber_idx on mail_outbox(subscriber_id) where subscriber_id is not null;
create index if not exists mail_outbox_news_idx on mail_outbox(news_id) where news_id is not null;

alter table quotes add column if not exists source text not null default 'site' check (source in ('site','whatsapp'));
alter table quotes add column if not exists whatsapp_received_at timestamptz;
alter table partner_applications add column if not exists source text not null default 'site' check (source in ('site','whatsapp'));
alter table partner_applications add column if not exists whatsapp_received_at timestamptz;

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  request_key uuid not null unique,
  display_name text not null check (char_length(display_name) between 2 and 80),
  rating integer not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 10 and 1200),
  notice_version text not null,
  status text not null default 'pending' check (status in ('pending','published','hidden')),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  check ((status = 'published') = (published_at is not null))
);
create index if not exists reviews_visibility_idx on reviews(status,published_at desc,created_at desc,id);
