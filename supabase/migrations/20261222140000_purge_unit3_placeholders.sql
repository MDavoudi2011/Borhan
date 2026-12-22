-- Purge legacy Unit 3 coming-soon placeholder rows that were unpublished by 20261204190000.
-- They shared order_index 1 and 2 with live lessons and must be hard-deleted to avoid duplicates.

begin;

delete from public.lessons
where slug in ('induction-basics', 'nat-add-comm')
  and coming_soon = true
  and is_published = false;

commit;
