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
values
  (
    '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'authenticated',
    'authenticated',
    'cap-poster@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'authenticated',
    'authenticated',
    'cap-answerer@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  )
on conflict (id) do nothing;

-- Poster A creates two posts
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_posts (id, author_id, title, body, post_type, tags)
values
  (
    'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
    '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Daily accept cap test post one',
    'A long enough body for the daily accept cap test post one.',
    'question',
    array['basics']::text[]
  ),
  (
    'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
    '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Daily accept cap test post two',
    'A long enough body for the daily accept cap test post two.',
    'question',
    array['basics']::text[]
  );
reset role;

-- Answerer B creates two answers per post
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_answers (id, post_id, author_id, body)
values
  (
    'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1',
    'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'First answer body for the daily accept cap test.'
  ),
  (
    'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2',
    'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Second answer body for the daily accept cap test.'
  ),
  (
    'b3b3b3b3-b3b3-4b3b-8b3b-b3b3b3b3b3b3',
    'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Third answer body for the daily accept cap test.'
  ),
  (
    'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4',
    'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
    '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Fourth answer body for the daily accept cap test.'
  );
reset role;

-- Poster A accepts all four answers across both posts
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
select public.accept_forum_answer(
  'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1'
);
select public.accept_forum_answer(
  'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1',
  'b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2'
);
select public.accept_forum_answer(
  'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
  'b3b3b3b3-b3b3-4b3b-8b3b-b3b3b3b3b3b3'
);
select public.accept_forum_answer(
  'a2a2a2a2-a2a2-4a2a-8a2a-a2a2a2a2a2a2',
  'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4'
);
reset role;

select is(
  (select xp from public.profiles where id = '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  45,
  'four accepts award at most 45 XP per day'
);

select is(
  (select count(*)::int from public.forum_accept_rewards
   where recipient_id = '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date
     and xp_awarded > 0),
  3,
  'at most three rewarded accept rows per day'
);

select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  3,
  'daily cap counter stops at three'
);

select is(
  (select xp_awarded from public.forum_accept_rewards
   where answer_id = 'b4b4b4b4-b4b4-4b4b-8b4b-b4b4b4b4b4b4'),
  0,
  'fourth accept records zero XP'
);

select is(
  (select count(*)::int from public.forum_accept_rewards
   where recipient_id = '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  4,
  'all accepts are recorded in the reward ledger'
);

select * from finish();

rollback;
