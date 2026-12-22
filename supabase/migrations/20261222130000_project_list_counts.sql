-- Persist project file and declaration counts on public.projects so project list
-- queries stay metadata-only (no project_files content transfer or regex parsing
-- per request). Counts are maintained by a trigger on project_files for every
-- insert/update/delete, including direct PostgREST writes and RPCs.

begin;

alter table public.projects
  add column if not exists files_count integer not null default 0;

alter table public.projects
  add column if not exists declarations_count integer not null default 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_files_count_nonneg'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_files_count_nonneg check (files_count >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_declarations_count_nonneg'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_declarations_count_nonneg check (declarations_count >= 0);
  end if;
end;
$$;

-- Mirrors stripLeanCommentsPreservingLines + DECL_START_RE in TypeScript:
-- strips nested block comments, line comments, and string literals while keeping
-- line breaks, then counts lines whose first non-comment character starts a
-- declaration keyword.
create or replace function public.count_lean_declarations(p_content text)
returns integer
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_src text := replace(coalesce(p_content, ''), E'\r\n', E'\n');
  v_len integer := char_length(v_src);
  v_i integer := 1;
  v_block_depth integer := 0;
  v_in_string boolean := false;
  v_ch text;
  v_next text;
  v_line text := '';
  v_count integer := 0;
begin
  while v_i <= v_len loop
    v_ch := substr(v_src, v_i, 1);
    v_next := case when v_i < v_len then substr(v_src, v_i + 1, 1) else '' end;

    if v_block_depth > 0 then
      if v_ch = '/' and v_next = '-' then
        v_block_depth := v_block_depth + 1;
        v_i := v_i + 2;
      elsif v_ch = '-' and v_next = '/' then
        v_block_depth := v_block_depth - 1;
        v_i := v_i + 2;
      else
        if v_ch = E'\n' then
          if v_line ~ '^(theorem|lemma|def|inductive|structure|example)' then
            v_count := v_count + 1;
          end if;
          v_line := '';
        end if;
        v_i := v_i + 1;
      end if;
      continue;
    end if;

    if v_in_string then
      if v_ch = E'\\' and v_i < v_len then
        v_line := v_line || '  ';
        if v_next = E'\n' then
          if v_line ~ '^(theorem|lemma|def|inductive|structure|example)' then
            v_count := v_count + 1;
          end if;
          v_line := '';
        end if;
        v_i := v_i + 2;
        continue;
      end if;
      if v_ch = '"' then
        v_in_string := false;
        v_line := v_line || ' ';
        v_i := v_i + 1;
        continue;
      end if;
      if v_ch = E'\n' then
        if v_line ~ '^(theorem|lemma|def|inductive|structure|example)' then
          v_count := v_count + 1;
        end if;
        v_line := '';
      else
        v_line := v_line || ' ';
      end if;
      v_i := v_i + 1;
      continue;
    end if;

    if v_ch = '"' then
      v_in_string := true;
      v_line := v_line || ' ';
      v_i := v_i + 1;
      continue;
    end if;

    if v_ch = '/' and v_next = '-' then
      v_block_depth := 1;
      v_i := v_i + 2;
      continue;
    end if;

    if v_ch = '-' and v_next = '-' then
      while v_i <= v_len and substr(v_src, v_i, 1) <> E'\n' loop
        v_i := v_i + 1;
      end loop;
      continue;
    end if;

    if v_ch = E'\n' then
      if v_line ~ '^(theorem|lemma|def|inductive|structure|example)' then
        v_count := v_count + 1;
      end if;
      v_line := '';
    else
      v_line := v_line || v_ch;
    end if;
    v_i := v_i + 1;
  end loop;

  if v_line ~ '^(theorem|lemma|def|inductive|structure|example)' then
    v_count := v_count + 1;
  end if;

  return v_count;
end;
$$;

create or replace function public.refresh_project_file_stats(p_project_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_files_count integer;
  v_declarations_count integer;
begin
  select count(*)::integer,
         coalesce(sum(public.count_lean_declarations(pf.content)), 0)::integer
    into v_files_count, v_declarations_count
  from public.project_files pf
  where pf.project_id = p_project_id;

  update public.projects
  set files_count = v_files_count,
      declarations_count = v_declarations_count
  where id = p_project_id
    and (files_count is distinct from v_files_count
         or declarations_count is distinct from v_declarations_count);
end;
$$;

create or replace function public.sync_project_file_stats()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_project_file_stats(old.project_id);
    return old;
  elsif tg_op = 'UPDATE' then
    if old.content is not distinct from new.content
       and old.project_id is not distinct from new.project_id then
      return new;
    end if;
    perform public.refresh_project_file_stats(new.project_id);
    if old.project_id is distinct from new.project_id then
      perform public.refresh_project_file_stats(old.project_id);
    end if;
    return new;
  else
    perform public.refresh_project_file_stats(new.project_id);
    return new;
  end if;
end;
$$;

drop trigger if exists trg_project_files_sync_stats on public.project_files;
create trigger trg_project_files_sync_stats
  after insert or update of content, project_id or delete on public.project_files
  for each row
  execute function public.sync_project_file_stats();

revoke all on function public.count_lean_declarations(text) from public, anon, authenticated;
revoke all on function public.refresh_project_file_stats(uuid) from public, anon, authenticated;
revoke all on function public.sync_project_file_stats() from public, anon, authenticated;

-- Protect the derived counters from direct client writes (same guard pattern as
-- other denormalized project counters).
create or replace function public.guard_project_fields()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.forked_from_id := null;
      new.is_verified := false;
      new.last_verified_engine := null;
      new.stars_count := 0;
      new.forks_count := 0;
      new.comments_count := 0;
      new.files_count := 0;
      new.declarations_count := 0;
    elsif tg_op = 'UPDATE' then
      if new.owner_id is distinct from old.owner_id
         or new.forked_from_id is distinct from old.forked_from_id
         or new.stars_count is distinct from old.stars_count
         or new.forks_count is distinct from old.forks_count
         or new.comments_count is distinct from old.comments_count
         or new.files_count is distinct from old.files_count
         or new.declarations_count is distinct from old.declarations_count
         or new.is_verified is distinct from old.is_verified
         or new.last_verified_engine is distinct from old.last_verified_engine then
        raise exception 'protected_project_fields';
      end if;
    end if;
  end if;

  return new;
end;
$$;

-- Backfill existing rows once.
update public.projects p
set files_count = s.files_count,
    declarations_count = s.declarations_count
from (
  select pf.project_id,
         count(*)::integer as files_count,
         coalesce(sum(public.count_lean_declarations(pf.content)), 0)::integer
           as declarations_count
  from public.project_files pf
  group by pf.project_id
) s
where p.id = s.project_id;

commit;
