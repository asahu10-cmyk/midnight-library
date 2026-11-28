begin;

create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  (
    '00000000-0000-4000-8000-000000000051', 'authenticated', 'authenticated',
    'library-author@example.test', '', now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"Library Author"}', now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000052', 'authenticated', 'authenticated',
    'library-reader@example.test', '', now(), '{"provider":"email","providers":["email"]}',
    '{"full_name":"Library Reader"}', now(), now()
  );

insert into public.stories (
  id, author_id, title, slug, is_published, rights_confirmed
) values (
  '00000000-0000-4000-8000-000000000053',
  '00000000-0000-4000-8000-000000000051',
  'A Library Test Story',
  'library-progress-test-story',
  true,
  true
);

insert into public.chapters (
  id, story_id, number, title, status, published_at
) values (
  '00000000-0000-4000-8000-000000000054',
  '00000000-0000-4000-8000-000000000053',
  1,
  'The First Chapter',
  'published',
  now()
);

insert into public.library_entries (user_id, story_id, shelf)
values (
  '00000000-0000-4000-8000-000000000052',
  '00000000-0000-4000-8000-000000000053',
  'reading'
);
insert into public.reading_progress (user_id, story_id, chapter_id, scroll_pct)
values (
  '00000000-0000-4000-8000-000000000052',
  '00000000-0000-4000-8000-000000000053',
  '00000000-0000-4000-8000-000000000054',
  0.4
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000052', true);

select is(
  (select chapter_count from public.library_with_progress('00000000-0000-4000-8000-000000000052')
   where story_id = '00000000-0000-4000-8000-000000000053'),
  1,
  'the library returns the published chapter total'
);
select is(
  (select chapters_read from public.library_with_progress('00000000-0000-4000-8000-000000000052')
   where story_id = '00000000-0000-4000-8000-000000000053'),
  1,
  'progress counts chapters through the saved chapter'
);
select is(
  (select new_chapters from public.library_with_progress('00000000-0000-4000-8000-000000000052')
   where story_id = '00000000-0000-4000-8000-000000000053'),
  0,
  'no chapters are new immediately after reading the latest chapter'
);

reset role;
insert into public.chapters (
  id, story_id, number, title, status, published_at
) values (
  '00000000-0000-4000-8000-000000000055',
  '00000000-0000-4000-8000-000000000053',
  2,
  'A New Chapter',
  'published',
  now()
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000052', true);
select is(
  (select new_chapters from public.library_with_progress('00000000-0000-4000-8000-000000000052')
   where story_id = '00000000-0000-4000-8000-000000000053'),
  1,
  'a newly published chapter appears in the unread chapter badge'
);
select is(
  (select count(*)::integer
   from public.library_with_progress('00000000-0000-4000-8000-000000000051')),
  0,
  'the RPC does not expose another reader library'
);
select is(
  (select resume_chapter_number
   from public.library_with_progress('00000000-0000-4000-8000-000000000052')
   where story_id = '00000000-0000-4000-8000-000000000053'),
  1,
  'resume points to the saved chapter'
);

reset role;
select * from finish();
rollback;
