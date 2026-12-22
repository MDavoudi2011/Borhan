begin;

select plan(8);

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
  'counts-owner@example.com',
  '{}'::jsonb,
  '{}'::jsonb,
  now(),
  now()
)
on conflict (id) do nothing;

insert into public.profiles (id)
values ('44444444-4444-4444-8444-444444444444')
on conflict (id) do nothing;

insert into public.projects (id, owner_id, slug, title, summary, visibility, tags)
values (
  '55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  'project-list-counts',
  'Project List Counts',
  'Counters maintained by project_files trigger.',
  'public',
  array['logic']::text[]
)
on conflict (id) do nothing;

select is(
  public.count_lean_declarations(
    E'-- theorem hidden : True := trivial\n' ||
    E'/- lemma hidden2 : True := trivial\n' ||
    E'   /- nested def nope := 1 -/\n' ||
    E'-/\n' ||
    E'theorem real : True := trivial\n' ||
    E'def helper : Nat := 1\n' ||
    E'  lemma indented : True := trivial\n' ||
    E'def quoted := "theorem in string"\n' ||
    E'"theorem inside string"'
  ),
  3,
  'comment and string aware declaration count'
);

insert into public.project_files (id, project_id, name, content, order_index)
values (
  '66666666-6666-4666-8666-666666666661',
  '55555555-5555-4555-8555-555555555555',
  'Main.lean',
  E'-- theorem hidden : True := trivial\n' ||
  E'/- lemma hidden2 : True := trivial\n' ||
  E'   /- nested def nope := 1 -/\n' ||
  E'-/\n' ||
  E'theorem real : True := trivial\n' ||
  E'def helper : Nat := 1\n' ||
  E'  lemma indented : True := trivial\n' ||
  E'def quoted := "theorem in string"\n' ||
  E'"theorem inside string"',
  0
);

select is(
  (select files_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  1,
  'first file insert sets files_count'
);

select is(
  (select declarations_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  3,
  'first file insert sets declarations_count'
);

insert into public.project_files (id, project_id, name, content, order_index)
values (
  '66666666-6666-4666-8666-666666666662',
  '55555555-5555-4555-8555-555555555555',
  'Extra.lean',
  E'lemma second : True := trivial\n' ||
  E'theorem third : True := trivial',
  1
);

select is(
  (select declarations_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  5,
  'second file insert sums declarations_count'
);

update public.project_files
set content = E'-- theorem gone : True := trivial\n/- def hidden := 1 -/\n'
where id = '66666666-6666-4666-8666-666666666661';

select is(
  (select declarations_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  2,
  'content update recalculates declarations_count'
);

delete from public.project_files
where id = '66666666-6666-4666-8666-666666666662';

select is(
  (select files_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  1,
  'file delete decrements files_count'
);

select is(
  (select declarations_count from public.projects where id = '55555555-5555-4555-8555-555555555555'),
  0,
  'file delete recalculates declarations_count'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"44444444-4444-4444-8444-444444444444","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $q$update public.projects
     set declarations_count = 99
     where id = '55555555-5555-4555-8555-555555555555'$q$,
  'P0001',
  'protected_project_fields',
  'direct client write to declarations_count is rejected'
);
reset role;

select * from finish();

rollback;
