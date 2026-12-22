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
  '11111111-1111-4111-8111-111111111111',
  'authenticated',
  'authenticated',
  'unlock-exam-test@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}',
  true
);

set local role authenticated;

select throws_ok(
  $$select public.unlock_via_unit_exam('unit-5-exam')$$,
  'P0001',
  'invalid_target_lesson',
  'rejects arbitrary exam target'
);

select throws_ok(
  $$select public.unlock_via_unit_exam('intro-rfl-rw')$$,
  'P0001',
  'invalid_target_lesson',
  'rejects non-first lesson in a unit'
);

select throws_ok(
  $$select public.unlock_via_unit_exam('anatomy-of-proof')$$,
  'P0001',
  'exam_not_passed',
  'requires gating exam completion'
);

select is(
  (select placement_lesson_slug from public.profiles where id = auth.uid()),
  null::text,
  'unauthorized jumps leave placement untouched'
);

select lives_ok(
  $$select public.complete_lesson('unit-0-exam')$$,
  'completes gating exam'
);

select is(
  public.unlock_via_unit_exam('anatomy-of-proof'),
  'anatomy-of-proof',
  'unlocks first lesson of next unit after exam'
);

select is(
  (select placement_lesson_slug from public.profiles where id = auth.uid()),
  'anatomy-of-proof',
  'stores only validated post-exam target'
);

select * from finish();

rollback;
