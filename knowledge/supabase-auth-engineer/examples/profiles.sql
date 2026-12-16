-- Hookline profiles table, roles and row level security.
-- Target: Supabase Postgres (auth.users and auth.uid() exist there).
-- Locally it runs against stub-auth.sql via run-profiles-test.sh.
-- Sources (read 2026-12-16):
--   https://supabase.com/docs/guides/database/postgres/row-level-security
--   https://supabase.com/docs/guides/auth/managing-user-data

-- 1. Table. One row per auth user; deleting the user deletes the row.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'user' check (role in ('user', 'super_admin')),
  created_at timestamptz not null default now()
);

-- 2. RLS on, then take back the default grants and give back only SELECT.
--    (Policies don't revoke grants; a missing grant fails with 42501.)
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- 3. One policy: a signed-in user reads only their own row.
--    No INSERT, UPDATE or DELETE policy exists, on purpose.
create policy "profiles: read own row"
  on public.profiles for select
  to authenticated
  using ( (select auth.uid()) = id );

-- 4. Rows are created only by this trigger when Supabase Auth adds a user.
--    security definer + empty search_path + schema-qualified names
--    (otherwise sign-ups fail with "Database error saving new user").
--    It never reads raw_user_meta_data: that is user-editable.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. Defence in depth (Hookline choice, not from the Supabase docs):
--    even a role that has UPDATE (for example service_role, which Hookline
--    never uses) cannot change `role`. Only the database owner `postgres`
--    (the SQL editor) can. Not security definer, so current_user is the caller.
create function public.profiles_guard_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'role can only be changed by the project owner'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.profiles_guard_role();

-- 6. Promoting the lead (run by hand in the Supabase SQL editor, never in code):
--   update public.profiles set role = 'super_admin'
--   where id = (select id from auth.users where email = 'LEAD_EMAIL_HERE');
