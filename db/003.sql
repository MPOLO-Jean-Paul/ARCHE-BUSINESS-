alter table users add column if not exists otp_cipher text;
alter table users add column if not exists otp_last_step bigint not null default -1;
