-- AI features: pgvector, story memory, published-text chunks and semantic search.
-- Embedding dimension 384 = Supabase gte-small. A provider change needs a new migration.
create extension if not exists vector with schema extensions;

alter table chapters add column if not exists ai_assisted boolean not null default false;
alter table chapters add column if not exists indexed_hash text;

create table if not exists story_embeddings (
  story_id uuid primary key references stories(id) on delete cascade,
  embedding extensions.vector(384) not null,
  updated_at timestamptz not null default now()
);
create index if not exists story_embeddings_idx on story_embeddings using hnsw (embedding extensions.vector_cosine_ops);

create table if not exists story_chunks (
  id uuid primary key default uuid_generate_v4(),
  story_id uuid not null references stories(id) on delete cascade,
  chapter_id uuid not null references chapters(id) on delete cascade,
  chapter_number int not null,
  chunk_index int not null,
  content text not null,
  embedding extensions.vector(384) not null,
  unique (chapter_id, chunk_index)
);
create index if not exists story_chunks_story_idx on story_chunks (story_id, chapter_number);
create index if not exists story_chunks_vec_idx on story_chunks using hnsw (embedding extensions.vector_cosine_ops);

create table if not exists chapter_summaries (
  chapter_id uuid primary key references chapters(id) on delete cascade,
  story_id uuid not null references stories(id) on delete cascade,
  summary text not null,
  entities jsonb not null default '[]'::jsonb,
  content_hash text not null,
  updated_at timestamptz not null default now()
);
create index if not exists chapter_summaries_story_idx on chapter_summaries (story_id);

create table if not exists story_bible (
  story_id uuid primary key references stories(id) on delete cascade,
  style_profile jsonb not null default '{}'::jsonb,
  voice_samples jsonb not null default '[]'::jsonb,
  characters jsonb not null default '[]'::jsonb,
  world_notes text,
  author_notes text,
  updated_at timestamptz not null default now()
);

create table if not exists ai_usage (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  feature text not null check (feature in ('write','rewrite','brainstorm','ask','summary','embed')),
  model text,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_idx on ai_usage (user_id, created_at desc);

alter table story_embeddings enable row level security;
alter table story_chunks enable row level security;
alter table chapter_summaries enable row level security;
alter table story_bible enable row level security;
alter table ai_usage enable row level security;
revoke all on story_embeddings, story_chunks, chapter_summaries, story_bible from anon, authenticated;
revoke all on ai_usage from anon, authenticated;
grant select on ai_usage to authenticated;
drop policy if exists "ai_usage own read" on ai_usage;
create policy "ai_usage own read" on ai_usage for select using (user_id = auth.uid());

alter table reading_progress add column if not exists furthest_chapter_number int not null default 0;
create or replace function track_furthest() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  select number into n from chapters where id = new.chapter_id;
  new.furthest_chapter_number := greatest(
    coalesce(case when tg_op = 'UPDATE' then old.furthest_chapter_number end, 0),
    coalesce(n, 0)
  );
  return new;
end $$;
drop trigger if exists reading_progress_furthest on reading_progress;
create trigger reading_progress_furthest before insert or update on reading_progress
  for each row execute function track_furthest();

create or replace function match_story_chunks(
  p_story uuid,
  p_embedding extensions.vector(384),
  p_max_chapter int,
  p_k int default 6
)
returns table (chapter_id uuid, chapter_number int, content text, similarity float)
language sql stable security definer set search_path = public, extensions as $$
  select c.chapter_id, c.chapter_number, c.content, 1 - (c.embedding <=> p_embedding) as similarity
  from story_chunks c
  join stories s on s.id = c.story_id
  where c.story_id = p_story and c.chapter_number <= p_max_chapter
    and s.is_published and not s.is_hidden
  order by c.embedding <=> p_embedding
  limit least(p_k, 12);
$$;

create or replace function search_stories_semantic(
  p_embedding extensions.vector(384),
  p_allow_mature boolean,
  p_k int default 20
)
returns table (story_id uuid, similarity float)
language sql stable security definer set search_path = public, extensions as $$
  select e.story_id, 1 - (e.embedding <=> p_embedding) as similarity
  from story_embeddings e
  join stories s on s.id = e.story_id
  where s.is_published and not s.is_hidden
    and (p_allow_mature or s.maturity <> 'mature')
  order by e.embedding <=> p_embedding
  limit least(p_k, 50);
$$;

create or replace function similar_stories(p_story uuid, p_allow_mature boolean, p_k int default 12)
returns table (story_id uuid, similarity float)
language sql stable security definer set search_path = public, extensions as $$
  select e.story_id, 1 - (e.embedding <=> src.embedding) as similarity
  from story_embeddings src
  join story_embeddings e on e.story_id <> src.story_id
  join stories s on s.id = e.story_id
  where src.story_id = p_story and s.is_published and not s.is_hidden
    and (p_allow_mature or s.maturity <> 'mature')
  order by e.embedding <=> src.embedding
  limit least(p_k, 30);
$$;

revoke execute on function match_story_chunks(uuid, extensions.vector, int, int) from public, anon, authenticated;
revoke execute on function search_stories_semantic(extensions.vector, boolean, int) from public, anon, authenticated;
revoke execute on function similar_stories(uuid, boolean, int) from public, anon, authenticated;
grant execute on function match_story_chunks(uuid, extensions.vector, int, int) to service_role;
grant execute on function search_stories_semantic(extensions.vector, boolean, int) to service_role;
grant execute on function similar_stories(uuid, boolean, int) to service_role;
