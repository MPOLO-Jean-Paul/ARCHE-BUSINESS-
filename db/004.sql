-- Repair JSON strings containing serialized objects; preserve their values.
update services set data=(data #>> '{}')::jsonb where jsonb_typeof(data)='string';
update quotes set data=(data #>> '{}')::jsonb where jsonb_typeof(data)='string';
do $$ begin
  if not exists(select 1 from pg_constraint where conname='services_data_object' and conrelid='services'::regclass) then
    alter table services add constraint services_data_object check(jsonb_typeof(data)='object');
  end if;
  if not exists(select 1 from pg_constraint where conname='quotes_data_object' and conrelid='quotes'::regclass) then
    alter table quotes add constraint quotes_data_object check(jsonb_typeof(data)='object');
  end if;
end $$;
