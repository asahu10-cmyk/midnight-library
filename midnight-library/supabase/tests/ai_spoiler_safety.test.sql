begin;

create extension if not exists pgtap with schema extensions;
select plan(2);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000071',
  'authenticated',
  'authenticated',
  'ai-spoiler-test@example.test',
  '',
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Spoiler Test"}',
  now(),
  now()
);

insert into public.stories (
  id, author_id, title, slug, blurb, is_published, published_at
) values (
  '00000000-0000-4000-8000-000000000072',
  '00000000-0000-4000-8000-000000000071',
  'Spoiler Boundary Test',
  'spoiler-boundary-test',
  'Temporary integration fixture',
  true,
  now()
);

insert into public.chapters (id, story_id, number, title, status, published_at)
values
  ('00000000-0000-4000-8000-000000000073', '00000000-0000-4000-8000-000000000072', 3, 'Read chapter', 'published', now()),
  ('00000000-0000-4000-8000-000000000074', '00000000-0000-4000-8000-000000000072', 5, 'Future chapter', 'published', now());

insert into public.story_chunks (story_id, chapter_id, chapter_number, chunk_index, content, embedding)
values
  ('00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-000000000073', 3, 0, 'known detail', array_fill(0::real, array[384])::extensions.vector(384)),
  ('00000000-0000-4000-8000-000000000072', '00000000-0000-4000-8000-000000000074', 5, 0, 'future secret', array_fill(0::real, array[384])::extensions.vector(384));

select is(
  (select count(*)::int from public.match_story_chunks(
    '00000000-0000-4000-8000-000000000072',
    array_fill(0::real, array[384])::extensions.vector(384),
    3,
    6
  )),
  1,
  'retrieval returns only chunks at or before the furthest chapter read'
);

select ok(
  not exists (
    select 1 from public.match_story_chunks(
      '00000000-0000-4000-8000-000000000072',
      array_fill(0::real, array[384])::extensions.vector(384),
      3,
      6
    ) where chapter_number > 3
  ),
  'retrieval never exposes future-chapter chunks'
);

select * from finish();
rollback;
