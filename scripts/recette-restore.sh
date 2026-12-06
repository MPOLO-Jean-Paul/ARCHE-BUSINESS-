#!/usr/bin/env bash
set -euo pipefail
umask 077

container=${1:?Identifiant du conteneur PostgreSQL 16 de la recette requis.}
source_db=arche_recette_source
restore_db=arche_recette_restauree
image=$(docker inspect --format '{{.Config.Image}}' "$container")
[[ "$image" == postgres:16 ]] || { echo 'Le conteneur dédié doit utiliser postgres:16.' >&2; exit 1; }

workspace=$(mktemp -d)
trap 'rm -rf -- "$workspace"' EXIT
mkdir -m 700 "$workspace/gnupg"
openssl rand -base64 48 > "$workspace/phrase"
psql_db() { docker exec -i "$container" psql -X -q -v ON_ERROR_STOP=1 -U arche -d "$1" "${@:2}"; }

# Ce script n’accepte que les noms de bases dédiés à la recette.
psql_db "$source_db" <<'SQL'
insert into users(id,email,password_hash,role) values('00000000-0000-4000-8000-000000000016','restauration@example.test','empreinte-fictive','admin');
insert into quotes(id,request_key,reference,service_id,data,privacy_notice_version)
values('00000000-0000-4000-8000-000000000017','00000000-0000-4000-8000-000000000018','AB-FICTIF-RESTORE','cargo','{"name":"Personne fictive","weight":35}'::jsonb,'2026-12-03');
insert into directory_entries(name,kind,subtitle,description,published) values('Organisation fictive','partner','Secteur fictif','Donnée de restauration fictive.',false);
insert into site_media(id,name,alt,image) values('00000000-0000-4000-8000-000000000019','Image fictive','Donnée binaire de test',decode('112233445566','hex'));
insert into site_media_placements(slot,mode,media_id) values('accueil','custom','00000000-0000-4000-8000-000000000019');
insert into site_content(id,data) values(1,'{"heroTitle":"Titre fictif de restauration"}'::jsonb);
insert into news_posts(id,title,description,media,media_type,media_alt)
 values('00000000-0000-4000-8000-000000000020','Actualité fictive','Description de restauration fictive.',decode('11223344','hex'),'image/webp','Média binaire de recette');
insert into news_subscribers(id,email,notice_version,confirmed_at)
 values('00000000-0000-4000-8000-000000000021','abonnement-restauration@example.test','2026-12-03',now());
insert into mail_outbox(message_key,kind,recipient,subject,body,subscriber_id,news_id)
 values('publication:fictive','publication','abonnement-restauration@example.test','Annonce fictive','Message de restauration fictif.',
 '00000000-0000-4000-8000-000000000021','00000000-0000-4000-8000-000000000020');
insert into reviews(request_key,display_name,rating,comment,notice_version)
 values('00000000-0000-4000-8000-000000000022','Avis fictif',1,'Avis de restauration fictif.','2026-12-03');
insert into audit(actor,action,entity,volume) values('00000000-0000-4000-8000-000000000016','export de recette','devis',1);
SQL

# La sauvegarde intermédiaire est chiffrée avant toute écriture sur disque.
docker exec "$container" pg_dump -U arche -Fc --no-owner --no-privileges "$source_db" |
  gpg --homedir "$workspace/gnupg" --batch --quiet --pinentry-mode loopback --passphrase-file "$workspace/phrase" \
    --symmetric --cipher-algo AES256 --output "$workspace/recette.dump.gpg"
docker exec "$container" createdb -U arche -T template0 "$restore_db"
gpg --homedir "$workspace/gnupg" --batch --quiet --pinentry-mode loopback --passphrase-file "$workspace/phrase" \
  --decrypt "$workspace/recette.dump.gpg" |
  docker exec -i "$container" pg_restore -U arche --exit-on-error --single-transaction --no-owner --no-privileges -d "$restore_db"

for database in "$source_db" "$restore_db"; do
  docker exec "$container" pg_dump -U arche --schema-only --no-owner --no-privileges "$database" |
    sed -E '/^\\(un)?restrict /d' > "$workspace/$database.schema"
  psql_db "$database" -At <<'SQL' > "$workspace/$database.tables"
select format('select %L, count(*), md5(coalesce(string_agg(to_jsonb(t)::text, E''\n'' order by to_jsonb(t)::text collate "C"),'''')) from %I.%I t;', tablename, schemaname, tablename)
from pg_tables where schemaname='public' order by tablename collate "C" \gexec
select 'sequence:' || sequencename, coalesce(last_value::text,'initial') from pg_sequences where schemaname='public' order by sequencename collate "C";
SQL
done

diff -u "$workspace/$source_db.schema" "$workspace/$restore_db.schema"
diff -u "$workspace/$source_db.tables" "$workspace/$restore_db.tables"
psql_db "$restore_db" -Atc "select version();"
printf '%s\n' 'Schéma identique. Volumes, empreintes de contenu et états des séquences identiques.'
cat "$workspace/$restore_db.tables"
