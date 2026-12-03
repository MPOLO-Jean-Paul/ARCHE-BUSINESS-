create table if not exists directory_entries(
 id uuid primary key default gen_random_uuid(), kind text not null check(kind in ('member','partner')),
 name text not null check(length(name) between 2 and 120), subtitle text not null default '',
 description text not null default '', website text not null default '', position integer not null default 0,
 published boolean not null default false, image bytea, updated_at timestamptz not null default now(),
 created_at timestamptz not null default now());
create index if not exists directory_public_idx on directory_entries(kind,published,position,name);
create table if not exists partner_applications(
 id uuid primary key default gen_random_uuid(), request_key uuid not null unique,
 organization text not null, contact_name text not null, email text not null, phone text not null,
 sector text not null, message text not null, privacy_notice_version text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 partner_id uuid references directory_entries(id) on delete set null,
 created_at timestamptz not null default now(), reviewed_at timestamptz);
create index if not exists partner_applications_status_idx on partner_applications(status,created_at);
