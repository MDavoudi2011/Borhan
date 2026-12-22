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
  '55555555-5555-4555-8555-555555555555',
  'authenticated',
  'authenticated',
  'onboarding-user@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  $q$select public.complete_onboarding('Test User', null, 5::smallint, 'unit-5-exam')$q$,
  'P0001',
  'invalid_placement',
  'placement at an arbitrary exam is rejected'
);

select throws_ok(
  $q$select public.complete_onboarding('Test User', null, 5::smallint, 'rewriting-rw')$q$,
  'P0001',
  'invalid_placement',
  'skill level and placement slug mismatch is rejected'
);

select public.complete_onboarding('Test User', null, 2::smallint, 'implication-intro');
reset role;
select is(
  (select skill_level from public.profiles where id = '55555555-5555-4555-8555-555555555555'),
  2::smallint,
  'valid passed placement sets skill level'
);
select is(
  (select placement_lesson_slug from public.profiles where id = '55555555-5555-4555-8555-555555555555'),
  'implication-intro',
  'valid passed placement sets placement slug'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}',
  true
);
set local role authenticated;
select public.complete_onboarding('Test User', null, 1::smallint, 'rewriting-rw');
reset role;
select is(
  (select skill_level from public.profiles where id = '55555555-5555-4555-8555-555555555555'),
  1::smallint,
  'valid fallback placement sets skill level'
);
select is(
  (select placement_lesson_slug from public.profiles where id = '55555555-5555-4555-8555-555555555555'),
  'rewriting-rw',
  'valid fallback placement sets placement slug'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"55555555-5555-4555-8555-555555555555","role":"authenticated"}',
  true
);
set local role authenticated;
select public.complete_onboarding('Test User', null, 1::smallint, null);
reset role;
select is(
  (select placement_lesson_slug from public.profiles where id = '55555555-5555-4555-8555-555555555555'),
  null,
  'level 1 onboarding leaves placement null'
);

select * from finish();

rollback;
