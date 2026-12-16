-- Minimal stand-in for Supabase's auth schema and API roles, for local tests only.
-- Not Supabase's real definitions (those are unverified here); just enough
-- for profiles.sql: auth.users, auth.uid() from request.jwt.claims, roles.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant anon, authenticated, service_role to postgres;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table auth.users (
  id                 uuid primary key,
  email              text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);

create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- Mimic Supabase's default grants on new public tables (RLS doc: "a new
-- table in public starts with every privilege already granted"), so the
-- test proves profiles.sql takes them back.
alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
