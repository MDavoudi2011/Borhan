begin;

select plan(5);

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
  '44444444-4444-4444-8444-444444444444',
  'authenticated',
  'authenticated',
  'completion-user@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.profiles (id)
values ('44444444-4444-4444-8444-444444444444')
on conflict (id) do nothing;

insert into public.daily_challenges (
  id,
  challenge_date,
  title,
  summary,
  difficulty,
  xp_reward,
  steps
)
values (
  '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  (now() at time zone 'Asia/Tehran')::date,
  'Completion Policy Challenge',
  'A daily challenge for completion policy tests.',
  'easy',
  50,
  '[]'::jsonb
)
on conflict (id) do nothing;

insert into public.practice_exercises (
  id,
  slug,
  title,
  summary,
  difficulty,
  tactics,
  xp_reward,
  steps,
  is_published
)
values (
  '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'completion-policy-exercise',
  'Completion Policy Exercise',
  'A practice exercise for completion policy tests.',
  'easy',
  array['rw']::text[],
  30,
  '[]'::jsonb,
  true
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  $q$insert into public.daily_challenge_completions (user_id, challenge_id)
     values ('44444444-4444-4444-8444-444444444444',
             '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa')$q$,
  '42501',
  'new row violates row-level security policy for table "daily_challenge_completions"',
  'direct daily completion insert is rejected by RLS'
);

select throws_ok(
  $q$insert into public.practice_completions (user_id, exercise_id)
     values ('44444444-4444-4444-8444-444444444444',
             '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$q$,
  '42501',
  'new row violates row-level security policy for table "practice_completions"',
  'direct practice completion insert is rejected by RLS'
);

select is(
  (select newly_completed from public.complete_daily_challenge('11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa')),
  true,
  'complete_daily_challenge RPC still works'
);

select is(
  (select newly_completed from public.complete_practice_exercise('22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb')),
  true,
  'complete_practice_exercise RPC still works'
);

select is(
  (select xp from public.profiles where id = '44444444-4444-4444-8444-444444444444'),
  80,
  'RPCs award the expected XP'
);

reset role;
select * from finish();

rollback;
