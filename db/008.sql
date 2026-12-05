create table if not exists site_media (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  alt text not null default '' check (char_length(alt) <= 180),
  image bytea not null check (octet_length(image) between 1 and 2000000),
  created_at timestamptz not null default now()
);

create table if not exists site_media_placements (
  slot text primary key,
  mode text not null check (mode in ('custom', 'hidden')),
  media_id uuid references site_media(id),
  check ((mode = 'custom') = (media_id is not null))
);

create index if not exists site_media_placements_asset on site_media_placements(media_id);

create table if not exists site_content (
  id integer primary key check (id = 1),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
