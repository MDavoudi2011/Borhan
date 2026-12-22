-- Reconcile project files atomically for PATCH /api/projects/[id].
-- Fixes rename swaps/chains corrupting files with leftover __tmp names and
-- ensures any failure rolls back deletes and temporary renames.

begin;

create or replace function public.reconcile_project_files(
  p_project_id uuid,
  p_files jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing jsonb;
  v_row record;
  v_old_name text;
  v_old_content text;
  v_old_order integer;
  v_order integer;
  v_count integer;
  v_distinct_count integer;
  v_temp_name text;
  v_changed boolean := false;
begin
  -- Serialize reconciliation per project and ensure the project exists.
  perform p.id
  from public.projects p
  where p.id = p_project_id
  for update;

  if not found then
    raise exception 'project_not_found';
  end if;

  if p_files is null or jsonb_typeof(p_files) <> 'array' then
    raise exception 'invalid_project_files';
  end if;

  v_count := jsonb_array_length(p_files);
  if v_count > 8 then
    raise exception 'project_files_limit_exceeded';
  end if;

  if v_count > 0 then
    select count(distinct lower(f->>'name'))
    into v_distinct_count
    from jsonb_array_elements(p_files) f;

    if v_distinct_count <> v_count then
      raise exception 'duplicate_file_names';
    end if;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', pf.id,
        'name', pf.name,
        'content', pf.content,
        'order_index', pf.order_index
      )
    ),
    '[]'::jsonb
  )
  into v_existing
  from public.project_files pf
  where pf.project_id = p_project_id;

  -- Remove files no longer present in the payload.
  delete from public.project_files pf
  where pf.project_id = p_project_id
    and not exists (
      select 1
      from jsonb_array_elements(p_files) f
      where f->>'id' = pf.id::text
    );

  if found then
    v_changed := true;
  end if;

  -- Stage every renamed row under a unique temporary name so swaps and rename
  -- chains never collide on the unique (project_id, name) constraint.
  for v_row in
    select f->>'id' as id, f->>'name' as name
    from jsonb_array_elements(p_files) f
  loop
    select e->>'name'
    into v_old_name
    from jsonb_array_elements(v_existing) e
    where e->>'id' = v_row.id;

    if found and v_old_name is distinct from v_row.name then
      loop
        v_temp_name :=
          '__tmp_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16) || '.lean';
        exit when not exists (
          select 1
          from public.project_files pf
          where pf.project_id = p_project_id
            and pf.name = v_temp_name
        );
      end loop;

      update public.project_files pf
      set name = v_temp_name
      where pf.project_id = p_project_id
        and pf.id = v_row.id::uuid;

      v_changed := true;
    end if;
  end loop;

  -- Apply final names, contents and ordering, and insert new files.
  for v_row in
    select f->>'id' as id,
           f->>'name' as name,
           f->>'content' as content,
           f->>'order_index' as order_index,
           ord
    from jsonb_array_elements(p_files) with ordinality as t(f, ord)
  loop
    v_order := coalesce(
      (v_row.order_index)::integer,
      (v_row.ord - 1)::integer
    );

    select e->>'name', e->>'content', (e->>'order_index')::integer
    into v_old_name, v_old_content, v_old_order
    from jsonb_array_elements(v_existing) e
    where e->>'id' = v_row.id;

    if found then
      if v_old_name is distinct from v_row.name
         or v_old_content is distinct from v_row.content
         or v_old_order is distinct from v_order then
        update public.project_files pf
        set name = v_row.name,
            content = v_row.content,
            order_index = v_order
        where pf.project_id = p_project_id
          and pf.id = v_row.id::uuid;

        v_changed := true;
      end if;
    else
      insert into public.project_files (project_id, name, content, order_index)
      values (p_project_id, v_row.name, v_row.content, v_order);

      v_changed := true;
    end if;
  end loop;

  return v_changed;
end;
$$;

revoke all on function public.reconcile_project_files(uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.reconcile_project_files(uuid, jsonb)
  to service_role;

commit;
