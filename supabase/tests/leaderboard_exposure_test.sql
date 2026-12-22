begin;

select plan(3);

set local role anon;
select throws_ok(
  $q$select * from public.get_leaderboard(10)$q$,
  '42501',
  'permission denied for function get_leaderboard',
  'anon cannot call get_leaderboard'
);
select throws_ok(
  $q$select * from public.get_leaderboard_entries('xp', 10)$q$,
  '42501',
  'permission denied for function get_leaderboard_entries',
  'anon cannot call get_leaderboard_entries'
);
reset role;

select set_config(
  'request.jwt.claims',
  '{"sub":"66666666-6666-4666-8666-666666666666","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $q$select * from public.get_leaderboard_entries('xp', 10)$q$,
  '42501',
  'permission denied for function get_leaderboard_entries',
  'authenticated clients cannot call get_leaderboard_entries directly'
);
reset role;

select * from finish();

rollback;
