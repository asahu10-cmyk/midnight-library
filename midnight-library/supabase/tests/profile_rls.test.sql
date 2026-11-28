begin;

create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  (
    '00000000-0000-4000-8000-000000000041', 'authenticated', 'authenticated',
    'profile-rls-owner@example.test', '', now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"RLS Owner"}', now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000042', 'authenticated', 'authenticated',
    'profile-rls-other@example.test', '', now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"RLS Other"}', now(), now()
  );

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000041', true);

update public.profiles
set display_name = 'Owner edit'
where id = '00000000-0000-4000-8000-000000000041';

update public.profiles
set display_name = 'Unauthorized edit'
where id = '00000000-0000-4000-8000-000000000042';

select is(
  (select display_name from public.profiles where id = '00000000-0000-4000-8000-000000000041'),
  'Owner edit',
  'an authenticated user can update their own profile'
);
select is(
  (select display_name from public.profiles where id = '00000000-0000-4000-8000-000000000042'),
  'RLS Other',
  'RLS prevents an authenticated user from editing another profile'
);
select throws_ok(
  $$update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000041'$$,
  '42501',
  'permission denied for table profiles',
  'authenticated users cannot change protected profile roles'
);

reset role;

select * from finish();

rollback;
