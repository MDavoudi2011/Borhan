begin;

select plan(5);

set local role anon;

select throws_ok(
  $q$select count(*) from public.profiles$q$,
  '42501',
  'permission denied for table profiles',
  'anon cannot read profiles table'
);

select throws_ok(
  $q$insert into public.forum_posts (author_id, title, body, post_type, tags)
     values ('11111111-1111-4111-8111-111111111111', 'Anon post', 'Anon body', 'question', array['basics']::text[])$q$,
  '42501',
  'permission denied for table forum_posts',
  'anon cannot insert forum posts'
);

select lives_ok(
  $q$select count(*) from public.units$q$,
  'anon can read public units'
);

reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"77777777-7777-4777-8777-777777777777","role":"authenticated"}',
  true
);
set local role authenticated;

select throws_ok(
  $q$select count(*) from public.forum_accept_daily_caps$q$,
  '42501',
  'permission denied for table forum_accept_daily_caps',
  'authenticated cannot read RPC-only daily caps table'
);

select lives_ok(
  $q$select count(*) from public.project_stars$q$,
  'authenticated can read own project stars'
);

reset role;
select * from finish();

rollback;
