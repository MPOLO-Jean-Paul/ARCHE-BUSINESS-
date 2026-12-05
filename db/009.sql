alter table sessions add column if not exists mfa_at timestamptz;
alter table audit add column if not exists volume integer check (volume >= 0);

create table if not exists agent_mfa_enrollments (
  user_id uuid primary key references users(id),
  code_hash text not null check (length(code_hash) = 64),
  expires_at timestamptz not null
);
