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
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'authenticated',
  'authenticated',
  'feed-author@example.com',
  '{}'::jsonb,
  '{"display_name":"Feed Author"}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;

insert into public.forum_posts (id, author_id, title, body, post_type, tags, created_at)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Feed question one',
    'A long enough body for feed question one.',
    'question',
    array['basics']::text[],
    '2026-01-01T00:00:00Z'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Feed discussion two',
    'A long enough body for feed discussion two.',
    'discussion',
    array['basics']::text[],
    '2026-01-02T00:00:00Z'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Feed question three',
    'A long enough body for feed question three.',
    'question',
    array['basics']::text[],
    '2026-01-03T00:00:00Z'
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'Feed question four',
    'A long enough body for feed question four.',
    'question',
    array['basics']::text[],
    '2026-01-04T00:00:00Z'
  );
reset role;

select is(
  (select count(*)::int from public.get_forum_feed(p_post_type => 'question')),
  3,
  'post type filter narrows results on the server'
);

select is(
  (select count(*)::int from public.get_forum_feed(p_post_type => 'discussion')),
  1,
  'discussion filter returns only discussions'
);

select is(
  (select count(*)::int from public.get_forum_feed(p_search => 'Feed Author')),
  4,
  'search matches the author display name on the server'
);

select is(
  (
    select array_agg(id::text order by created_at desc, id desc)
    from public.get_forum_feed(p_limit => 2)
  ),
  array['44444444-4444-4444-8444-444444444444', '33333333-3333-4333-8333-333333333333'],
  'first page returns newest posts'
);

-- Insert a newer post between page requests, then fetch page two with the
-- cursor from the first page's last row.
select set_config(
  'request.jwt.claims',
  '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',
  true
);
set local role authenticated;
insert into public.forum_posts (id, author_id, title, body, post_type, tags, created_at)
values (
  '55555555-5555-4555-8555-555555555555',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'Feed question five',
  'A long enough body for feed question five.',
  'question',
  array['basics']::text[],
  '2026-01-05T00:00:00Z'
);
delete from public.forum_posts
where id = '44444444-4444-4444-8444-444444444444';
reset role;

select is(
  (
    select array_agg(id::text order by created_at desc, id desc)
    from public.get_forum_feed(
      p_limit => 2,
      p_cursor_pinned => false,
      p_cursor_score => 0,
      p_cursor_created_at => '2026-01-03T00:00:00Z',
      p_cursor_id => '33333333-3333-4333-8333-333333333333'
    )
  ),
  array['22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111'],
  'cursor page is stable after an insert and a delete'
);

select is(
  (
    select count(*)::int
    from public.get_forum_feed(
      p_post_type => 'question',
      p_cursor_pinned => false,
      p_cursor_score => 0,
      p_cursor_created_at => '2026-01-03T00:00:00Z',
      p_cursor_id => '33333333-3333-4333-8333-333333333333'
    )
  ),
  1,
  'cursor pagination combines with the post type filter'
);

select is(
  (
    select count(*)::int
    from public.get_forum_feed(p_limit => 2, p_offset => 2)
  ),
  2,
  'offset pagination remains available when no cursor is supplied'
);

select * from finish();

rollback;
