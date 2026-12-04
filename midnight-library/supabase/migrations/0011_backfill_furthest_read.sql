-- Preserve the reader's latest known chapter as the initial spoiler boundary.
update public.reading_progress progress
set furthest_chapter_number = greatest(progress.furthest_chapter_number, chapter.number)
from public.chapters chapter
where chapter.id = progress.chapter_id
  and progress.furthest_chapter_number < chapter.number;
