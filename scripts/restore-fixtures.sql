-- Données fictives, à utiliser dans la base de CI jetable uniquement.
begin;
insert into directory_entries(id,kind,name,partnership_started_on,image)
values('f0000000-0000-4000-8000-000000000001','partner','Partenaire restauration CI','2026-01-02',decode('a1b2c3','hex'));
insert into partner_applications(request_key,organization,contact_name,email,phone,sector,message,privacy_notice_version,status,partner_id)
values('f0000000-0000-4000-8000-000000000002','Partenaire restauration CI','Contact CI','restore@example.test','+243999000002','Test','Données fictives de restauration','ci','approved','f0000000-0000-4000-8000-000000000001');
commit;
