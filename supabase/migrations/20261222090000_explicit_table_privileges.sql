-- Explicit table privileges matching RLS policies (no reliance on Supabase
-- auto-exposure defaults). Public content is read-only for anon/authenticated;
-- writes are granted only where policies allow them; RPC-only tables remain
-- revoked from client roles.

begin;

revoke all on table
  public.profiles,
  public.lesson_completions,
  public.daily_challenges,
  public.practice_exercises,
  public.daily_challenge_completions,
  public.practice_completions,
  public.units,
  public.lessons,
  public.forum_posts,
  public.forum_answers,
  public.forum_votes,
  public.forum_reports,
  public.forum_accept_rewards,
  public.projects,
  public.project_files,
  public.project_stars,
  public.project_comments,
  public.forum_accept_daily_caps
from public, anon, authenticated;

-- Public read-only content
grant select on table
  public.daily_challenges,
  public.practice_exercises,
  public.units,
  public.lessons,
  public.forum_posts,
  public.forum_answers,
  public.projects,
  public.project_files,
  public.project_comments
to anon, authenticated;

-- Authenticated user-owned reads
grant select on table
  public.profiles,
  public.lesson_completions,
  public.daily_challenge_completions,
  public.practice_completions,
  public.forum_votes,
  public.forum_reports,
  public.project_stars
to authenticated;

-- Authenticated writes allowed by RLS policies
grant insert, update on table public.profiles to authenticated;
grant insert, update, delete on table public.forum_posts to authenticated;
grant insert, update, delete on table public.forum_answers to authenticated;
grant insert on table public.forum_reports to authenticated;
grant insert, update, delete on table public.projects to authenticated;
grant insert, update, delete on table public.project_files to authenticated;
grant insert, update, delete on table public.project_comments to authenticated;

-- public.forum_accept_rewards and public.forum_accept_daily_caps stay revoked
-- from anon/authenticated; only SECURITY DEFINER RPCs and service_role access them.

commit;
