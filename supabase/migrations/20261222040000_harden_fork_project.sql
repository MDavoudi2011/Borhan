-- Harden fork_project: forks are unverified, keep source visibility, and are
-- rate-limited per user (max 5 forks per rolling 24 hours).

begin;

create or replace function public.fork_project(p_source_project_id uuid)
returns table (
  id uuid,
  slug text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_source public.projects%rowtype;
  v_base_slug text;
  v_new_slug text;
  v_new_id uuid;
  v_recent_forks integer;
begin
  if v_user_id is null then
    raise exception 'not_authenticated';
  end if;

  select *
  into v_source
  from public.projects p
  where p.id = p_source_project_id
  for update;

  if v_source.id is null then
    raise exception 'project_not_found';
  end if;

  if v_source.visibility <> 'public'
     and v_source.owner_id <> v_user_id
     and not public.is_forum_admin(v_user_id) then
    raise exception 'project_not_found';
  end if;

  -- Serialize fork creation per user so concurrent calls cannot bypass the cap.
  perform pg_advisory_xact_lock(
    hashtextextended('fork_project:' || v_user_id::text, 0)
  );

  select count(*)::integer into v_recent_forks
  from public.projects p
  where p.owner_id = v_user_id
    and p.forked_from_id is not null
    and p.created_at > now() - interval '24 hours';

  if v_recent_forks >= 5 then
    raise exception 'fork_rate_limited';
  end if;

  insert into public.profiles (id)
  values (v_user_id)
  on conflict (id) do nothing;

  v_base_slug := left(v_source.slug, 66);
  v_new_slug := v_base_slug || '-fork-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  insert into public.projects (
    owner_id,
    slug,
    title,
    summary,
    notes_md,
    visibility,
    tags,
    forked_from_id,
    is_verified,
    last_verified_engine,
    stars_count,
    forks_count,
    comments_count
  )
  values (
    v_user_id,
    v_new_slug,
    v_source.title,
    v_source.summary,
    v_source.notes_md,
    v_source.visibility,
    v_source.tags,
    v_source.id,
    false,
    null,
    0,
    0,
    0
  )
  returning projects.id into v_new_id;

  insert into public.project_files (project_id, name, content, order_index)
  select v_new_id, pf.name, pf.content, pf.order_index
  from public.project_files pf
  where pf.project_id = v_source.id
  order by pf.order_index asc, pf.name asc;

  update public.projects p
  set forks_count = p.forks_count + 1
  where p.id = v_source.id;

  return query select v_new_id, v_new_slug;
end;
$$;

revoke all on function public.fork_project(uuid) from public;
grant execute on function public.fork_project(uuid) to authenticated;

commit;
