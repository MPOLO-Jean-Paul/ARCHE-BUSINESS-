create table if not exists sessions(id uuid primary key, user_id uuid not null references users(id),expires_at timestamptz not null);
create index if not exists sessions_user_idx on sessions(user_id);
create index if not exists quotes_agent_status_idx on quotes(agent_id,status,created_at);
create index if not exists quotes_created_idx on quotes(created_at);
