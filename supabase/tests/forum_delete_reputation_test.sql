begin;

select plan(24);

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
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'authenticated',
    'authenticated',
    'forum-poster@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'authenticated',
    'authenticated',
    'forum-answerer@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'authenticated',
    'authenticated',
    'forum-voter-c@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'authenticated',
    'authenticated',
    'forum-voter-d@example.com',
    '{}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  )
on conflict (id) do nothing;

-- Poster A creates post P
select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_posts (id, author_id, title, body, post_type, tags)
values (
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Delete loop reputation test post',
  'A long enough body for the delete and repost loop test.',
  'question',
  array['basics']::text[]
);
reset role;

-- Answerer B creates answer 1
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_answers (id, post_id, author_id, body)
values (
  'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1',
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Answer body for the delete loop test.'
);
reset role;

-- Voters C and D vote on post and answer
select set_config(
  'request.jwt.claims',
  '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}',
  true
);
set local role authenticated;
select public.toggle_forum_vote('post', 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1');
select public.toggle_forum_vote('answer', 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1');
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}',
  true
);
set local role authenticated;
select public.toggle_forum_vote('post', 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1');
select public.toggle_forum_vote('answer', 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1');
reset role;

-- Poster A accepts answer 1
select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
select public.accept_forum_answer(
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1'
);
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  40,
  'accepted answer awards 20 reputation on top of two votes'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  15,
  'accepted answer awards 15 XP'
);

-- Answerer B deletes answer 1
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
delete from public.forum_answers
where id = 'f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1';
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting voted accepted answer reverses votes and accepted reputation'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting accepted answer reverses accepted XP'
);
select is(
  (select accepted_answer_id from public.forum_posts
   where id = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1'),
  null::uuid,
  'deleting accepted answer clears accepted_answer_id'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  1,
  'daily accept cap survives answer deletion'
);

-- Cycle 2: repost, accept, delete
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_answers (id, post_id, author_id, body)
values (
  'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2',
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Second answer body for the delete loop test.'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
select public.accept_forum_answer(
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2'
);
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  20,
  'reposting and accepting awards reputation once'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  15,
  'reposting and accepting awards XP once'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  2,
  'second accept increments the persisted daily cap'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
delete from public.forum_answers
where id = 'f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2';
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting second accepted answer reverses reputation'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting second accepted answer reverses XP'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  2,
  'deleting second answer does not reset the daily cap'
);

-- Cycle 3: third accepted answer reaches the daily cap
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_answers (id, post_id, author_id, body)
values (
  'f3f3f3f3-f3f3-4f3f-8f3f-f3f3f3f3f3f3',
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Third answer body for the delete loop test.'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
select public.accept_forum_answer(
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'f3f3f3f3-f3f3-4f3f-8f3f-f3f3f3f3f3f3'
);
reset role;

select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  15,
  'third accept still awards XP within the daily cap'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  3,
  'third accept reaches the persisted daily cap'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
delete from public.forum_answers
where id = 'f3f3f3f3-f3f3-4f3f-8f3f-f3f3f3f3f3f3';
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting third accepted answer reverses reputation'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting third accepted answer reverses XP'
);

-- Cycle 4: fourth accept in the same day must award no XP
select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_answers (id, post_id, author_id, body)
values (
  'f4f4f4f4-f4f4-4f4f-8f4f-f4f4f4f4f4f4',
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'Fourth answer body for the delete loop test.'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
select public.accept_forum_answer(
  'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1',
  'f4f4f4f4-f4f4-4f4f-8f4f-f4f4f4f4f4f4'
);
reset role;

select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  20,
  'fourth accept still awards reputation'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'fourth accept awards zero XP after daily cap'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  3,
  'daily cap stays at three after a capped accept'
);

-- Poster A deletes the post: post votes and accepted-answer reputation reverse
select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
delete from public.forum_posts
where id = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1';
reset role;

select is(
  (select reputation from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0,
  'deleting post reverses post vote reputation'
);
select is(
  (select reputation from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting post reverses accepted answer reputation'
);
select is(
  (select xp from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  0,
  'deleting post keeps reversed XP at zero'
);
select is(
  (select count(*)::int from public.forum_answers
   where id = 'f4f4f4f4-f4f4-4f4f-8f4f-f4f4f4f4f4f4'),
  0,
  'deleting post cascades answers'
);
select is(
  (select xp_count from public.forum_accept_daily_caps
   where recipient_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
     and awarded_date = (now() at time zone 'Asia/Tehran')::date),
  3,
  'deleting post does not reset the daily cap'
);

select * from finish();

rollback;
