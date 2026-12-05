-- Empreintes de toutes les tables applicatives, uniquement dans les bases jetables.
with data as (
 select 'services' as name, to_jsonb(t)::text as row_json from services t
 union all select 'quotes', to_jsonb(t)::text from quotes t
 union all select 'users', to_jsonb(t)::text from users t
 union all select 'audit', to_jsonb(t)::text from audit t
 union all select 'directory_entries', to_jsonb(t)::text from directory_entries t
 union all select 'partner_applications', to_jsonb(t)::text from partner_applications t
 union all select 'sessions', to_jsonb(t)::text from sessions t
 union all select 'limits', to_jsonb(t)::text from limits t
),
required(name) as (values ('services'),('quotes'),('users'),('audit'),('directory_entries'),('partner_applications'),('sessions'),('limits'))
select required.name, count(data.row_json), md5(coalesce(string_agg(md5(data.row_json), '' order by md5(data.row_json)), ''))
from required left join data using (name)
group by required.name
order by required.name;
select schemaname, sequencename, last_value from pg_sequences where schemaname='public' order by sequencename;
