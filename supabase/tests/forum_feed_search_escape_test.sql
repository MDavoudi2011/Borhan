begin;

select plan(6);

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
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  'authenticated',
  'authenticated',
  'search-tester@example.com',
  '{}'::jsonb,
  '{"display_name":"Search Tester"}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);
set local role authenticated;

insert into public.forum_posts (id, author_id, title, body, post_type, tags)
values
  (
    'a1111111-1111-4111-8111-111111111111',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Percent 50% off question',
    'A long enough body for the percent post.',
    'question',
    array['basics']::text[]
  ),
  (
    'b2222222-2222-4222-8222-222222222222',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Underscore a_c test post',
    'A long enough body for the underscore post.',
    'question',
    array['basics']::text[]
  ),
  (
    'c3333333-3333-4333-8333-333333333333',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Plain post without specials',
    'A long enough body for the plain post.',
    'discussion',
    array['basics']::text[]
  ),
  (
    'd4444444-4444-4444-8444-444444444444',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'Backslash \ literal post',
    'A long enough body for the backslash post.',
    'discussion',
    array['basics']::text[]
  );
reset role;

select is(
  (select count(*)::int from public.get_forum_feed(p_search => '%')),
  1,
  'percent sign matches only a literal percent'
);

select is(
  (select count(*)::int from public.get_forum_feed(p_search => '_')),
  1,
  'underscore matches only a literal underscore'
);

select is(
  (
    select array_agg(id::text)
    from public.get_forum_feed(p_search => 'a_c')
  ),
  array['b2222222-2222-4222-8222-222222222222'],
  'underscore in a search term is treated literally'
);

select is(
  (select count(*)::int from public.get_forum_feed(p_search => 'a%c')),
  0,
  'percent inside a search term is treated literally'
);

select is(
  (
    select array_agg(id::text)
    from public.get_forum_feed(p_search => '50%')
  ),
  array['a1111111-1111-4111-8111-111111111111'],
  'mixed literal text and percent matches correctly'
);

select is(
  (
    select array_agg(id::text)
    from public.get_forum_feed(p_search => '\')
  ),
  array['d4444444-4444-4444-8444-444444444444'],
  'backslash in a search term is treated literally'
);

select * from finish();

rollback;
