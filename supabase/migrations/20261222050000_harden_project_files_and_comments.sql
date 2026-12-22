-- Harden project files and comments:
-- 1) Any project_files mutation clears the parent project's verification badge.
-- 2) The 8-file limit is enforced under a parent-row lock (serialized inserts).
-- 3) Project comment updates cannot move comments to another project and require
--    project readability.

begin;

-- 1. Clear verification badge on any file mutation
create or replace function public.clear_project_verification_on_file_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.projects
    set is_verified = false,
        last_verified_engine = null
    where id = old.project_id
      and (is_verified or last_verified_engine is not null);
    return old;
  elsif tg_op = 'UPDATE' then
    update public.projects
    set is_verified = false,
        last_verified_engine = null
    where id = new.project_id
      and (is_verified or last_verified_engine is not null);
    if old.project_id is distinct from new.project_id then
      update public.projects
      set is_verified = false,
          last_verified_engine = null
      where id = old.project_id
        and (is_verified or last_verified_engine is not null);
    end if;
    return new;
  else
    update public.projects
    set is_verified = false,
        last_verified_engine = null
    where id = new.project_id
      and (is_verified or last_verified_engine is not null);
    return new;
  end if;
end;
$$;

drop trigger if exists trg_project_files_clear_verified on public.project_files;
create trigger trg_project_files_clear_verified
  after insert or update or delete on public.project_files
  for each row
  execute function public.clear_project_verification_on_file_change();

-- 2. Serialize the 8-file limit check on the parent project row
create or replace function public.enforce_project_file_limit_and_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_file_count integer;
begin
  if tg_op = 'INSERT' then
    perform p.id
    from public.projects p
    where p.id = new.project_id
    for update;

    select count(*)::integer into v_file_count
    from public.project_files pf
    where pf.project_id = new.project_id;

    if v_file_count >= 8 then
      raise exception 'project_files_limit_exceeded';
    end if;
  elsif tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  return new;
end;
$$;

-- 3. Comment updates: cannot re-parent/re-author and require readable project
drop policy if exists "Authors update own project comments" on public.project_comments;
create policy "Authors update own project comments"
  on public.project_comments
  for update
  to authenticated
  using (
    auth.uid() = author_id
    and public.can_read_project(project_id)
  )
  with check (
    auth.uid() = author_id
    and public.can_read_project(project_id)
  );

create or replace function public.guard_project_comment_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.project_id is distinct from old.project_id
     or new.author_id is distinct from old.author_id
     or new.created_at is distinct from old.created_at then
    raise exception 'protected_comment_fields';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_project_comment_fields on public.project_comments;
create trigger trg_guard_project_comment_fields
  before update on public.project_comments
  for each row
  execute function public.guard_project_comment_fields();

commit;
