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
values
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'fork-owner@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'fork-user@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  )
on conflict (id) do nothing;

insert into public.profiles (id)
values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222')
on conflict (id) do nothing;

-- Verified public source owned by user A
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
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '11111111-1111-4111-8111-111111111111',
    'verified-source',
    'Verified Source Project',
    'A verified source project for fork tests.',
    'public',
    array['logic']::text[],
    true,
    'lean4-kernel'
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '11111111-1111-4111-8111-111111111111',
    'private-source',
    'Private Source Project',
    'A private source project for fork tests.',
    'private',
    array['logic']::text[],
    false,
    null
  )
on conflict (id) do nothing;

insert into public.project_files (project_id, name, content, order_index)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Main.lean',
  'theorem main : True := trivial',
  0
)
on conflict (project_id, name) do nothing;

-- User B forks the verified public project
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;
select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
reset role;

select is(
  (select is_verified from public.projects
   where owner_id = '22222222-2222-4222-8222-222222222222'
     and forked_from_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
   order by created_at desc
   limit 1),
  false,
  'fork of verified project is not verified'
);

select is(
  (select last_verified_engine from public.projects
   where owner_id = '22222222-2222-4222-8222-222222222222'
     and forked_from_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
   order by created_at desc
   limit 1),
  null,
  'fork does not inherit last_verified_engine'
);

-- User B cannot fork a private project they do not own
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $q$select public.fork_project('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$q$,
  'P0001',
  'project_not_found',
  'other user cannot fork private project'
);
reset role;

-- Owner A forks their own private project: fork must stay private
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);
set local role authenticated;
select public.fork_project('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
reset role;

select is(
  (select visibility from public.projects
   where owner_id = '11111111-1111-4111-8111-111111111111'
     and forked_from_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
   order by created_at desc
   limit 1),
  'private',
  'fork of private project stays private'
);

-- User B already has 1 fork; four more succeed (total 5)
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);
set local role authenticated;
select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
select throws_ok(
  $q$select public.fork_project('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$q$,
  'P0001',
  'fork_rate_limited',
  'sixth fork within 24 hours is rejected'
);
reset role;

select is(
  (select count(*)::int from public.projects
   where owner_id = '22222222-2222-4222-8222-222222222222'
     and forked_from_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  5,
  'fork count is bounded at five per day'
);

select is(
  (select forks_count from public.projects
   where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  5,
  'source forks_count matches created forks'
);

select * from finish();

rollback;
