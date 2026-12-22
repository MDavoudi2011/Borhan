begin;

select plan(9);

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
  '22222222-2222-4222-8222-222222222222',
  'authenticated',
  'authenticated',
  'guest-sync-test@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}',
  true
);

set local role authenticated;

select throws_ok(
  $$select public.sync_guest_lessons(array(select slug from public.lessons where is_published = true))$$,
  'P0001',
  'lesson_batch_too_large',
  'rejects guest batch larger than the documented cap'
);

select is(
  (select xp from public.profiles where id = auth.uid()),
  0,
  'oversized guest batch awards no XP'
);

select is(
  (select count(*)::int from public.lesson_completions where user_id = auth.uid()),
  0,
  'oversized guest batch creates no completion rows'
);

select is(
  public.sync_guest_lessons(array['course-capstone', 'rewrite-at-and-simp', 'intermediate-have']),
  0,
  'locked guest slugs award zero XP'
);

select is(
  (select count(*)::int from public.lesson_completions where user_id = auth.uid()),
  0,
  'locked guest slugs create no completion rows'
);

select throws_ok(
  $$select public.complete_lesson('course-capstone')$$,
  'P0001',
  'lesson_locked',
  'complete_lesson rejects locked lessons'
);

select is(
  public.sync_guest_lessons(array['what-is-formal-proof', 'types-and-values']),
  (select coalesce(sum(xp_reward), 0)::int from public.lessons
   where slug in ('what-is-formal-proof', 'types-and-values')),
  'awards XP for unlocked guest lessons'
);

select is(
  (select count(*)::int from public.lesson_completions where user_id = auth.uid()),
  2,
  'records unlocked guest lessons'
);

select is(
  (select xp from public.profiles where id = auth.uid()),
  (select coalesce(sum(xp_reward), 0)::int from public.lessons
   where slug in ('what-is-formal-proof', 'types-and-values')),
  'profile XP matches synced lessons'
);

select * from finish();

rollback;
