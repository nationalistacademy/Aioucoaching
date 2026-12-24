-- Rollback for cms/supabase/migrations/20261220000000_documents.sql
-- Drops only the objects created by that migration. Earlier CMS tables
-- (people, profiles, sessions, etc.) and audit rows are not touched.
-- Use only after explicit owner approval if the migration has been applied.
begin;

drop table if exists public.documents cascade;
drop function if exists private.fn_documents_before_write();

commit;
