begin;

select plan(5);

insert into auth.users (
  id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  '44444444-4444-4444-8444-444444444444',
  'authenticated',
  'authenticated',
  'reconcile-owner@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.profiles (id)
values ('44444444-4444-4444-8444-444444444444')
on conflict (id) do nothing;

insert into public.projects (
  id, owner_id, slug, title, summary, visibility, tags
)
values (
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  'reconcile-project',
  'Reconcile Project',
  'Project for file reconciliation tests.',
  'private',
  array['logic']::text[]
)
on conflict (id) do nothing;

insert into public.project_files (id, project_id, name, content, order_index)
values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    '55555555-5555-4555-8555-555555555555',
    'Alpha.lean',
    'theorem alpha : True := trivial',
    0
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    '55555555-5555-4555-8555-555555555555',
    'Beta.lean',
    'theorem beta : True := trivial',
    1
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    '55555555-5555-4555-8555-555555555555',
    'Gamma.lean',
    'theorem gamma : True := trivial',
    2
  )
on conflict (id) do nothing;

-- 1) Swap two file names atomically.
select public.reconcile_project_files(
  '55555555-5555-4555-8555-555555555555',
  jsonb_build_array(
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      'name', 'Beta.lean',
      'content', 'theorem alpha : True := trivial',
      'order_index', 0
    ),
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      'name', 'Alpha.lean',
      'content', 'theorem beta : True := trivial',
      'order_index', 1
    ),
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      'name', 'Gamma.lean',
      'content', 'theorem gamma : True := trivial',
      'order_index', 2
    )
  )
);

select is(
  (select string_agg(name, ',' order by id)
   from public.project_files
   where project_id = '55555555-5555-4555-8555-555555555555'),
  'Beta.lean,Alpha.lean,Gamma.lean',
  'swap exchanges file names'
);

select is(
  (select count(*)::integer
   from public.project_files
   where project_id = '55555555-5555-4555-8555-555555555555'
     and name like '__tmp_%'),
  0,
  'swap leaves no temporary file names'
);

-- 2) Rotate a three-file rename chain.
select public.reconcile_project_files(
  '55555555-5555-4555-8555-555555555555',
  jsonb_build_array(
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      'name', 'Gamma.lean',
      'content', 'theorem alpha : True := trivial',
      'order_index', 0
    ),
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
      'name', 'Beta.lean',
      'content', 'theorem beta : True := trivial',
      'order_index', 1
    ),
    jsonb_build_object(
      'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      'name', 'Alpha.lean',
      'content', 'theorem gamma : True := trivial',
      'order_index', 2
    )
  )
);

select is(
  (select string_agg(name, ',' order by id)
   from public.project_files
   where project_id = '55555555-5555-4555-8555-555555555555'),
  'Gamma.lean,Beta.lean,Alpha.lean',
  'rename chain rotates names'
);

-- 3) A failure during apply rolls back staging and leaves originals intact.
select throws_ok(
  $q$select public.reconcile_project_files(
    '55555555-5555-4555-8555-555555555555',
    jsonb_build_array(
      jsonb_build_object(
        'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
        'name', 'Beta.lean',
        'content', repeat('x', 20000),
        'order_index', 0
      ),
      jsonb_build_object(
        'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
        'name', 'Alpha.lean',
        'content', 'theorem beta : True := trivial',
        'order_index', 1
      ),
      jsonb_build_object(
        'id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
        'name', 'Gamma.lean',
        'content', 'theorem gamma : True := trivial',
        'order_index', 2
      )
    )
  )$q$,
  '23514',
  null,
  'oversized content aborts reconciliation'
);

select is(
  (select string_agg(name, ',' order by id)
   from public.project_files
   where project_id = '55555555-5555-4555-8555-555555555555'),
  'Gamma.lean,Beta.lean,Alpha.lean',
  'failed reconciliation preserves original names'
);

select is(
  (select count(*)::integer
   from public.project_files
   where project_id = '55555555-5555-4555-8555-555555555555'
     and name like '__tmp_%'),
  0,
  'failed reconciliation leaves no temporary rows'
);

select * from finish();

rollback;
