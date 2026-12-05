-- PostgreSQL jetable uniquement, jamais de connexion de production.
\set ON_ERROR_STOP on
do $$ begin if current_database() <> 'arche_test' then raise exception 'Base non autorisée'; end if; end $$;
begin;
insert into users(id,email,password_hash,role) values
('f0000000-0000-4000-8000-000000000010','restore-admin@example.test','fixture-not-a-password-hash','admin'),
('f0000000-0000-4000-8000-000000000011','restore-agent@example.test','fixture-not-a-password-hash','agent');
insert into quotes(id,reference,request_key,service_id,data,agent_id,privacy_notice_version)
values('f0000000-0000-4000-8000-000000000012','AB-FICTIVE-RESTORE','f0000000-0000-4000-8000-000000000013','cargo','{"name":"Client fictif","weight":35}'::jsonb,'f0000000-0000-4000-8000-000000000011','ci');
insert into sessions(id,user_id,expires_at) values('f0000000-0000-4000-8000-000000000014','f0000000-0000-4000-8000-000000000010','2030-01-01T00:00:00Z');
insert into audit(actor,action,entity) values('f0000000-0000-4000-8000-000000000010','restore-ci','fictif');
insert into limits(key,window_start,hits) values('restore-ci','2026-01-01T00:00:00Z',2);
insert into directory_entries(id,kind,name,partnership_started_on,image)
values('f0000000-0000-4000-8000-000000000001','partner','Partenaire restauration CI','2026-01-02',decode('a1b2c3','hex'));
insert into partner_applications(request_key,organization,contact_name,email,phone,sector,message,privacy_notice_version,status,partner_id)
values('f0000000-0000-4000-8000-000000000002','Partenaire restauration CI','Contact CI','restore@example.test','+243999000002','Test','Données fictives de restauration','ci','approved','f0000000-0000-4000-8000-000000000001');
commit;
