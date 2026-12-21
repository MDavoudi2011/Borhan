-- One report per user per target. Keep the earliest report if duplicates exist.
delete from public.forum_reports r
using public.forum_reports keep
where r.reporter_id = keep.reporter_id
  and r.target_type = keep.target_type
  and r.target_id = keep.target_id
  and (keep.created_at < r.created_at
    or (keep.created_at = r.created_at and keep.id < r.id));

alter table public.forum_reports
  add constraint forum_reports_unique_reporter_target
  unique (reporter_id, target_type, target_id);
