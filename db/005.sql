alter table quotes add column if not exists privacy_notice_version text;
-- Existing records are deliberately left without an asserted notice version.
