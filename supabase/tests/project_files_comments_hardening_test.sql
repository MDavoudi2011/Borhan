begin;

select plan(7);

insert into auth.users (
  id,
  aud,
  role,
  email,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  '33333333-3333-4333-8333-333333333333',
  'authenticated',
  'authenticated',
  'project-owner@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.profiles (id)
values ('33333333-3333-4333-8333-333333333333')
on conflict (id) do nothing;

insert into public.projects (
  id,
  owner_id,
  slug,
  title,
  summary,
  visibility,
  tags,
  is_verified,
  last_verified_engine
)
values
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    '33333333-3333-4333-8333-333333333333',
    'verified-file-project',
    'Verified File Project',
    'A verified project for file hardening tests.',
    'public',
    array['logic']::text[],
    true,
    'lean4-kernel'
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    '33333333-3333-4333-8333-333333333333',
    'other-comment-project',
    'Other Comment Project',
    'Another project for comment hardening tests.',
    'public',
    array['logic']::text[],
    false,
    null
  )
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;

-- Inserting a file clears verification
insert into public.project_files (id, project_id, name, content, order_index)
values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'Main.lean',
  'theorem main : True := trivial',
  0
);
reset role;

select is(
  (select is_verified from public.projects where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  false,
  'file insert clears is_verified'
);

select is(
  (select last_verified_engine from public.projects where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  null,
  'file insert clears last_verified_engine'
);

-- Reset badge, then updating file content clears it again
update public.projects
set is_verified = true,
    last_verified_engine = 'lean4-kernel'
where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;
update public.project_files
set content = 'theorem main : True := by trivial'
where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
reset role;

select is(
  (select is_verified from public.projects where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  false,
  'file update clears is_verified'
);

-- Reset badge, then deleting the file clears it again
update public.projects
set is_verified = true,
    last_verified_engine = 'lean4-kernel'
where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;
delete from public.project_files
where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
reset role;

select is(
  (select is_verified from public.projects where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  false,
  'file delete clears is_verified'
);

-- Comment re-parenting is blocked; normal body updates still work
insert into public.project_comments (id, project_id, author_id, body)
values (
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  '33333333-3333-4333-8333-333333333333',
  'Initial comment body'
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $q$update public.project_comments
     set project_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'$q$,
  'P0001',
  'protected_comment_fields',
  're-parenting a comment is rejected'
);
update public.project_comments
set body = 'Updated comment body'
where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
reset role;

select is(
  (select body from public.project_comments where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff'),
  'Updated comment body',
  'normal comment body update still works'
);

-- Ninth file insert is rejected
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.project_files (project_id, name, content, order_index)
select
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'File' || n::text || '.lean',
  'theorem t : True := trivial',
  n
from generate_series(1, 8) as n;
select throws_ok(
  $q$insert into public.project_files (project_id, name, content, order_index)
     values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'File9.lean', 'theorem t : True := trivial', 9)$q$,
  'P0001',
  'project_files_limit_exceeded',
  'ninth file insert is rejected'
);
reset role;

select * from finish();

rollback;
