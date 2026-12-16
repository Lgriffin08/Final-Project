-- Assertions for profiles.sql. Each check prints "PASS ..." or raises (and psql stops).
\set A '''aaaaaaaa-0000-4000-8000-00000000000a'''
\set B '''bbbbbbbb-0000-4000-8000-00000000000b'''
\set claimsA '''{"sub":"aaaaaaaa-0000-4000-8000-00000000000a","role":"authenticated","aud":"authenticated"}'''
\set claimsB '''{"sub":"bbbbbbbb-0000-4000-8000-00000000000b","role":"authenticated","aud":"authenticated"}'''

-- Supabase Auth inserts users (as its own admin role). A tries to self-promote via metadata.
insert into auth.users (id, email, raw_user_meta_data) values
  (:A, 'a@example.test', '{"role":"super_admin"}'),
  (:B, 'b@example.test', '{}');

do $$ declare n int; r text;
begin
  select count(*) into n from public.profiles where role = 'user';
  if n <> 2 then raise exception 'FAIL trigger: expected 2 user profiles, got %', n; end if;
  select role into r from public.profiles where id = 'aaaaaaaa-0000-4000-8000-00000000000a';
  if r <> 'user' then raise exception 'FAIL metadata: role is %', r; end if;
  raise notice 'PASS 1 trigger created both profiles with role user (user_metadata role ignored)';
end $$;

-- ---------- as user A ----------
set role authenticated;
select set_config('request.jwt.claims', :claimsA, false);

do $$ declare n int; me uuid;
begin
  select count(*), min(id::text)::uuid into n, me from public.profiles;
  if n <> 1 or me <> 'aaaaaaaa-0000-4000-8000-00000000000a' then
    raise exception 'FAIL A sees % rows', n; end if;
  raise notice 'PASS 2 A reads only their own row';
end $$;

do $$ begin
  update public.profiles set role = 'super_admin' where id = auth.uid();
  raise exception 'FAIL A updated role';
exception when insufficient_privilege then raise notice 'PASS 3 A cannot update role (42501)';
end $$;

do $$ begin
  insert into public.profiles (id, role) values (gen_random_uuid(), 'super_admin');
  raise exception 'FAIL A inserted';
exception when insufficient_privilege then raise notice 'PASS 4 A cannot insert (42501)';
end $$;

do $$ begin
  delete from public.profiles where id = auth.uid();
  raise exception 'FAIL A deleted';
exception when insufficient_privilege then raise notice 'PASS 5 A cannot delete (42501)';
end $$;

do $$ begin
  truncate public.profiles;
  raise exception 'FAIL A truncated';
exception when insufficient_privilege then raise notice 'PASS 6 A cannot truncate (42501)';
end $$;

do $$ begin
  perform public.handle_new_user();
  raise exception 'FAIL A called trigger function';
exception when insufficient_privilege or feature_not_supported then
  raise notice 'PASS 7 A cannot call handle_new_user() (%)', sqlstate;
end $$;

-- ---------- as user B ----------
select set_config('request.jwt.claims', :claimsB, false);
do $$ declare n int;
begin
  select count(*) into n from public.profiles where id = 'aaaaaaaa-0000-4000-8000-00000000000a';
  if n <> 0 then raise exception 'FAIL B sees A'; end if;
  raise notice 'PASS 8 B cannot read A''s row';
end $$;

-- ---------- anon (signed out) ----------
reset role;
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ declare n int; begin
  select count(*) into n from public.profiles;
  raise exception 'FAIL anon read % rows', n;
exception when insufficient_privilege then raise notice 'PASS 9 anon cannot read profiles (42501)';
end $$;

-- ---------- service_role (never used by Hookline) ----------
reset role;
set role service_role;
do $$ begin
  update public.profiles set role = 'super_admin' where id = 'bbbbbbbb-0000-4000-8000-00000000000b';
  raise exception 'FAIL service_role changed role';
exception when insufficient_privilege then raise notice 'PASS 10 guard trigger blocks role change even for service_role';
end $$;

-- ---------- the lead, by hand, as postgres ----------
reset role;
update public.profiles set role = 'super_admin'
  where id = (select id from auth.users where email = 'a@example.test');
do $$ begin
  update public.profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-00000000000b';
  raise exception 'FAIL unknown role accepted';
exception when check_violation then raise notice 'PASS 11 only user/super_admin allowed (check constraint)';
end $$;

set role authenticated;
select set_config('request.jwt.claims', :claimsA, false);
do $$ declare r text; begin
  select role into r from public.profiles where id = auth.uid();
  if r <> 'super_admin' then raise exception 'FAIL promotion not visible'; end if;
  raise notice 'PASS 12 lead promotion in SQL editor works; A now reads super_admin';
end $$;

-- ---------- deleting the auth user removes the profile ----------
reset role;
delete from auth.users where id = :B;
do $$ declare n int; begin
  select count(*) into n from public.profiles where id = 'bbbbbbbb-0000-4000-8000-00000000000b';
  if n <> 0 then raise exception 'FAIL cascade'; end if;
  raise notice 'PASS 13 deleting the auth user deletes the profile (on delete cascade)';
end $$;
